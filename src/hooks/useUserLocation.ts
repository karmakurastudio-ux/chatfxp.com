import { useCallback } from 'react';
import { useLocationContext } from '../contexts/LocationContext';
import {
  LOCATION_PRESETS,
  type LocationHolidays,
  type LocationPreset,
} from '../services/locationService';

export { LOCATION_PRESETS, type LocationPreset, type LocationHolidays };

export interface UserLocationState {
  city: string;
  displayLabel: string;
  cityAccurate?: boolean;
  region: string;
  country: string;
  countryCode: string;
  timeZone: string;
  locale: string;
  coords: { lat: number; lng: number };
  holidays?: LocationHolidays;
  source: 'default' | 'ip' | 'gps' | 'manual';
  loading: boolean;
  gpsBusy: boolean;
  error: string | null;
}

export function useUserLocation() {
  const {
    location,
    loadingLocation,
    gpsBusy,
    locationError,
    selectLocationPreset,
    upgradeToBrowserGps,
  } = useLocationContext();

  const setManualLocation = useCallback(
    (preset: LocationPreset | string) => {
      const next = selectLocationPreset(preset);
      return {
        ...next,
        loading: false,
        gpsBusy: false,
        error: null,
      } satisfies UserLocationState;
    },
    [selectLocationPreset],
  );

  const requestBrowserLocation = useCallback(() => {
    void upgradeToBrowserGps();
  }, [upgradeToBrowserGps]);

  return {
    location: {
      ...location,
      loading: loadingLocation,
      gpsBusy,
      error: locationError,
    } satisfies UserLocationState,
    setManualLocation,
    requestBrowserLocation,
  };
}
