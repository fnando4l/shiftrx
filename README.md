# ShiftRx

**Automated shift scheduling for clinical teams — built for the complexity of hospital operations.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_App-blue?style=for-the-badge)](https://shiftrx.netlify.app)

![Demo](docs/demo.png)

[![MIT License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?style=flat-square&logo=tailwind-css)](https://tailwindcss.com)

---

## Live Demo

**[https://shiftrx.netlify.app](https://shiftrx.netlify.app)**

Build a full weekly schedule for a clinical team in one click. Manage staff, resolve conflicts, approve shift swaps, and export the final schedule — without a spreadsheet in sight.

---

## Features

- **Staff Directory** — Add, edit, and manage clinical staff with role, department, and availability data
- **3 Shift Templates**
  - Morning: 7:00 AM – 3:00 PM
  - Afternoon: 3:00 PM – 11:00 PM
  - Night: 11:00 PM – 7:00 AM
- **Auto-Scheduler** — One-click schedule generation using constraint-based assignment:
  - Respects department minimum staffing requirements
  - Avoids overtime and consecutive-shift violations
  - Distributes shift types equitably across staff
- **5 Departments** — Emergency Room, ICU, Surgery, Pediatrics, Radiology
- **Conflict Detection** — Real-time flagging of double-bookings, understaffing, and overtime breaches
- **Shift Swap Requests** — Staff-initiated swaps with manager approval workflow
- **Calendar View** — Weekly grid view with color-coded department and shift-type indicators
- **Coverage Statistics** — Per-department headcount summaries and gap analysis
- **JSON Export** — Download the finalized schedule for integration with HR or payroll systems

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| Scheduling Engine | Custom constraint solver (client-side) |
| Deployment | Netlify |

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
git clone https://github.com/yourusername/shiftrx.git
cd shiftrx
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

---

## Project Structure

```
shiftrx/
├── public/                 # Static assets
├── src/
│   ├── assets/             # Logo and images
│   ├── App.jsx             # All scheduling logic and UI views
│   ├── App.css             # Component styles
│   ├── main.jsx            # React entry point
│   └── index.css           # Global styles / Tailwind base
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

The auto-scheduler in `App.jsx` runs a constraint-satisfaction pass over the staff roster and open shift slots. It enforces department minimums, checks for overtime and double-booking, and fills remaining slots using an equitable rotation algorithm. All state is managed in React with no external state library.

---

## Scheduling Constraints

| Constraint | Rule |
|---|---|
| Minimum staffing | Each department requires ≥ N staff per shift (configurable) |
| Max consecutive shifts | No staff member assigned back-to-back overnight + morning |
| Overtime limit | Weekly hours capped per staff role |
| Double-booking prevention | A staff member can only hold one shift per time slot |

---

## License

MIT © 2026
