import { useEffect } from 'react';
import { SIM } from '@/constants/config';
import { useRideStore } from '@/store/ride/rideStore';

/**
 * Keeps the ride in step with the server for the whole app.
 *
 * Mounted once in the root layout, so the passenger and driver screens share
 * exactly the same state. `tick` moves the marker on the map; `poll` reads the
 * real ride status from the API.
 */
export function useRideTicker() {
  const tick = useRideStore((state) => state.tick);
  const poll = useRideStore((state) => state.poll);

  useEffect(() => {
    tick();
    const interval = setInterval(tick, SIM.tickMs);
    return () => clearInterval(interval);
  }, [tick]);

  useEffect(() => {
    void poll();
    const interval = setInterval(() => {
      void poll();
    }, SIM.pollMs);
    return () => clearInterval(interval);
  }, [poll]);
}
