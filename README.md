# IT Asset Tracking Dashboard

A lightweight, self-hosted web tool for managing and tracking the lifecycle status of IT devices (PCs, laptops, workstations) in a corporate environment.

This tool was born from a real-world problem: inventory tools like Docusnap provide detailed hardware data, but offer no easy way to track the lifecycle of individual devices or attach operational notes. This dashboard fills exactly that gap.

> **Note:** This project was developed with AI assistance (GitHub Copilot / Claude) for code generation and debugging. The application itself contains no AI components.

---

## Features

- **Device import** from a Docusnap CSV export (or compatible inventory tool)
- **Status management** per device: New · Active · IT Office · Storage · Unknown · Scrapped
- **Status update via QR code** – print QR labels, scan them with a smartphone, and update device status on the spot
- **Overview dashboard** with breakdown by status, device type, operating system, and location
- **Filter & search** by hostname, model, serial number, and user
- **Persistent state** – status, comments, and timestamps are stored in a local CSV; re-importing from the inventory tool never overwrites operational data

---

## Architecture

```
asset-tracking-dashboard/
├── backend/
│   ├── server.js              # Express REST API
│   ├── package.json
│   └── data/
│       ├── assets.csv         # Local state (git-ignored in production)
│       └── assets_sample.json # Sample data for development
└── frontend/
    ├── src/
    │   └── App.js             # React SPA (single file, no framework overhead)
    └── package.json
```

The backend reads and writes a local `assets.csv` as its database. This is intentional – the tool is designed for a single intranet location where a full database would be disproportionate.

### API Endpoints

| Method | Path           | Description                                              |
|--------|----------------|----------------------------------------------------------|
| GET    | /api/clients   | Returns all assets (newest entries first)                |
| POST   | /api/update    | Updates status/comment for a single asset                |
| POST   | /api/import    | Imports/merges data from the inventory source            |
| GET    | /api/stats     | Returns aggregated counts by status                      |

---

## Tech Stack

| Technology        | Purpose                                         |
|-------------------|-------------------------------------------------|
| React 18          | Frontend SPA                                    |
| html5-qrcode      | QR code scanner in the browser                  |
| qrcode.react      | QR code generation for the print view           |
| Node.js / Express | REST API backend                                |
| csv-parser        | CSV processing                                  |
| Flat-file CSV     | Data storage (no database required)             |

---

## Prerequisites

- Node.js 18+
- Network access to the inventory source (e.g. a Docusnap export directory)

---

## Installation & Setup

```bash
# Clone the repository
git clone https://github.com/savenna-kaiser/IT-Asset-Tracking-Dashboard.git
cd IT-Asset-Tracking-Dashboard

# Start the backend
cd backend
npm install
node server.js        # Runs on http://localhost:5000

# Start the frontend (separate terminal)
cd frontend
npm install
npm start             # Runs on http://localhost:3000
```

### First Run

On startup, the backend checks whether an `assets.csv` already exists. If not, it automatically triggers an initial import from `INVENTORY_SOURCE_FILE`. Set this path in `backend/server.js` to point to your own Docusnap export:

```js
const INVENTORY_SOURCE_FILE = path.join(
  'C:\\inventory-export',
  'Inventory2Dashboard.csv'
);
```

For local development, you can use the sample data from `backend/data/assets_sample.json`.

---

## Import Logic

The `/api/import` endpoint merges new inventory data without overwriting operational fields:

- **New devices** (not yet in `assets.csv`) are added with status `New`
- **Known devices** receive updated technical fields (OS, model, last boot time, etc.)
- **Operational fields** – Status, Comment, LastChanged – are never overwritten by an import

This makes recurring, automated re-imports safe and practical.

---

## QR Code Workflow

The app includes a print view (*Print QR Codes*) that generates a QR label for each status value. These labels are printed and placed at physical locations (storage shelf, disposal bin, IT office, etc.). In the device list, clicking "QR Code" opens the camera – scanning a label immediately updates the device's status with no manual input required.

---

## Known Limitations & Possible Extensions

- No multi-user support: no authentication, no write-lock on concurrent access
- Not suitable for very large fleets (noticeably slower with ~500+ devices)
- Possible extensions: MSSQL backend (dependencies already present in the project), user authentication, Excel export, email notifications for newly discovered devices

---

## Language Versions

- 🇩🇪 [Deutsche Version (README.de.md)](README.de.md)
