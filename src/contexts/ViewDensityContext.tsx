import React, { createContext, useContext, useState, useCallback } from 'react';

export type ViewDensityMode = 'compact' | 'grid' | 'detailed';

const VIEW_DENSITY_STORAGE_KEY = 'eorzea_view_density_mode_v1';

function loadSavedViewDensity(): ViewDensityMode {
  try {
    if (typeof window === 'undefined') return 'compact';
    const raw = window.localStorage.getItem(VIEW_DENSITY_STORAGE_KEY);
    if (raw === 'compact' || raw === 'grid' || raw === 'detailed') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'compact';
}

interface ViewDensityContextValue {
  viewDensity: ViewDensityMode;
  setViewDensity: (mode: ViewDensityMode) => void;
}

const ViewDensityContext = createContext<ViewDensityContextValue>({
  viewDensity: 'compact',
  setViewDensity: () => {},
});

export const ViewDensityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [viewDensity, setViewDensityState] = useState<ViewDensityMode>(() => loadSavedViewDensity());

  const setViewDensity = useCallback((mode: ViewDensityMode) => {
    setViewDensityState(mode);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(VIEW_DENSITY_STORAGE_KEY, mode);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  return (
    <ViewDensityContext.Provider value={{ viewDensity, setViewDensity }}>
      {children}
    </ViewDensityContext.Provider>
  );
};

export function useViewDensity(): ViewDensityContextValue {
  return useContext(ViewDensityContext);
}
