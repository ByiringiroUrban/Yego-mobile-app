import { useCallback, useEffect, useState } from 'react';
import { locationService, type DeviceLocation } from '@/services/location';

export function useDeviceLocation() {
  const [location, setLocation] = useState<DeviceLocation>(() => locationService.simulatedPosition());
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const next = await locationService.getCurrentPosition();
    setLocation(next);
    setLoading(false);
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next = await locationService.getCurrentPosition();
      if (!cancelled) {
        setLocation(next);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { location, loading, refresh };
}
