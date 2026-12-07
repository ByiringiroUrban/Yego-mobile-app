/** Original brand identity for the app. YEGO is used only as a UX reference. */
export const brand = {
  name: 'Genda',
  displayName: 'genda',
  wordmarkUpper: 'GENDA',
  tagline: 'Rwanda moves here.',
  description: 'Book a moto or taxi in seconds, track every turn, and pay how you like.',
  supportPhone: '+250 788 000 111',
  supportEmail: 'hello@genda.rw',
  city: 'Kigali',
  defaultCurrency: 'RWF',
  ratings: {
    appStore: 4.8,
    ridesCompleted: '1.2M+',
  },
} as const;

export const legal = {
  termsUpdated: '1 November 2026',
  privacyUpdated: '1 November 2026',
  terms: [
    {
      heading: '1. About Genda',
      body: 'Genda is a technology platform that connects passengers with independent moto and taxi drivers in Rwanda. Genda does not provide transportation services itself; every trip is performed by a licensed, verified driver partner.',
    },
    {
      heading: '2. Your account',
      body: 'You must be at least 18 years old to create an account. You agree to provide accurate information, keep your PIN private, and notify us immediately if you believe your account has been used without your permission.',
    },
    {
      heading: '3. Booking and fares',
      body: 'Fares are estimated before you confirm a ride and are based on distance, time, vehicle category and current demand. The final fare may differ if the route changes, you add a stop, or the trip takes significantly longer than estimated.',
    },
    {
      heading: '4. Cancellations',
      body: 'You may cancel free of charge until a driver is matched. After matching, repeated late cancellations may result in a cancellation fee and could affect access to the platform.',
    },
    {
      heading: '5. Conduct and safety',
      body: 'Seat belts must be worn where available. Moto passengers are provided with a helmet and are required to wear it. Abuse, discrimination or unsafe behaviour towards drivers or passengers may lead to account suspension.',
    },
    {
      heading: '6. Payments',
      body: 'Cash, MTN Mobile Money and Airtel Money are supported. In this preview build every payment is simulated and no money is moved.',
    },
  ],
  privacy: [
    {
      heading: '1. What we collect',
      body: 'Account details (name, phone number, optional email), approximate and precise location while the app is in use, trip history, payment preference and device information used to keep the service secure.',
    },
    {
      heading: '2. Why we use location',
      body: 'Location is used to set your pickup point, show nearby drivers, calculate fares and let you follow the trip on the map. Location is only accessed while you are using the app.',
    },
    {
      heading: '3. Sharing',
      body: 'Your driver receives your first name, pickup point and destination for the duration of a trip. We never sell personal data. Aggregated, de-identified trip statistics may be used to improve the service.',
    },
    {
      heading: '4. Retention',
      body: 'Trip records are kept for accounting and safety purposes. You may request deletion of your account and associated personal data at any time from Help & Support.',
    },
    {
      heading: '5. This preview build',
      body: 'This version of the app runs entirely on mock data stored on your device. No information leaves your phone and no real payment is processed.',
    },
  ],
} as const;

export const languages = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'rw', label: 'Kinyarwanda', native: 'Ikinyarwanda' },
  { code: 'fr', label: 'French', native: 'Français' },
  { code: 'sw', label: 'Swahili', native: 'Kiswahili' },
] as const;

export type LanguageCode = (typeof languages)[number]['code'];

export const countries = [
  { code: 'RW', country: 'Rwanda', dial: '+250' },
  { code: 'BI', country: 'Burundi', dial: '+257' },
  { code: 'CD', country: 'DR Congo', dial: '+243' },
  { code: 'KE', country: 'Kenya', dial: '+254' },
  { code: 'TZ', country: 'Tanzania', dial: '+255' },
  { code: 'UG', country: 'Uganda', dial: '+256' },
] as const;
