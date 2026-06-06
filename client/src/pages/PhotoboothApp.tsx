import { BoothRemoteBridge } from '../components/BoothRemoteBridge';
import { CameraProvider, useCamera } from '../context/CameraContext';
import { PhotoboothProvider, usePhotobooth } from '../context/PhotoboothContext';
import { CaptureScreen } from '../screens/CaptureScreen';
import { CodeScreen } from '../screens/CodeScreen';

function PhotoboothFlow() {
  const { screen } = usePhotobooth();
  const { videoRef } = useCamera();

  return (
    <>
      <BoothRemoteBridge />
      {screen === 'capture' && <CaptureScreen videoRef={videoRef} />}
      {screen === 'code' && <CodeScreen />}
    </>
  );
}

function BoothShell() {
  return (
    <PhotoboothProvider>
      <CameraProvider>
        <div className="h-screen w-screen overflow-hidden bg-white">
          <PhotoboothFlow />
        </div>
      </CameraProvider>
    </PhotoboothProvider>
  );
}

export function PhotoboothApp() {
  return <BoothShell />;
}
