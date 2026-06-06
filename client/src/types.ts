import type { CSSProperties } from 'react';

export type PhotoboothScreen = 'capture' | 'code';

export interface BackgroundOption {
  id: string;
  label: string;
  style: CSSProperties;
}

export interface SessionResult {
  sessionId: string;
  code: string;
  isGoldenTicket: boolean;
  photoUrl: string;
  downloadUrl: string;
  imageUrl: string;
}

export interface Point {
  x: number;
  y: number;
}
