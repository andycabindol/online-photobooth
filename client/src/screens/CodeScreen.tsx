import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CODE_SCREEN_AUTO_RESET_SEC } from '../constants/layout';
import { usePhotobooth } from '../context/PhotoboothContext';
import { setBoothPhase } from '../utils/boothSessionStatus';
import { publicPhotoUrl } from '../utils/publicPhotoUrl';

function QrCodeSquare({ url }: { url: string }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);

  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;

    const update = () => setSize(Math.floor(el.clientWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={areaRef} className="aspect-square w-full">
      {size > 0 && (
        <QRCodeSVG value={url} size={size} level="M" className="h-full w-full" />
      )}
    </div>
  );
}

export function CodeScreen() {
  const { sessionResult, finalImage, resetSession } = usePhotobooth();
  const resetRef = useRef(resetSession);
  resetRef.current = resetSession;

  const qrUrl = sessionResult ? publicPhotoUrl(sessionResult.photoUrl) : '';

  useEffect(() => {
    void setBoothPhase('results');
  }, [sessionResult?.sessionId]);

  useEffect(() => {
    let secondsLeft = CODE_SCREEN_AUTO_RESET_SEC;
    const interval = window.setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft <= 0) {
        window.clearInterval(interval);
        resetRef.current();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sessionResult?.sessionId]);

  if (!sessionResult) return null;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-neutral-100">
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto overscroll-contain px-6 py-8">
        <div className="mx-auto flex w-full max-w-6xl translate-x-5 flex-col items-center justify-center gap-10 md:translate-x-12 md:flex-row md:items-center md:gap-14">
          <div className="shrink-0 rounded-2xl bg-white p-4 shadow-lg">
            {finalImage && (
              <img
                src={finalImage}
                alt="Your photobooth strip"
                className="block max-h-[min(78dvh,2000px)] w-auto max-w-full object-contain"
              />
            )}
          </div>

          <div className="flex w-fit shrink-0 flex-col items-center md:items-start">
            <div className="w-[min(65vw,14rem)] md:w-[min(24vw,12rem)]">
              <p className="mb-4 whitespace-nowrap text-center text-2xl font-medium text-neutral-800 md:text-left">
                Scan to save photo
              </p>
              <QrCodeSquare url={qrUrl} />
            </div>

            <div className="mt-16 w-fit text-center md:text-left">
              <p className="text-2xl text-neutral-700">Use this code for the lockbox:</p>
              <p className="mt-2 text-7xl font-medium tracking-widest text-neutral-900">
                {sessionResult.code}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
