import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthSession, DriverProfile, Passenger, UserRole, VerificationStatus } from '@/types';
import { driverDocumentTemplates } from '@/constants/vehicles';
import { MOCK_DRIVER_SELF, MOCK_PASSENGER } from '@/services/mock/people';
import { initialsOf } from '@/utils/format';
import { createId } from '@/utils/id';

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
  hydrating: boolean;

  completeOnboarding: () => void;
  selectRole: (role: UserRole) => void;
  setPendingPhone: (phone: string, role: UserRole) => void;
  signIn: (phone: string) => void;
  verifyOtp: (code: string) => { ok: boolean; error?: string };
  register: (input: RegistrationInput) => { ok: boolean; error?: string };
  registerDriver: (input: DriverRegistrationInput) => void;
  updatePassenger: (patch: Partial<Passenger>) => void;
  updateDriver: (patch: Partial<DriverProfile>) => void;
  setVerificationStatus: (status: VerificationStatus) => void;
  signOut: () => void;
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

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      hasOnboarded: false,
      role: 'passenger',
      session: null,
      passenger: initialPassenger,
      driver: initialDriver,
      pendingPhone: '',
      pendingRole: 'passenger',
      pendingRegistration: null,
      hydrating: true,

      completeOnboarding: () => set({ hasOnboarded: true }),

      selectRole: (role) => set({ role }),

      setPendingPhone: (phone, role) => set({ pendingPhone: phone, pendingRole: role }),

      signIn: (phone) => {
        const { pendingRole, passenger, driver } = get();
        const userId = pendingRole === 'driver' ? driver.id : passenger.id;
        set({
          session: {
            userId,
            role: pendingRole,
            phone,
            signedInAt: new Date().toISOString(),
          },
          role: pendingRole,
          pendingPhone: phone,
          hasOnboarded: true,
        });
      },

      verifyOtp: (code) => {
        if (code.replace(/\D/g, '').length !== 6) {
          return { ok: false, error: 'Enter the 6-digit code we sent you.' };
        }
        get().signIn(get().pendingPhone);
        return { ok: true };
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

        if (role === 'passenger') {
          set({
            passenger: {
              ...get().passenger,
              id: createId('psg'),
              fullName: fullName.trim(),
              firstName: fullName.trim().split(' ')[0],
              initials: initialsOf(fullName),
              phone: phone.replace(/\s+/g, ' ').trim(),
              email: email?.trim() || undefined,
              rating: 5,
              totalTrips: 0,
              memberSince: new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
            },
            pendingPhone: phone,
            pendingRole: 'passenger',
            hasOnboarded: true,
          });
        } else {
          set({
            driver: {
              ...get().driver,
              id: createId('drv'),
              fullName: fullName.trim(),
              firstName: fullName.trim().split(' ')[0],
              initials: initialsOf(fullName),
              phone: phone.trim(),
              email: email?.trim() || undefined,
              rating: 5,
              totalTrips: 0,
              memberSince: new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
              verificationStatus: 'pending',
            },
            pendingPhone: phone,
            pendingRole: 'driver',
            hasOnboarded: true,
          });
        }
        return { ok: true };
      },

      registerDriver: (input) => {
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
      },

      updatePassenger: (patch) => set({ passenger: { ...get().passenger, ...patch } }),

      updateDriver: (patch) => set({ driver: { ...get().driver, ...patch } }),

      setVerificationStatus: (verificationStatus) =>
        set({ driver: { ...get().driver, verificationStatus } }),

      signOut: () =>
        set({
          session: null,
          hasOnboarded: true,
          pendingPhone: '',
        }),

      resetOnboarding: () => set({ hasOnboarded: false, session: null }),
    }),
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
        useAuthStore.setState({ hydrating: false });
      },
    },
  ),
);

export const useSession = () => useAuthStore((s) => s.session);
export const usePassengerProfile = () => useAuthStore((s) => s.passenger);
export const useDriverProfile = () => useAuthStore((s) => s.driver);
