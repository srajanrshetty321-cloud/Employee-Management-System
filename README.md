
# Employee Management System

A full-stack **Employee Management System** built using **React 19, TypeScript, Tailwind CSS, Node.js, Express, and SQLite**.

This application provides an easy-to-use interface for managing employee records, tracking workforce availability, searching employee details, and generating employee reports.

---

## 🚀 Live Demo

**Live Application:** [Employee Management System](employee-management-system-production-dcff56da.up.railway.app)
employee-management-system-production-dcff56da.up.railway.app
**Deployment Platform:** Railway

**Source Code:** [GitHub Repository](YOUR-GITHUB-REPOSITORY-URL)

---

## 📸 Application Screenshots

### 1. Dashboard

Displays total employees and workforce statistics.

![Dashboard](screenshots/dashboard.webp)
<img width="1916" height="1012" alt="image" src="https://github.com/user-attachments/assets/52dc8932-0678-4a51-bade-2fd87943857c" />


### 2. Add Employee

Allows users to add new employee records.

![Add Employee](screenshots/add-employee.webp)
<img width="1917" height="897" alt="add employee" src="https://github.com/user-attachments/assets/f4ad285b-3bac-45d6-a3b1-1f7d3a5c2ee5" />


### 3. View Employees

Displays employee records with edit and delete options.

![View Employees](screenshots/view-employees.webp)
<img width="1917" height="895" alt="viewemployee" src="https://github.com/user-attachments/assets/710a1a23-32f2-41c7-89e8-35f25c3bae3f" />


### 4. Search Employee

Allows users to search employees using their employee number.

![Search Employee](screenshots/search-employee.webp)
<img width="1911" height="896" alt="search" src="https://github.com/user-attachments/assets/23ce460c-e2d5-46eb-a2e0-2a0cecd8d6e3" />


### 5. Employee Reports

Generates reports based on employee name prefix, experience, and salary.

![Employee Reports](screenshots/reports.webp)
<img width="1917" height="896" alt="report" src="https://github.com/user-attachments/assets/f6983de9-871d-4863-801a-9d9f1254d254" />


---

## 📑 Table of Contents

- About the Project
- Live Demo
- Application Screenshots
- Tech Stack
- Project Structure
- Features
- Database Schema
- Validation Rules
- REST API Reference
- Installation and Setup
- Environment Variables
- Deployment
- Future Enhancements
- Conclusion

---

## 📌 About the Project

The Employee Management System is designed to simplify employee record management.

It provides a centralized application where users can:

- Add new employees.
- View all employee records.
- Update employee information.
- Delete employee records.
- Search employees by employee number.
- Generate employee reports.
- View dashboard statistics.
- Track employee availability.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Build Tool | Vite 8 |
| Backend | Node.js, Express 4 |
| Database | SQLite |
| Database Library | better-sqlite3 |
| Icons | Lucide React |
| API | REST API |

---

## 📂 Project Structure

```text
Employee-Management-System/
│
├── server.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
├── index.html
├── .env.example
│
├── data/
│   └── ems.db
│
├── server/
│   ├── db/
│   │   ├── config.ts
│   │   └── init.ts
│   │
│   └── routes/
│       ├── employeesV1.ts
│       ├── employees.ts
│       ├── dashboard.ts
│       ├── departments.ts
│       ├── reports.ts
│       ├── activity.ts
│       └── settings.ts
│
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   │
│   ├── types/
│   │   └── index.ts
│   │
│   ├── services/
│   │   └── api.ts
│   │
│   ├── utils/
│   │   └── format.ts
│   │
│   └── components/
│       ├── ConfirmModal.tsx
│       └── ToastContainer.tsx
│
└── screenshots/
    ├── dashboard.webp
    ├── add-employee.webp
    ├── view-employees.webp
    ├── search-employee.webp
    └── reports.webp
```

---

## ✨ Features

### 1. Dashboard

- Displays total employee count.
- Shows employee gender statistics.
- Displays active and offline employee counts.
- Shows average basic salary and total payroll.
- Displays highest and lowest salaries.
- Shows average employee experience.
- Displays recently added employees.
- Provides quick access to employee management.

### 2. Add Employee

- Add new employee records.
- Enter employee name.
- Select date of joining.
- Select gender.
- Enter basic salary.
- Validate employee information.
- Reset the form when required.

### 3. View Employees

- Display all employee records.
- View employee number and name.
- View date of joining.
- View gender and basic salary.
- Edit employee information.
- Delete employee records.
- Confirm before deleting records.

### 4. Search Employee

- Search employees using employee number.
- Retrieve employee information.
- Display matching employee records.
- Provide edit and delete options.
- Show an error when an employee is not found.

### 5. Employee Reports

The application provides three report generators.

**Name Prefix Report**
- Search employees using the starting letters of their names.
- Supports case-insensitive searches.

**Experience Report**
- Filter employees based on years of experience.

**Salary Report**
- Filter employees based on minimum basic salary.
- Display salary records in descending order.

---

## 🗄️ Database Schema

The application uses SQLite through the `better-sqlite3` library.

### Database Tables

**1. Employees**

Stores employee information:

- Employee number
- Employee code
- Employee name
- Email
- Phone
- Gender
- Date of birth
- Department
- Designation
- Joining date
- Salary
- Experience
- Employee status

**2. Departments**

Stores department information:

- Department ID
- Department name
- Department code
- Manager name
- Description
- Budget

**3. Activity Logs**

Stores application activity:

- Create employee
- Update employee
- Delete employee
- System activity

### Sample Data

The application initializes:

- 6 departments
- 24 sample employees
- Initial activity log entries

---

## ✅ Validation Rules

| Field | Validation |
|---|---|
| Employee Name | Required, maximum 100 characters |
| Date of Joining | Valid date, today or earlier |
| Gender | Male, Female, or Other |
| Basic Salary | Must be greater than zero |
| Employee Status | Active, Inactive, On Leave, or Probation |

---

## 🔗 REST API Reference

### Employee Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/employees` | Get all employees |
| GET | `/api/v1/employees/:empNo` | Get employee by number |
| POST | `/api/v1/employees` | Add a new employee |
| PUT | `/api/v1/employees/:empNo` | Update employee |
| PATCH | `/api/v1/employees/:empNo/status` | Update employee status |
| DELETE | `/api/v1/employees/:empNo` | Delete employee |
| POST | `/api/v1/employees/batch-delete` | Delete multiple employees |

### Report Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/employees/reports/prefix?letter=A` | Search by name prefix |
| GET | `/api/v1/employees/reports/experience?years=5` | Search by experience |
| GET | `/api/v1/employees/reports/salary?minSalary=500000` | Search by minimum salary |

### Supporting Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check application health |
| GET | `/api/dashboard` | Get dashboard statistics |
| GET | `/api/employees` | Employee management |
| GET | `/api/departments` | Department management |
| GET | `/api/activity` | View activity logs |
| GET | `/api/settings` | View application settings |

---

## 💻 Installation and Setup

### Prerequisites

- Node.js version 20 or above
- npm
- Git
- Visual Studio Code (recommended)

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Open the Project

```bash
cd Employee-Management-System
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Start the Development Server

```bash
npm run dev
```

### Step 5: Open the Application

```text
http://localhost:3000
```

---

## 📦 Available NPM Scripts

| Command | Description |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start development server |
| `npm run build` | Build production frontend |
| `npm start` | Start production server |
| `npm run lint` | Check TypeScript |
| `npm run preview` | Preview production frontend |
| `npm run clean` | Remove build artifacts |

---

## ⚙️ Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Application server port |
| `NODE_ENV` | Application environment |
| `APP_URL` | Public application URL |
| `GEMINI_API_KEY` | Optional Gemini API key |

Refer to `.env.example` for the environment variable template.

Never upload private API keys or passwords to GitHub.

---

## 🚂 Deployment on Railway

The application can be deployed using Railway.

### Deployment Steps

1. Push the project to GitHub.
2. Sign in to Railway.
3. Create a new Railway project.
4. Select Deploy from GitHub Repo.
5. Choose the Employee Management System repository.
6. Configure the required environment variables.
7. Deploy the application.
8. Generate a public domain from Railway Networking settings.
9. Add the generated URL to the Live Demo section above.

**Database Note:** This project uses SQLite. Configure persistent storage for the SQLite database in Railway so employee records are retained across redeployments.

---

## 🔮 Future Enhancements

- User authentication and login.
- Role-based access control.
- Employee profile management.
- Attendance management.
- Leave management.
- Payroll management.
- PDF report generation.
- Email notifications.
- Advanced analytics.

---

## 🎯 Conclusion

The Employee Management System provides a centralized solution for managing employee records efficiently.

It combines a modern web interface, RESTful backend services, database management, employee search functionality, and reporting features in one application.

The project demonstrates full-stack web development concepts, including frontend development, backend API integration, database operations, CRUD functionality, and application deployment.

---

## 👨‍💻 Project Information

**Project Name:** Employee Management System

**Category:** Full-Stack Web Development

**Frontend:** React, TypeScript, Tailwind CSS

**Backend:** Node.js, Express

**Database:** SQLite

**Deployment:** Railway
