import React, { createContext, useContext, useState, useCallback } from 'react';

export type ViewDensityMode = 'compact' | 'grid' | 'detailed';
export type TwoWayViewMode = 'grid' | 'detailed';

const VIEW_DENSITY_STORAGE_KEY = 'eorzea_view_density_mode_v1';
const CARD_GRID_STORAGE_KEY = 'eorzea_cards_grid_view_mode_v1';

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

function loadSavedCardGridMode(): TwoWayViewMode {
  try {
    if (typeof window === 'undefined') return 'detailed';
    const raw = window.localStorage.getItem(CARD_GRID_STORAGE_KEY);
    if (raw === 'grid' || raw === 'detailed') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'detailed';
}

interface ViewDensityContextValue {
  viewDensity: ViewDensityMode;
  setViewDensity: (mode: ViewDensityMode) => void;
  cardGridMode: TwoWayViewMode;
  setCardGridMode: (mode: TwoWayViewMode) => void;
}

const ViewDensityContext = createContext<ViewDensityContextValue>({
  viewDensity: 'compact',
  setViewDensity: () => {},
  cardGridMode: 'detailed',
  setCardGridMode: () => {},
});

export const ViewDensityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [viewDensity, setViewDensityState] = useState<ViewDensityMode>(() => loadSavedViewDensity());
  const [cardGridMode, setCardGridModeState] = useState<TwoWayViewMode>(() => loadSavedCardGridMode());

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

  const setCardGridMode = useCallback((mode: TwoWayViewMode) => {
    setCardGridModeState(mode);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(CARD_GRID_STORAGE_KEY, mode);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  return (
    <ViewDensityContext.Provider value={{ viewDensity, setViewDensity, cardGridMode, setCardGridMode }}>
      {children}
    </ViewDensityContext.Provider>
  );
};

export function useViewDensity(): ViewDensityContextValue {
  return useContext(ViewDensityContext);
}

export function useCardGridViewMode(): {
  viewMode: TwoWayViewMode;
  setViewMode: (mode: TwoWayViewMode) => void;
} {
  const { cardGridMode, setCardGridMode } = useContext(ViewDensityContext);
  return { viewMode: cardGridMode, setViewMode: setCardGridMode };
}
