import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HostPage } from './pages/HostPage';
import { PhotoboothApp } from './pages/PhotoboothApp';
import { AllPhotosPage } from './pages/AllPhotosPage';
import { PhotoPage } from './pages/PhotoPage';
import { AdminLogin } from './pages/admin/AdminLogin';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminSettings } from './pages/admin/AdminSettings';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PhotoboothApp />} />
        <Route path="/host" element={<HostPage />} />
        <Route path="/photo/:id" element={<PhotoPage showLockboxCode />} />
        <Route path="/gallery/:id" element={<PhotoPage showLockboxCode={false} />} />
        <Route path="/photos" element={<AllPhotosPage />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
