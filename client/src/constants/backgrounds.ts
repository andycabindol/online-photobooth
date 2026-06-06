import type { BackgroundOption } from '../types';

export const BACKGROUNDS: BackgroundOption[] = [
  { id: 'original', label: 'Original', style: { background: 'transparent' } },
  {
    id: 'graduation',
    label: 'Graduation',
    style: {
      background: 'linear-gradient(180deg, #e8e8e8 0%, #c4c4c4 50%, #9a9a9a 100%)',
    },
  },
  {
    id: 'google',
    label: 'Google',
    style: {
      background: 'linear-gradient(135deg, #e8f0fe 0%, #e6f4ea 50%, #fef7e0 100%)',
    },
  },
  {
    id: 'boston',
    label: 'Boston',
    style: {
      background: 'linear-gradient(180deg, #dbeafe 0%, #94a3b8 100%)',
    },
  },
  {
    id: 'paris',
    label: 'Paris',
    style: {
      background: 'linear-gradient(180deg, #fef3c7 0%, #e9d5ff 100%)',
    },
  },
  {
    id: 'sanfrancisco',
    label: 'San Francisco',
    style: {
      background: 'linear-gradient(180deg, #fecaca 0%, #bfdbfe 100%)',
    },
  },
];

export const DWELL_MS = 1500;
