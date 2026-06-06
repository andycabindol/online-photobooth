import { useBoothPoll } from '../hooks/useBoothPoll';
import { usePhotobooth } from '../context/PhotoboothContext';

/** Listens for host commands and triggers the booth flow. */
export function BoothRemoteBridge() {
  const { screen, resetSession, requestTakePicture } = usePhotobooth();

  useBoothPoll({
    onStart: () => {
      if (screen === 'code') {
        resetSession();
        requestTakePicture({ afterReset: true });
        return;
      }
      requestTakePicture();
    },
    onReset: () => {
      resetSession();
    },
  });

  return null;
}
