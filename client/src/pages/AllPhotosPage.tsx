import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useHorizontalScrollPage } from '../hooks/useScrollablePage';

interface GalleryPhoto {
  id: string;
  imageUrl: string;
}

export function AllPhotosPage() {
  useHorizontalScrollPage();
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch('/api/sessions')
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load photos');
        return r.json();
      })
      .then((data: GalleryPhoto[]) => setPhotos(data))
      .catch(() => setError('Could not load photos'));
  }, []);

  if (error) {
    return (
      <div className="min-h-dvh bg-white p-6">
        <Link
          to="/host"
          className="mb-6 inline-flex items-center gap-1.5 text-base font-medium text-neutral-500 underline-offset-2 hover:underline"
        >
          <span aria-hidden>←</span>
          Back
        </Link>
        <p className="text-center text-lg text-neutral-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-stone-200">
      <div className="shrink-0 px-4 pb-4 pt-6">
        <Link
          to="/host"
          className="mb-4 inline-flex items-center gap-1.5 text-base font-medium text-neutral-500 underline-offset-2 hover:underline"
        >
          <span aria-hidden>←</span>
          Back
        </Link>

        <h1 className="text-center text-2xl font-medium text-neutral-900">Tap to Open Photo</h1>
      </div>

      {photos.length === 0 ? (
        <p className="flex flex-1 items-center justify-center text-lg text-neutral-500">
          No photos yet.
        </p>
      ) : (
        <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden overscroll-x-contain">
          <ul className="flex h-full min-w-min items-center gap-5 px-4 pb-6">
            {photos.map((photo) => (
              <li key={photo.id} className="shrink-0">
                <Link to={`/gallery/${photo.id}`} className="block rounded-lg shadow-md">
                  <img
                    src={photo.imageUrl}
                    alt=""
                    className="h-[min(72dvh,calc(100dvh-9rem))] w-auto max-w-none rounded-lg object-contain"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
