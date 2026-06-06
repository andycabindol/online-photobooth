import { useCallback, useEffect, useRef, useState } from 'react';
import { LiveStripPreview } from '../components/LiveStripPreview';
import { VideoPreview } from '../components/VideoPreview';
import { usePhotobooth } from '../context/PhotoboothContext';
import { setBoothPhase } from '../utils/boothSessionStatus';
import { uploadSessionPhoto } from '../utils/uploadSession';
import { capturePhotoboothStrip, flashThenCapture, SessionAbortedError } from './capturePhoto';

interface CaptureScreenProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

export function CaptureScreen({ videoRef }: CaptureScreenProps) {
  const {
    setFinalImage,
    setSessionResult,
    setScreen,
    takePictureNonce,
    pendingTakePicture,
    clearPendingTakePicture,
    sessionEpochRef,
  } = usePhotobooth();
  const [capturing, setCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [flashOn, setFlashOn] = useState(false);
  const [stripFrames, setStripFrames] = useState<string[]>([]);
  const [flyingPhoto, setFlyingPhoto] = useState<{
    src: string;
    slotIndex: number;
    key: number;
  } | null>(null);
  const flyKeyRef = useRef(0);
  const busyRef = useRef(false);
  const shotIndexRef = useRef(0);

  const handleFlyComplete = useCallback((slotIndex: number, src: string) => {
    setStripFrames((prev) => {
      const next = [...prev];
      next[slotIndex] = src;
      return next;
    });
    setFlyingPhoto(null);
  }, []);

  const runSession = useCallback(async () => {
    const video = videoRef.current;
    if (!video || busyRef.current) return;
    busyRef.current = true;
    const sessionEpoch = sessionEpochRef.current;
    const shouldAbort = () => sessionEpochRef.current !== sessionEpoch;
    setCapturing(true);
    setStatus(null);
    setCountdown(null);
    setFlashOn(false);
    setStripFrames([]);
    setFlyingPhoto(null);
    void setBoothPhase('capturing');

    try {
      const strip = await capturePhotoboothStrip(video, {
        onCountdown: setCountdown,
        onShotStatus: (index, total) => setStatus(`Photo ${index} of ${total}`),
        shouldAbort,
        takeShot: async () => {
          shotIndexRef.current += 1;
          const result = await flashThenCapture(video, setFlashOn);
          flyKeyRef.current += 1;
          setFlyingPhoto({
            src: result.dataUrl,
            slotIndex: shotIndexRef.current - 1,
            key: flyKeyRef.current,
          });
          return result;
        },
      });

      if (shouldAbort()) return;

      setFlashOn(false);
      setCountdown(null);
      setFlyingPhoto(null);
      setStatus('Saving your photobooth strip…');

      setFinalImage(strip);
      const result = await uploadSessionPhoto(strip, 'strip', 'strip');
      setSessionResult(result);
      setScreen('code');
      setStatus(null);
      setStripFrames([]);
      shotIndexRef.current = 0;
    } catch (err) {
      if (err instanceof SessionAbortedError || shouldAbort()) {
        setStatus(null);
        setCountdown(null);
        setFlashOn(false);
        setFlyingPhoto(null);
        setStripFrames([]);
        shotIndexRef.current = 0;
        return;
      }
      setStatus('Something went wrong. Press Start on the host to try again.');
      setCountdown(null);
      setFlashOn(false);
      setFlyingPhoto(null);
      setStripFrames([]);
      shotIndexRef.current = 0;
      void setBoothPhase('idle');
    } finally {
      setCapturing(false);
      busyRef.current = false;
    }
  }, [setFinalImage, setSessionResult, setScreen, sessionEpochRef, videoRef]);

  const startSession = useCallback(() => {
    if (busyRef.current || capturing) return;
    void runSession();
  }, [capturing, runSession]);

  useEffect(() => {
    if (pendingTakePicture) {
      clearPendingTakePicture();
      startSession();
    }
  }, [pendingTakePicture, clearPendingTakePicture, startSession]);

  useEffect(() => {
    if (takePictureNonce > 0) {
      startSession();
    }
  }, [takePictureNonce, startSession]);

  const isCountingDown = countdown !== null && countdown > 0;
  const showCaptureFrame = capturing;

  return (
    <div className="relative h-full w-full bg-white">
      <VideoPreview videoRef={videoRef} active className="absolute inset-0 h-full w-full" />

      {showCaptureFrame && (
        <div className="pointer-events-none absolute inset-0 z-[15] flex items-center justify-center">
          <div
            className="aspect-square size-[min(100vw,100dvh)] outline outline-[14px] outline-white shadow-[0_0_0_9999px_rgba(255,255,255,1)] drop-shadow-[0_0_3px_rgba(0,0,0,0.2)]"
            aria-hidden
          />
        </div>
      )}

      {capturing && (
        <LiveStripPreview
          frames={stripFrames}
          flying={flyingPhoto}
          onFlyComplete={handleFlyComplete}
        />
      )}

      {!capturing && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-8 pt-8 text-center">
            <h1 className="text-7xl font-medium tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] md:text-8xl">
              Photobooth
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-2xl font-medium leading-snug text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] md:text-3xl">
              Take a photo and share a message for Andy!
            </p>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-10 z-10 flex flex-col items-center gap-4 px-8 text-center">
            <p className="max-w-2xl text-2xl font-medium leading-tight text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] md:text-3xl">
              Press start to take photos
            </p>
            <svg
              className="home-arrow-bounce h-24 w-24 text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] md:h-28 md:w-28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M12 5v14" />
              <path d="m19 12-7 7-7-7" />
            </svg>
          </div>
        </>
      )}

      {isCountingDown && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <span
            key={countdown}
            className="countdown-number select-none font-medium leading-none text-white/40 drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)]"
          >
            {countdown}
          </span>
        </div>
      )}

      <div
        className={`booth-flash pointer-events-none absolute inset-0 z-[25] bg-white ${flashOn ? 'opacity-100' : 'opacity-0'}`}
        aria-hidden
      />

      {capturing && status && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[18%] z-10 px-8 text-center">
          <p className="text-2xl font-medium text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
            {status}
          </p>
        </div>
      )}
    </div>
  );
}
