const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createId(prefix: string): string {
  const stamp = Date.now().toString(36);
  const random = Math.floor(Math.random() * 1679616).toString(36).padStart(4, '0');
  return `${prefix}_${stamp}${random}`;
}

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pickOne<T>(items: readonly T[]): T {
  return items[randomInt(0, items.length - 1)];
}

/** Human-readable ride reference, e.g. GD-4F7K. */
export function createRideReference(): string {
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += ALPHABET[randomInt(0, ALPHABET.length - 1)];
  }
  return `GD-${code}`;
}

/** 4-digit trip start code the passenger shares with the driver. */
export function createTripCode(): string {
  return `${randomInt(1000, 9899)}`;
}

/** Deterministic pseudo-random in [0,1) from an integer seed. */
export function seeded(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Small deterministic hash for route seeds and avatar ordering. */
export function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function ridePaymentReference(): string {
  return `PAY-${Math.floor(Math.random() * 899999 + 100000)}`;
}
