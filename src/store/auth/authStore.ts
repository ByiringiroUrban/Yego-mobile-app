import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AuthSession,
  DriverProfile,
  Passenger,
  UserRole,
  VehicleCategoryId,
  VerificationStatus,
} from '@/types';
import { driverDocumentTemplates } from '@/constants/vehicles';
import { MOCK_DRIVER_SELF, MOCK_PASSENGER } from '@/services/mock/people';
import { authApi } from '@/services/api/auth';
import { ApiError, errorMessage, loadToken, saveToken } from '@/services/api/client';
import { driverApi } from '@/services/api/driver';
import { toDriverProfile, toPassenger } from '@/services/api/mappers';
import { useDriverStore } from '@/store/driver/driverStore';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import type { ApiDriverState, ApiUser } from '@/services/api/types';
import { initialsOf } from '@/utils/format';

const CATEGORY_IDS: VehicleCategoryId[] = ['moto', 'economy', 'comfort', 'premium'];

export interface RegistrationInput {
  fullName: string;
  phone: string;
  email?: string;
  role: UserRole;
  pin?: string;
}

export interface DriverRegistrationInput {
  fullName: string;
  phone: string;
  email?: string;
  nationalId: string;
  licenceNumber: string;
  district: string;
  vehicleMake: string;
  vehicleModel: string;
  vehiclePlate: string;
  vehicleYear: string;
  categoryId: DriverProfile['vehicle']['categoryId'];
  vehicleColor: string;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AuthState {
  hasOnboarded: boolean;
  role: UserRole;
  session: AuthSession | null;
  passenger: Passenger;
  driver: DriverProfile;
  /** Phone captured on the login screen, used by the OTP screen. */
  pendingPhone: string;
  pendingRole: UserRole;
  pendingRegistration: RegistrationInput | null;
  /** Code the server returned while ALLOW_DEV_OTP is on. Null with real SMS. */
  devCode: string | null;
  hydrating: boolean;

  completeOnboarding: () => void;
  selectRole: (role: UserRole) => void;
  setPendingPhone: (phone: string, role: UserRole) => void;
  /** Ask the server for a login code. */
  requestOtp: (phone: string, role: UserRole) => Promise<ActionResult>;
  /** Ask again for the code, for the pending phone. */
  resendOtp: () => Promise<ActionResult>;
  verifyOtp: (code: string) => Promise<ActionResult>;
  register: (input: RegistrationInput) => ActionResult;
  registerDriver: (input: DriverRegistrationInput) => Promise<void>;
  updatePassenger: (patch: Partial<Passenger>) => void;
  updateDriver: (patch: Partial<DriverProfile>) => void;
  setVerificationStatus: (status: VerificationStatus) => void;
  signOut: () => Promise<void>;
  /** Read the saved token and refresh the profile from the server. */
  restore: () => Promise<void>;
  resetOnboarding: () => void;
}

const initialPassenger = MOCK_PASSENGER;

const initialDriver: DriverProfile = {
  id: MOCK_DRIVER_SELF.id,
  fullName: MOCK_DRIVER_SELF.fullName,
  firstName: MOCK_DRIVER_SELF.firstName,
  phone: MOCK_DRIVER_SELF.phone,
  email: 'jb.habimana@gmail.com',
  initials: MOCK_DRIVER_SELF.initials,
  avatarColor: MOCK_DRIVER_SELF.avatarColor,
  rating: MOCK_DRIVER_SELF.rating,
  totalTrips: MOCK_DRIVER_SELF.totalTrips,
  memberSince: 'February 2021',
  verificationStatus: 'verified',
  vehicle: MOCK_DRIVER_SELF.vehicle,
  documents: driverDocumentTemplates.map((template, index) => ({
    id: template.id,
    name: template.name,
    description: template.description,
    status: index === 2 ? 'expired' : 'verified',
    expiresOn: index === 2 ? '12 Oct 2026' : undefined,
  })),
  nationalId: '1198 57 0023 4815',
  licenceNumber: 'DL-4021-889',
  district: 'Gasabo',
  languages: [...MOCK_DRIVER_SELF.languages],
  online: false,
};

/** Driver extras (vehicle, documents) live on the driver endpoints. */
async function fetchDriverState(): Promise<ApiDriverState | null> {
  try {
    return await driverApi.state();
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => {
      const applyUser = async (user: ApiUser, session?: AuthSession) => {
        const role: UserRole = user.role === 'driver' ? 'driver' : 'passenger';
        const state = role === 'driver' ? await fetchDriverState() : null;
        if (state) {
          // The server is the source of truth for online state and availability.
          const categories = state.availability.categories.filter((id): id is VehicleCategoryId =>
            CATEGORY_IDS.includes(id as VehicleCategoryId),
          );
          useDriverStore.setState((current) => ({
            isOnline: state.online,
            availability: {
              autoAccept: state.availability.autoAccept,
              categories: categories.length > 0 ? categories : current.availability.categories,
              maxPickupKm: state.availability.maxPickupKm,
            },
          }));
        }
        set({
          role,
          session: session ?? {
            userId: user.id,
            role,
            phone: user.phone,
            signedInAt: new Date().toISOString(),
          },
          passenger: toPassenger(user),
          driver: toDriverProfile(user, get().driver, state ?? undefined),
          hasOnboarded: true,
        });
        // Saved places live on the server for this account.
        void usePassengerStore.getState().refreshSavedPlaces();
      };

      return {
        hasOnboarded: false,
        role: 'passenger',
        session: null,
        passenger: initialPassenger,
        driver: initialDriver,
        pendingPhone: '',
        pendingRole: 'passenger',
        pendingRegistration: null,
        devCode: null,
        hydrating: true,

        completeOnboarding: () => set({ hasOnboarded: true }),

        selectRole: (role) => set({ role }),

        setPendingPhone: (phone, role) => set({ pendingPhone: phone, pendingRole: role }),

        requestOtp: async (phone, role) => {
          const clean = phone.replace(/\s+/g, ' ').trim();
          set({ pendingPhone: clean, pendingRole: role, role });
          try {
            const sent = await authApi.requestOtp(clean, role);
            set({ devCode: sent.devCode ?? null });
            return { ok: true };
          } catch (error) {
            return { ok: false, error: errorMessage(error, 'Could not send the code. Try again.') };
          }
        },

        resendOtp: async () => {
          const { pendingPhone, pendingRole } = get();
          if (!pendingPhone) return { ok: false, error: 'Enter your phone number again.' };
          try {
            const sent = await authApi.requestOtp(pendingPhone, pendingRole);
            set({ devCode: sent.devCode ?? null });
            return { ok: true };
          } catch (error) {
            return { ok: false, error: errorMessage(error, 'Could not send the code. Try again.') };
          }
        },

        verifyOtp: async (code) => {
          const { pendingPhone, pendingRegistration } = get();
          if (!pendingPhone) return { ok: false, error: 'Enter your phone number again.' };
          if (code.replace(/\D/g, '').length !== 6) {
            return { ok: false, error: 'Enter the 6-digit code we sent you.' };
          }

          try {
            const result = await authApi.verifyOtp(pendingPhone, code.trim());
            await saveToken(result.token);

            let user = result.user;
            if (pendingRegistration) {
              try {
                user = await authApi.updateMe({
                  fullName: pendingRegistration.fullName,
                  email: pendingRegistration.email ?? null,
                });
              } catch {
                /* The account exists; the name can be added later in the profile. */
              }
              set({ pendingRegistration: null });
            }

            set({ devCode: null });
            await applyUser(user);
            return { ok: true };
          } catch (error) {
            return { ok: false, error: errorMessage(error, 'That code is not correct.') };
          }
        },

        register: ({ fullName, phone, email, role, pin }) => {
          if (fullName.trim().length < 3) {
            return { ok: false, error: 'Please enter your full name.' };
          }
          if (phone.replace(/\D/g, '').length < 8) {
            return { ok: false, error: 'Enter a valid phone number.' };
          }
          if (pin && pin.length !== 4) {
            return { ok: false, error: 'Your PIN must be 4 digits.' };
          }
          // The account is made by the server when the code is correct.
          set({ pendingRegistration: { fullName: fullName.trim(), phone, email, role, pin } });
          return { ok: true };
        },

        registerDriver: async (input) => {
          const fullName = input.fullName.trim();
          set({
            driver: {
              ...get().driver,
              fullName,
              firstName: fullName.split(' ')[0] || fullName,
              initials: initialsOf(fullName),
              phone: input.phone,
              email: input.email?.trim() || undefined,
              nationalId: input.nationalId,
              licenceNumber: input.licenceNumber,
              district: input.district,
              verificationStatus: 'pending',
              vehicle: {
                ...get().driver.vehicle,
                categoryId: input.categoryId,
                make: input.vehicleMake,
                model: input.vehicleModel,
                plate: input.vehiclePlate.toUpperCase(),
                year: Number(input.vehicleYear) || 2020,
                color: input.vehicleColor,
              },
            },
          });

          if (!get().session) return;
          try {
            const user = await driverApi.updateProfile({
              fullName,
              email: input.email?.trim() || null,
              nationalId: input.nationalId,
              licenceNumber: input.licenceNumber,
              district: input.district,
              vehicleMake: input.vehicleMake,
              vehicleModel: input.vehicleModel,
              vehiclePlate: input.vehiclePlate,
              vehicleColor: input.vehicleColor,
              vehicleYear: Number(input.vehicleYear) || 2020,
              categoryId: input.categoryId,
            });
            set({ driver: toDriverProfile(user, get().driver), passenger: toPassenger(user) });
          } catch (error) {
            if (error instanceof ApiError) {
              // Keep the local copy; the driver can save again from the profile.
              console.warn('[genda] driver profile not saved:', error.message);
            }
          }
        },

        updatePassenger: (patch) => {
          const next = { ...get().passenger, ...patch };
          set({ passenger: next });
          if (!get().session) return;
          if (patch.fullName !== undefined || patch.email !== undefined) {
            void authApi
              .updateMe({
                ...(patch.fullName !== undefined ? { fullName: patch.fullName } : {}),
                ...(patch.email !== undefined ? { email: patch.email ?? null } : {}),
              })
              .catch(() => undefined);
          }
        },

        updateDriver: (patch) => {
          const next = { ...get().driver, ...patch };
          set({ driver: next });
          if (!get().session) return;

          const body: Parameters<typeof driverApi.updateProfile>[0] = {};
          if (patch.fullName !== undefined) body.fullName = patch.fullName;
          if (patch.email !== undefined) body.email = patch.email ?? null;
          if (patch.nationalId !== undefined) body.nationalId = patch.nationalId;
          if (patch.licenceNumber !== undefined) body.licenceNumber = patch.licenceNumber;
          if (patch.district !== undefined) body.district = patch.district;
          if (patch.vehicle) {
            body.vehicleMake = patch.vehicle.make;
            body.vehicleModel = patch.vehicle.model;
            body.vehiclePlate = patch.vehicle.plate;
            body.vehicleColor = patch.vehicle.color;
            body.vehicleYear = patch.vehicle.year;
            body.categoryId = patch.vehicle.categoryId;
          }
          if (Object.keys(body).length === 0) return;
          void driverApi.updateProfile(body).catch(() => undefined);
        },

        setVerificationStatus: (verificationStatus) =>
          set({ driver: { ...get().driver, verificationStatus } }),

        signOut: async () => {
          await saveToken(null);
          usePassengerStore.setState({ savedPlaces: [] });
          set({
            session: null,
            hasOnboarded: true,
            pendingPhone: '',
            pendingRegistration: null,
            devCode: null,
            passenger: initialPassenger,
            driver: initialDriver,
          });
        },

        restore: async () => {
          try {
            const token = await loadToken();
            if (!token) {
              set({ session: null });
              return;
            }
            const user = await authApi.me();
            await applyUser(user);
          } catch (error) {
            if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
              await saveToken(null);
              set({ session: null });
            }
            // Server unreachable: keep the saved session so the app still opens.
          } finally {
            set({ hydrating: false });
          }
        },

        resetOnboarding: () => set({ hasOnboarded: false, session: null }),
      };
    },
    {
      name: 'genda-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        hasOnboarded: state.hasOnboarded,
        role: state.role,
        session: state.session,
        passenger: state.passenger,
        driver: state.driver,
        pendingPhone: state.pendingPhone,
        pendingRole: state.pendingRole,
      }),
      onRehydrateStorage: () => () => {
        // Runs once persisted state (or the absence of it) has been resolved.
        void useAuthStore.getState().restore();
      },
    },
  ),
);

export const useSession = () => useAuthStore((s) => s.session);
export const usePassengerProfile = () => useAuthStore((s) => s.passenger);
export const useDriverProfile = () => useAuthStore((s) => s.driver);
