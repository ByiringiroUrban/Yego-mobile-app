/**
 * Simulation timings for the mock ride lifecycle.
 * Tuned so a complete passenger journey takes about a minute of demo time.
 */
export const SIM = {
  /** Time before a mock driver accepts when no real driver is online. */
  autoAssignDelayMs: 8000,
  /** Time given to an online driver to answer an offer. */
  offerWindowSec: 25,
  /** How long the driver waits at the pickup point before starting automatically. */
  autoStartAfterArrivalMs: 45000,
  /** Duration of the pickup leg (driver → passenger) in simulated seconds. */
  arrivingLegSeconds: 20,
  /** Duration of the trip leg (pickup → destination) in simulated seconds. */
  tripLegSeconds: 45,
  /** Interval of the ride simulation ticker. */
  tickMs: 1000,
  /** How often the app reads the ride status from the API. */
  pollMs: 3000,
  /** OTP shown on screen in this preview build. */
  demoOtp: '123456',
  demoPin: '2468',
} as const;

export const OTP_LENGTH = 6;
export const PIN_LENGTH = 4;
export const TRIP_CODE_LENGTH = 4;
