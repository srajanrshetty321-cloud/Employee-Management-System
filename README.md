# Employee Management System

A full-stack **Employee Management System** built with **React 19**, **TypeScript**, **Tailwind CSS**, **Node.js / Express**, and **SQLite (`better-sqlite3`)**. The application provides a clean, multi-tab management interface with Indian Rupee (`INR / ₹`, `en-IN`) currency formatting, `DD/MM/YYYY` (`en-GB`) date formatting, strict server-side validation, workforce availability tracking (`Active` vs. `Offline` members), and a complete RESTful API under `/api/v1/employees`.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Features](#features)
  - [1. Dashboard](#1-dashboard)
  - [2. Add Employee](#2-add-employee)
  - [3. View Employees & Edit Employee Details](#3-view-employees--edit-employee-details)
  - [4. Search Employee](#4-search-employee)
  - [5. Employee Reports](#5-employee-reports)
- [Database Schema & Sample Data](#database-schema--sample-data)
- [Validation Rules](#validation-rules)
- [REST API Reference](#rest-api-reference)
  - [Primary `/api/v1/employees` Endpoints](#primary-apiv1employees-endpoints)
  - [Supporting Backend Endpoints](#supporting-backend-endpoints)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation & Running Locally](#installation--running-locally)
  - [Available NPM Scripts](#available-npm-scripts)
  - [Environment Variables](#environment-variables)

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React |
| **Backend** | Node.js, Express 4, `tsx` |
| **Database** | SQLite via `better-sqlite3` (`WAL` journal mode, foreign keys enabled) |
| **Formatting** | Native `Intl.NumberFormat('en-IN')` for `₹` currency and `en-GB` (`DD/MM/YYYY`) dates |

---

## Project Structure

```text
.
├── server.ts                      # Express server entry point + Vite dev middleware / static prod serving
├── package.json                   # Project dependencies and npm scripts
├── tsconfig.json                  # TypeScript configuration
├── vite.config.ts                 # Vite bundler configuration
├── index.html                     # HTML entry point & web fonts
├── .env.example                   # Environment variable template
├── data/
│   └── ems.db                     # Auto-created SQLite database file (WAL mode)
├── server/
│   ├── db/
│   │   ├── config.ts              # SQLite connection, WAL mode, and foreign key pragmas
│   │   └── init.ts                # Table creation, seed data (6 depts, 24 employees), activity logger
│   └── routes/
│       ├── employeesV1.ts         # Spec-aligned CRUD, status patch, batch delete, & report endpoints
│       ├── employees.ts           # Extended employee query, filter, sort, & pagination routes
│       ├── dashboard.ts           # Aggregated dashboard analytics route
│       ├── departments.ts         # Department CRUD routes
│       ├── reports.ts             # Extended reporting routes
│       ├── activity.ts            # Audit / activity log routes
│       └── settings.ts            # System health, DB metadata, and sample data reset routes
└── src/
    ├── main.tsx                   # React root mount
    ├── App.tsx                    # Multi-tab UI (Dashboard, Add, View, Edit, Search, Reports)
    ├── index.css                  # Tailwind CSS setup and base styles
    ├── types/
    │   └── index.ts               # TypeScript DTOs and domain interfaces
    ├── services/
    │   └── api.ts                 # Typed fetch wrapper for backend API endpoints
    ├── utils/
    │   └── format.ts              # INR currency, DD/MM/YYYY date, byte size, and CSV export helpers
    └── components/
        ├── ConfirmModal.tsx       # Delete confirmation dialog
        └── ToastContainer.tsx     # Success & error toast notifications
```

---

## Features

The application separates each workflow into its own dedicated view via the top navigation bar (`Dashboard`, `Add Employee`, `View Employees`, `Search Employee`, `Reports`):

### 1. Dashboard
- **Action Bar:** Quick buttons for **Refresh Dashboard**, **+ Add Employee**, and **View All**.
- **KPI Summary Cards:**
  - **Total Employees:** Total headcount along with Male / Female / Other split.
  - **Active Members:** Count and percentage of currently active employees (`status === 'Active'`).
  - **Offline Members:** Count and percentage of away/offline employees, broken down into `Inactive`, `On Leave`, and `Probation`.
  - **Average Basic Salary:** Mean compensation in `₹` with **Total Payroll** subtext.
- **Member Availability & Quick Highlights Panels:**
  - **Active Members List:** Scrollable directory of active employees showing employee number, designation, salary, and a one-click **Set Offline** button.
  - **Offline Members List:** Scrollable directory of offline employees (`Inactive`, `On Leave`, `Probation`) with color-coded status dots and a one-click **Set Active** button.
  - **Quick Highlights:** Summary metrics for **Total Payroll**, **Highest Salary** (with employee name), **Lowest Salary** (with employee name), **Avg. Experience** (in years), and **Joined This Year**, plus direct links to the **Salary Report** and **Experience Report**.
- **Recent Employees Table:** Displays the 5 most recently added records with live status indicators, `Date of Joining`, `Gender`, `Basic Salary`, and quick **Edit** / **Delete** actions.

### 2. Add Employee
- Captures **Employee Name**, **Date of Joining** (calendar picker capped at today's date), **Gender** (`Male`, `Female`, `Other`), and **Basic Salary** (`DECIMAL(10,2)`).
- Performs client- and server-side validation with inline `role="alert"` feedback and **Reset** button.

### 3. View Employees & Edit Employee Details
- **View Employees:** Full tabular directory (`Employee No`, `Employee Name`, `Date of Joining`, `Gender`, `Basic Salary`, `Actions`) with **Refresh Employees**, yellow **Edit**, and red **Delete** buttons.
- **Delete Confirmation Modal:** Prevents accidental deletions before issuing `DELETE /api/v1/employees/:empNo`.
- **Edit Employee Details:** Dedicated edit view opened from any **Edit** button, displaying read-only **Employee Number** and editable fields for **Employee Name**, **Date of Joining**, **Gender**, **Basic Salary**, and **Member Status** (`Active`, `Inactive`, `On Leave`, `Probation`).

### 4. Search Employee
- Instant lookup by **Employee Number** (`empNo`, e.g., `1`, or employee code such as `EMP-1001`) via `GET /api/v1/employees/:empNo`.
- Renders the matching employee record in a table with **Edit** and **Delete** actions, or an inline error message (`404 Not Found`) if no match exists.

### 5. Employee Reports
Three report generators under the **Reports** tab:
1. **Name Prefix:** Case-insensitive starting-letter search (`GET /api/v1/employees/reports/prefix?letter=...`), safely escaping SQL wildcard characters (`%`, `_`, `\`).
2. **Experience:** Filters employees whose joining date falls before `today - years` (`GET /api/v1/employees/reports/experience?years=...`).
3. **Salary:** Filters employees earning at least the specified minimum basic salary, ordered descending (`GET /api/v1/employees/reports/salary?minSalary=...`).

---

## Database Schema & Sample Data

On startup, `server.ts` invokes `initializeDatabase()` (`server/db/init.ts`), creating `data/ems.db` with `WAL` journal mode and `foreign_keys = ON`.

### Tables
- **`departments`**: `id`, `name` (unique), `code` (unique), `manager_name`, `description`, `budget`, `created_at`, `updated_at`.
- **`employees`**: `id` (`empNo`), `employee_code` (unique, e.g., `EMP-1001`), `full_name`, `email` (unique), `phone`, `gender`, `date_of_birth`, `department_id` (FK → `departments.id`), `designation`, `joining_date`, `salary`, `experience`, `status` (`Active` | `Inactive` | `On Leave` | `Probation`), `address`, `created_at`, `updated_at`.
- **`activity_logs`**: `id`, `action` (`CREATE` | `UPDATE` | `DELETE` | `SYSTEM`), `entity_type`, `entity_id`, `entity_name`, `details`, `created_at`.

When empty, the database automatically seeds **6 departments** (`Human Resources`, `Information Technology`, `Finance`, `Marketing`, `Sales`, `Operations`), **24 sample employees** across `Active`, `On Leave`, `Probation`, and `Inactive` statuses, and initial audit log entries.

---

## Validation Rules

Both the frontend forms and `/api/v1/employees` backend endpoints enforce the following rules (returning `400 Bad Request` with a descriptive JSON `{ "error": "..." }` message on failure):

| Field | Rule |
| --- | --- |
| `empName` | Required, non-blank after trimming, maximum `100` characters (`@NotBlank`) |
| `doj` | Valid calendar date in `YYYY-MM-DD` format, must be today or in the past (`@PastOrPresent`) |
| `gender` | Must be one of `Male`, `Female`, or `Other` |
| `bsalary` | Finite number strictly greater than `0` and up to `99,999,999.99` (rounded to 2 decimal places) |
| `status` | Optional on `POST`/`PUT` (defaults to `Active` on create); must be `Active`, `Inactive`, `On Leave`, or `Probation` when provided |

---

## REST API Reference

### Primary `/api/v1/employees` Endpoints

| Method | Endpoint | Description | Success Status | Error Statuses |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/employees` | List all employees ordered by `empNo` | `200 OK` | `500` |
| `GET` | `/api/v1/employees/:empNo` | Find employee by numeric `empNo` or `EMP-XXXX` code | `200 OK` | `404`, `500` |
| `POST` | `/api/v1/employees` | Create a new employee record | `201 Created` | `400`, `500` |
| `PUT` | `/api/v1/employees/:empNo` | Update an existing employee record (and optional `status`) | `200 OK` | `400`, `404`, `500` |
| `PATCH` | `/api/v1/employees/:empNo/status` | Update member status (`Active`, `Inactive`, `On Leave`, `Probation`) | `200 OK` | `400`, `404`, `500` |
| `DELETE` | `/api/v1/employees/:empNo` | Delete an employee record | `204 No Content` | `404`, `500` |
| `POST` | `/api/v1/employees/batch-delete` | Delete multiple employees (`{ "empNos": [1, 2] }`) | `200 OK` | `400`, `404`, `500` |
| `GET` | `/api/v1/employees/reports/prefix?letter=A` | Employees whose name starts with `letter` | `200 OK` | `400`, `500` |
| `GET` | `/api/v1/employees/reports/experience?years=5` | Employees who joined more than `years` ago | `200 OK` | `400`, `500` |
| `GET` | `/api/v1/employees/reports/salary?minSalary=500000` | Employees with `bsalary >= minSalary` (descending) | `200 OK` | `400`, `500` |

#### Example `POST /api/v1/employees` Request & Response

```bash
curl -X POST http://localhost:3000/api/v1/employees \
  -H "Content-Type: application/json" \
  -d '{
    "empName": "Riya Sen",
    "doj": "2024-06-15",
    "gender": "Female",
    "bsalary": 750000
  }'
```

Response (`201 Created`):

```json
{
  "empNo": 25,
  "employeeCode": "EMP-1025",
  "empName": "Riya Sen",
  "doj": "2024-06-15",
  "gender": "Female",
  "bsalary": 750000,
  "email": "riya.sen.emp-1025@company.com",
  "phone": "+91 98000 00000",
  "departmentId": 1,
  "departmentName": "Human Resources",
  "designation": "Staff Member",
  "experience": 2.5,
  "status": "Active"
}
```

#### Example `PATCH /api/v1/employees/:empNo/status` Request

```bash
curl -X PATCH http://localhost:3000/api/v1/employees/1/status \
  -H "Content-Type: application/json" \
  -d '{ "status": "Inactive" }'
```

### Supporting Backend Endpoints

- `GET /api/health` — Returns `{ "status": "ok", "timestamp": "..." }`.
- `GET /api/dashboard` — Aggregated counts, salary brackets, hiring metrics, and recent activity.
- `GET|POST|PUT|DELETE /api/employees` — Paginated, filterable, sortable employee list and CSV export endpoints.
- `GET|POST|PUT|DELETE /api/departments` — Department management endpoints.
- `GET /api/reports/{department,salary,experience,prefix,joining,status}` — Extended analytical report endpoints.
- `GET /api/activity` — Paginated audit log entries.
- `GET /api/settings` & `POST /api/settings/reset` — Inspect database metadata or reset SQLite back to the 24 default sample employees and 6 departments.

---

## Getting Started

### Prerequisites
- **Node.js** `v20+` (tested on `v22.x`)
- **npm**

### Installation & Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server (Express API + Vite SPA on port `3000`):**
   ```bash
   npm run dev
   ```

3. **Open in browser:**
   Navigate to `http://localhost:3000`.

4. **Production build & start:**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

### Available NPM Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `npm run dev` | `tsx server.ts` | Runs Express API + Vite dev middleware on port `3000` |
| `npm run build` | `vite build` | Builds the production frontend bundle into `dist/` |
| `npm start` | `node server.ts` | Serves the production Express backend and static `dist/` bundle |
| `npm run lint` | `tsc --noEmit` | Runs strict TypeScript type-checking across the codebase |
| `npm run preview` | `vite preview` | Previews the built `dist/` bundle |
| `npm run clean` | `rm -rf dist server.js` | Removes build artifacts |

### Environment Variables

See `.env.example` for reference:
- `PORT` *(optional)*: HTTP port for the Express server (defaults to `3000`).
- `NODE_ENV` *(optional)*: Set to `production` when serving the compiled `dist/` bundle via `npm start`.
- `APP_URL` *(optional)*: Public URL when deployed.
- `GEMINI_API_KEY` *(optional)*: Runtime API key placeholder if extended with Gemini features.
