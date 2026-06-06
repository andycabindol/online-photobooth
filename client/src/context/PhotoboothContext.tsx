import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { PhotoboothScreen, SessionResult } from '../types';
import { setBoothPhase } from '../utils/boothSessionStatus';

interface PhotoboothContextValue {
  screen: PhotoboothScreen;
  finalImage: string | null;
  sessionResult: SessionResult | null;
  setScreen: (screen: PhotoboothScreen) => void;
  setFinalImage: (url: string) => void;
  setSessionResult: (result: SessionResult) => void;
  resetSession: () => void;
  takePictureNonce: number;
  pendingTakePicture: boolean;
  requestTakePicture: (opts?: { afterReset?: boolean }) => void;
  clearPendingTakePicture: () => void;
  sessionEpochRef: React.MutableRefObject<number>;
}

const PhotoboothContext = createContext<PhotoboothContextValue | null>(null);

export function PhotoboothProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<PhotoboothScreen>('capture');
  const [finalImage, setFinalImage] = useState<string | null>(null);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);
  const [takePictureNonce, setTakePictureNonce] = useState(0);
  const [pendingTakePicture, setPendingTakePicture] = useState(false);
  const sessionEpochRef = useRef(0);

  const resetSession = useCallback(() => {
    sessionEpochRef.current += 1;
    setScreen('capture');
    setFinalImage(null);
    setSessionResult(null);
    setTakePictureNonce(0);
    setPendingTakePicture(false);
    void setBoothPhase('idle');
  }, []);

  const requestTakePicture = useCallback((opts?: { afterReset?: boolean }) => {
    if (opts?.afterReset) {
      setPendingTakePicture(true);
      return;
    }
    setTakePictureNonce((n) => n + 1);
  }, []);

  const clearPendingTakePicture = useCallback(() => {
    setPendingTakePicture(false);
  }, []);

  return (
    <PhotoboothContext.Provider
      value={{
        screen,
        finalImage,
        sessionResult,
        setScreen,
        setFinalImage,
        setSessionResult,
        resetSession,
        takePictureNonce,
        pendingTakePicture,
        requestTakePicture,
        clearPendingTakePicture,
        sessionEpochRef,
      }}
    >
      {children}
    </PhotoboothContext.Provider>
  );
}

export function usePhotobooth() {
  const ctx = useContext(PhotoboothContext);
  if (!ctx) throw new Error('usePhotobooth must be used within PhotoboothProvider');
  return ctx;
}
