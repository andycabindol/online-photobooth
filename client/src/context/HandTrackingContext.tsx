import { createContext, useContext, useState, type ReactNode } from 'react';
import { useCamera } from './CameraContext';
import { useHandTracking } from '../hooks/useHandTracking';
import type { Point } from '../types';

interface HandTrackingContextValue {
  cursor: Point | null;
  fingerDetected: boolean;
  /** False during countdown / capture — hides cursor and disables dwell */
  enabled: boolean;
  setPointerActive: (active: boolean) => void;
}

const HandTrackingContext = createContext<HandTrackingContextValue>({
  cursor: null,
  fingerDetected: false,
  enabled: false,
  setPointerActive: () => {},
});

export function HandTrackingProvider({
  children,
  boothEnabled,
}: {
  children: ReactNode;
  boothEnabled: boolean;
}) {
  const { videoRef } = useCamera();
  const [pointerActive, setPointerActive] = useState(true);
  const trackingOn = boothEnabled && pointerActive;
  const { cursor, fingerDetected } = useHandTracking(videoRef, trackingOn);

  return (
    <HandTrackingContext.Provider
      value={{ cursor, fingerDetected, enabled: trackingOn, setPointerActive }}
    >
      {children}
    </HandTrackingContext.Provider>
  );
}

export function useHandCursor() {
  return useContext(HandTrackingContext);
}
