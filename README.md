# Andy's Graduation Photobooth

Touchless, fullscreen photobooth for a graduation party installation. All interaction uses **MediaPipe hand tracking** — hover your index finger over buttons for 1.5 seconds to select (dwell-based, no pinch).

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Hand tracking | MediaPipe Hands |
| Segmentation | MediaPipe Selfie Segmentation |
| Backend | Express, Node.js |
| Database | SQLite (better-sqlite3) |
| QR codes | qrcode (server) + qrcode.react (client) |

## Quick Start

```bash
# Install dependencies
npm install

# Development (client :5173 + server :3001)
npm run dev

# Production build
npm run build
npm start
```

Open **http://localhost:5173** for the photobooth. Admin: **http://localhost:5173/admin** (password: `grad2025` by default).

For the party LAN, set `PUBLIC_BASE_URL=http://YOUR_LAN_IP:3001` so QR codes work on phones.

## User Flow

1. **Welcome** — Dwell on "Start"
2. **Background** — Hover cards to select, dwell on "Continue"
3. **Camera** — Live composited preview, dwell on "Take Photo"
4. **Countdown** — 3 → 2 → 1 → Smile! (shutter sound)
5. **Review** — Retake or Continue
6. **Edit Background** — Cycle backgrounds (person cutout preserved)
7. **Final** — Dwell on "Generate Gift Code" → 3-digit code + QR

## Golden Ticket (Code 205)

| Mode | Behavior |
|------|----------|
| **OFF** | 205 never issued |
| **ARMED** | Each session has configurable probability (default 1%) |
| **FIRED** | 205 already awarded — permanent in SQLite |

Admin controls at `/admin/settings`:

- Arm / disarm golden ticket
- Adjust win probability
- Force next participant to receive 205

Once 205 is awarded, the system switches to **FIRED** and cannot reissue after restart.

## Project Structure

```
online-photobooth/
├── client/                 # Vite React app
│   └── src/
│       ├── components/     # DwellButton, HandCursor, CameraCompositor
│       ├── context/        # Hand tracking + photobooth state
│       ├── hooks/          # useHandTracking, useDwell, segmentation
│       ├── screens/        # Welcome → Final flow
│       └── pages/admin/    # Admin dashboard & settings
├── server/
│   └── src/
│       ├── db/             # SQLite schema & queries
│       ├── routes/         # sessions, photo, admin APIs
│       └── services/       # Gift code generation
└── package.json            # npm workspaces
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/sessions/complete` | Upload photo, assign code |
| GET | `/photo/:id` | Mobile-friendly download page |
| GET | `/api/photo/:id/download` | Direct image download |
| POST | `/api/admin/login` | Admin auth |
| GET | `/api/admin/sessions` | List all sessions |
| GET | `/api/admin/settings` | Golden ticket settings |
| PUT | `/api/admin/settings` | Update settings |
| POST | `/api/admin/golden-ticket/arm` | Arm golden ticket |
| POST | `/api/admin/golden-ticket/force-next` | Next guest wins 205 |
| GET | `/api/admin/download-all` | ZIP of all photos |

## Event Setup

1. Connect USB/built-in camera and external display
2. Run browser fullscreen (F11) on the display machine
3. Allow camera permissions on first load
4. Position a separate webcam above the display for hand tracking (or share the main camera)
5. Set `PUBLIC_BASE_URL` to the machine's LAN IP
6. Arm golden ticket from admin when ready

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Server port |
| `ADMIN_PASSWORD` | `grad2025` | Admin dashboard password |
| `PUBLIC_BASE_URL` | auto | Base URL for QR codes |

## License

Private — graduation event use.
