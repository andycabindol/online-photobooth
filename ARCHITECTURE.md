# Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Display Machine (LAN)                     │
│  ┌──────────────┐    ┌──────────────┐    ┌───────────────┐  │
│  │ MediaPipe    │    │ React Client │    │ USB Camera    │  │
│  │ Hand Track   │───▶│ (Vite)       │◀───│ (photobooth)  │  │
│  │ (dwell UI)   │    │ Fullscreen   │    └───────────────┘  │
│  └──────────────┘    └──────┬───────┘                       │
│                             │ HTTP                           │
│                      ┌──────▼───────┐                       │
│                      │ Express API  │                       │
│                      │ SQLite       │                       │
│                      │ File uploads │                       │
│                      └──────┬───────┘                       │
└─────────────────────────────┼───────────────────────────────┘
                              │
                    Guest phone scans QR
                              ▼
                    GET /photo/{uuid} → download
```

## Database Schema

```sql
settings (singleton)
  golden_ticket_mode: OFF | ARMED | FIRED
  golden_ticket_probability: 0.01 default
  force_next_golden: 0 | 1

golden_ticket_award (singleton)
  awarded: 0 | 1
  session_id, awarded_at

sessions
  id (uuid), created_at, code (unique 3-digit)
  is_golden_ticket, background_id, final_background_id
  photo_filename
```

## Screen State Machine

```
welcome → background → camera → countdown → review
                                              ↓
                                    edit-background → final → welcome
```

## Golden Ticket Flow

```
Admin arms (ARMED)
       ↓
Session completes → roll probability OR force_next
       ↓
If win → code 205, mark awarded, mode → FIRED (permanent)
If lose → random 3-digit code (never 205)
```

## Key Components

| Component | Responsibility |
|-----------|----------------|
| `HandTrackingProvider` | MediaPipe Hands → normalized cursor |
| `DwellButton` | 1.5s hover progress → activate |
| `CameraCompositor` | Selfie segmentation + background composite |
| `codeGenerator` | Unique codes + golden ticket logic |
| `AdminSettings` | Arm/disarm, probability, force-next |

## API Surface

See README.md for endpoint list.
