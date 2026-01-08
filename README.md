# ShiftRx

Clinical staff shift scheduling application for healthcare facilities.

## Overview

ShiftRx helps hospital administrators and department managers build and manage weekly staff schedules across multiple departments. It provides automated scheduling, conflict detection, and real-time coverage metrics.

## Features

- **Auto-Scheduler** — Generates a full weekly schedule based on staff availability and department minimums
- **5 Departments** — ER, ICU, Surgery, Pediatrics, Radiology
- **3 Shift Types** — Morning (7am–3pm), Afternoon (3pm–11pm), Night (11pm–7am)
- **Conflict Detection** — Flags overtime, double-booking, and understaffing
- **Shift Swaps** — Request and log shift swaps between eligible staff members
- **Staff Directory** — Add/remove staff with role, department, availability, and hour cap
- **Coverage Stats** — Per-department slot fill rates and per-staff hour utilization
- **Export** — Download the schedule as a JSON file
- **Minimum Staffing Settings** — Configurable per-department, per-role minimums

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- Lucide React (icons)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) to view the app.

## Build

```bash
npm run build
```

Output is placed in the `dist/` directory.
