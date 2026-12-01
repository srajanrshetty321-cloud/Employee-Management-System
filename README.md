# Employee Management System

A full-stack **Employee Management System** built with **React**, **TypeScript**, **Tailwind CSS**, **Chart.js**, **Node.js / Express**, and **SQLite**, featuring Indian Rupee (`INR / ₹`) formatting, `DD/MM/YYYY` dates, workforce analytics, and RESTful `/api/v1/employees` endpoints.

## Screenshots

### 1. Dashboard Overview
![Dashboard](screenshots/01-dashboard.png)

### 2. Employee Directory & Quick Add Form
![Employee Directory](screenshots/02-employees.png)

### 3. Employee Details View
![Employee Details](screenshots/03-employee-details.png)

### 4. Department Management
![Departments](screenshots/04-departments.png)

### 5. Analytics & Reports
![Reports](screenshots/05-reports.png)

### 6. REST API & Database Settings
![Settings](screenshots/06-settings.png)

## Features

- **Dashboard:** Live KPI cards (Total Employees, Active Employees, Departments, Average Salary, New Hires This Month, Employees on Leave), department distribution chart, INR salary brackets, monthly hiring chart, recent additions, recent activity log, and quick search by Employee Number.
- **Employee Management:**
  - Quick Add Employee form (`EmpName`, non-future `DoJ`, `Gender` radio options `Male`/`Female`/`Other`, `Basic Salary` in `₹`, `Save Employee`, and `Reset`).
  - Full HR profile modal, search, multi-filter panel, column sorting, pagination, CSV export, and View/Edit/Delete actions.
- **Department Management:** Create, edit, view, and delete departments with headcount and payroll metrics.
- **Reports:** Prefix (`?letter=`), Minimum Experience (`?years=`), Salary Threshold (`?minSalary=` above/below), Department Summary, Joining Date Range, and Active/Inactive Workforce reports.
- **REST API (`/api/v1/employees`):** Full CRUD (`201 Created`, `200 OK`, `204 No Content`, `400 Bad Request`, `404 Not Found`) and report endpoints backed by SQLite.

## Running Locally

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.
