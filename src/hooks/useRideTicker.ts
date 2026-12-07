import { useEffect } from 'react';
import { SIM } from '@/constants/config';
import { useRideStore } from '@/store/ride/rideStore';

/**
 * Drives the mock ride lifecycle for the whole app.
 *
 * Mounted once in the root layout so the passenger and driver interfaces share
 * exactly the same state, whatever screen is on top.
 */
export function useRideTicker() {
  const tick = useRideStore((state) => state.tick);

  useEffect(() => {
    tick();
    const interval = setInterval(tick, SIM.tickMs);
    return () => clearInterval(interval);
  }, [tick]);
}
