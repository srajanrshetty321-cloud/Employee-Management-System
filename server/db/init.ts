import { db } from './config.ts';

interface SeedDepartment {
  name: string;
  code: string;
  manager_name: string;
  description: string;
  budget: number;
}

interface SeedEmployee {
  employee_code: string;
  full_name: string;
  email: string;
  phone: string;
  gender: string;
  date_of_birth: string;
  department_name: string;
  designation: string;
  joining_date: string;
  salary: number;
  experience: number;
  status: string;
  address: string;
}

function formatDateOffset(monthsAgo: number, day: number): string {
  const now = new Date();
  const safeDay = monthsAgo === 0 ? Math.min(day, now.getDate()) : Math.min(day, 28);
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, safeDay);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DEFAULT_DEPARTMENTS: SeedDepartment[] = [
  {
    name: 'Human Resources',
    code: 'HR',
    manager_name: 'Ananya Sharma',
    description: 'Talent acquisition, employee relations, payroll compliance, and workplace culture.',
    budget: 4200000,
  },
  {
    name: 'Information Technology',
    code: 'IT',
    manager_name: 'Vikram Patel',
    description: 'Software engineering, cloud infrastructure, cybersecurity, and internal systems.',
    budget: 18500000,
  },
  {
    name: 'Finance',
    code: 'FIN',
    manager_name: 'Meera Nair',
    description: 'Corporate accounting, budgeting, financial forecasting, and audit controls.',
    budget: 6800000,
  },
  {
    name: 'Marketing',
    code: 'MKT',
    manager_name: 'Rohan Deshmukh',
    description: 'Brand strategy, digital campaigns, product positioning, and market analytics.',
    budget: 5400000,
  },
  {
    name: 'Sales',
    code: 'SLS',
    manager_name: 'Siddharth Rao',
    description: 'Enterprise partnerships, account management, revenue growth, and client onboarding.',
    budget: 8900000,
  },
  {
    name: 'Operations',
    code: 'OPS',
    manager_name: 'Kavita Iyer',
    description: 'Supply chain logistics, vendor coordination, facilities, and service delivery.',
    budget: 7600000,
  },
];

function getSampleEmployees(): SeedEmployee[] {
  return [
    {
      employee_code: 'EMP-1001',
      full_name: 'Ananya Sharma',
      email: 'ananya.sharma@company.com',
      phone: '+1 (415) 555-0101',
      gender: 'Female',
      date_of_birth: '1988-04-12',
      department_name: 'Human Resources',
      designation: 'HR Director',
      joining_date: '2020-03-15',
      salary: 1450000,
      experience: 11,
      status: 'Active',
      address: '420 Market St, Suite 300, San Francisco, CA',
    },
    {
      employee_code: 'EMP-1002',
      full_name: 'Vikram Patel',
      email: 'vikram.patel@company.com',
      phone: '+1 (415) 555-0102',
      gender: 'Male',
      date_of_birth: '1986-09-23',
      department_name: 'Information Technology',
      designation: 'VP of Engineering',
      joining_date: '2019-07-01',
      salary: 2450000,
      experience: 14,
      status: 'Active',
      address: '890 Mission Blvd, San Jose, CA',
    },
    {
      employee_code: 'EMP-1003',
      full_name: 'Meera Nair',
      email: 'meera.nair@company.com',
      phone: '+1 (415) 555-0103',
      gender: 'Female',
      date_of_birth: '1989-11-05',
      department_name: 'Finance',
      designation: 'Finance Controller',
      joining_date: '2021-01-18',
      salary: 1620000,
      experience: 10,
      status: 'Active',
      address: '155 Pine Ridge Ave, Oakland, CA',
    },
    {
      employee_code: 'EMP-1004',
      full_name: 'Rohan Deshmukh',
      email: 'rohan.deshmukh@company.com',
      phone: '+1 (415) 555-0104',
      gender: 'Male',
      date_of_birth: '1991-02-19',
      department_name: 'Marketing',
      designation: 'Marketing Lead',
      joining_date: '2021-06-10',
      salary: 1180000,
      experience: 8,
      status: 'Active',
      address: '712 Valencia St, San Francisco, CA',
    },
    {
      employee_code: 'EMP-1005',
      full_name: 'Siddharth Rao',
      email: 'siddharth.rao@company.com',
      phone: '+1 (415) 555-0105',
      gender: 'Male',
      date_of_birth: '1987-06-30',
      department_name: 'Sales',
      designation: 'Head of Enterprise Sales',
      joining_date: '2020-09-01',
      salary: 2100000,
      experience: 12,
      status: 'Active',
      address: '304 Waverley St, Palo Alto, CA',
    },
    {
      employee_code: 'EMP-1006',
      full_name: 'Kavita Iyer',
      email: 'kavita.iyer@company.com',
      phone: '+1 (415) 555-0106',
      gender: 'Female',
      date_of_birth: '1990-08-14',
      department_name: 'Operations',
      designation: 'Operations Manager',
      joining_date: '2021-11-08',
      salary: 1280000,
      experience: 9,
      status: 'Active',
      address: '215 University Ave, Berkeley, CA',
    },
    {
      employee_code: 'EMP-1007',
      full_name: 'Arjun Malhotra',
      email: 'arjun.malhotra@company.com',
      phone: '+1 (415) 555-0107',
      gender: 'Male',
      date_of_birth: '1994-03-27',
      department_name: 'Information Technology',
      designation: 'Senior Full-Stack Engineer',
      joining_date: '2022-04-12',
      salary: 1750000,
      experience: 7,
      status: 'Active',
      address: '620 Castro St, Mountain View, CA',
    },
    {
      employee_code: 'EMP-1008',
      full_name: 'Priya Menon',
      email: 'priya.menon@company.com',
      phone: '+1 (415) 555-0108',
      gender: 'Female',
      date_of_birth: '1995-12-09',
      department_name: 'Information Technology',
      designation: 'Cloud DevOps Engineer',
      joining_date: '2023-02-20',
      salary: 1380000,
      experience: 5,
      status: 'On Leave',
      address: '98 El Camino Real, Sunnyvale, CA',
    },
    {
      employee_code: 'EMP-1009',
      full_name: 'Daniel Brooks',
      email: 'daniel.brooks@company.com',
      phone: '+1 (415) 555-0109',
      gender: 'Male',
      date_of_birth: '1993-05-16',
      department_name: 'Finance',
      designation: 'Senior Financial Analyst',
      joining_date: '2022-08-15',
      salary: 1050000,
      experience: 6,
      status: 'Active',
      address: '410 Harrison St, San Francisco, CA',
    },
    {
      employee_code: 'EMP-1010',
      full_name: 'Elena Rostova',
      email: 'elena.rostova@company.com',
      phone: '+1 (415) 555-0110',
      gender: 'Female',
      date_of_birth: '1996-01-22',
      department_name: 'Marketing',
      designation: 'Growth Strategist',
      joining_date: '2023-05-03',
      salary: 860000,
      experience: 4,
      status: 'Active',
      address: '1340 Folsom St, San Francisco, CA',
    },
    {
      employee_code: 'EMP-1011',
      full_name: 'Marcus Chen',
      email: 'marcus.chen@company.com',
      phone: '+1 (415) 555-0111',
      gender: 'Male',
      date_of_birth: '1992-10-11',
      department_name: 'Information Technology',
      designation: 'Data Systems Architect',
      joining_date: '2022-01-10',
      salary: 2150000,
      experience: 8,
      status: 'Active',
      address: '540 Bryant St, Palo Alto, CA',
    },
    {
      employee_code: 'EMP-1012',
      full_name: 'Hannah Alvarez',
      email: 'hannah.alvarez@company.com',
      phone: '+1 (415) 555-0112',
      gender: 'Female',
      date_of_birth: '1997-07-04',
      department_name: 'Human Resources',
      designation: 'Talent Acquisition Specialist',
      joining_date: '2024-01-22',
      salary: 640000,
      experience: 3,
      status: 'Active',
      address: '820 Howard St, San Francisco, CA',
    },
    {
      employee_code: 'EMP-1013',
      full_name: 'Lucas Bennett',
      email: 'lucas.bennett@company.com',
      phone: '+1 (415) 555-0113',
      gender: 'Male',
      date_of_birth: '1994-11-28',
      department_name: 'Sales',
      designation: 'Account Executive',
      joining_date: '2023-09-14',
      salary: 950000,
      experience: 5,
      status: 'Active',
      address: '295 Santa Clara St, San Jose, CA',
    },
    {
      employee_code: 'EMP-1014',
      full_name: 'Neha Kulkarni',
      email: 'neha.kulkarni@company.com',
      phone: '+1 (415) 555-0114',
      gender: 'Female',
      date_of_birth: '1998-04-08',
      department_name: 'Information Technology',
      designation: 'Frontend Engineer',
      joining_date: formatDateOffset(4, 12),
      salary: 920000,
      experience: 3,
      status: 'Active',
      address: '1100 Park Ave, Emeryville, CA',
    },
    {
      employee_code: 'EMP-1015',
      full_name: 'Benjamin Foster',
      email: 'benjamin.foster@company.com',
      phone: '+1 (415) 555-0115',
      gender: 'Male',
      date_of_birth: '1991-09-02',
      department_name: 'Operations',
      designation: 'Supply Chain Coordinator',
      joining_date: '2023-03-11',
      salary: 780000,
      experience: 6,
      status: 'On Leave',
      address: '77 Broadway, Oakland, CA',
    },
    {
      employee_code: 'EMP-1016',
      full_name: 'Sophia Kim',
      email: 'sophia.kim@company.com',
      phone: '+1 (415) 555-0116',
      gender: 'Female',
      date_of_birth: '1996-06-15',
      department_name: 'Finance',
      designation: 'Payroll & Compliance Officer',
      joining_date: formatDateOffset(3, 19),
      salary: 740000,
      experience: 4,
      status: 'Active',
      address: '501 Townsend St, San Francisco, CA',
    },
    {
      employee_code: 'EMP-1017',
      full_name: 'Aditya Verma',
      email: 'aditya.verma@company.com',
      phone: '+1 (415) 555-0117',
      gender: 'Male',
      date_of_birth: '1999-02-14',
      department_name: 'Information Technology',
      designation: 'Junior QA Engineer',
      joining_date: formatDateOffset(2, 7),
      salary: 540000,
      experience: 2,
      status: 'Probation',
      address: '330 N Mathilda Ave, Sunnyvale, CA',
    },
    {
      employee_code: 'EMP-1018',
      full_name: 'Claire Jenkins',
      email: 'claire.jenkins@company.com',
      phone: '+1 (415) 555-0118',
      gender: 'Female',
      date_of_birth: '1995-08-21',
      department_name: 'Sales',
      designation: 'Client Success Manager',
      joining_date: formatDateOffset(2, 22),
      salary: 880000,
      experience: 4,
      status: 'Active',
      address: '1900 Embarcadero Rd, Palo Alto, CA',
    },
    {
      employee_code: 'EMP-1019',
      full_name: 'Tariq Hassan',
      email: 'tariq.hassan@company.com',
      phone: '+1 (415) 555-0119',
      gender: 'Male',
      date_of_birth: '1990-12-03',
      department_name: 'Operations',
      designation: 'Facilities & Logistics Specialist',
      joining_date: '2022-10-04',
      salary: 720000,
      experience: 7,
      status: 'Inactive',
      address: '450 Grand Ave, Oakland, CA',
    },
    {
      employee_code: 'EMP-1020',
      full_name: 'Olivia Grant',
      email: 'olivia.grant@company.com',
      phone: '+1 (415) 555-0120',
      gender: 'Female',
      date_of_birth: '1998-07-17',
      department_name: 'Marketing',
      designation: 'Content Marketing Specialist',
      joining_date: formatDateOffset(1, 14),
      salary: 580000,
      experience: 2,
      status: 'Active',
      address: '675 Polk St, San Francisco, CA',
    },
    {
      employee_code: 'EMP-1021',
      full_name: 'Karthik Subramanian',
      email: 'karthik.s@company.com',
      phone: '+1 (415) 555-0121',
      gender: 'Male',
      date_of_birth: '1997-03-09',
      department_name: 'Information Technology',
      designation: 'Backend Engineer',
      joining_date: formatDateOffset(0, 4),
      salary: 1120000,
      experience: 4,
      status: 'Active',
      address: '2100 Stevens Creek Blvd, Cupertino, CA',
    },
    {
      employee_code: 'EMP-1022',
      full_name: 'Isabella Morales',
      email: 'isabella.morales@company.com',
      phone: '+1 (415) 555-0122',
      gender: 'Female',
      date_of_birth: '2000-05-25',
      department_name: 'Human Resources',
      designation: 'People Operations Associate',
      joining_date: formatDateOffset(0, 11),
      salary: 480000,
      experience: 1,
      status: 'Probation',
      address: '940 Larkin St, San Francisco, CA',
    },
    {
      employee_code: 'EMP-1023',
      full_name: 'Ethan Reynolds',
      email: 'ethan.reynolds@company.com',
      phone: '+1 (415) 555-0123',
      gender: 'Male',
      date_of_birth: '1993-01-30',
      department_name: 'Sales',
      designation: 'Regional Sales Manager',
      joining_date: formatDateOffset(0, 18),
      salary: 1320000,
      experience: 6,
      status: 'Active',
      address: '1450 S Bascom Ave, Campbell, CA',
    },
    {
      employee_code: 'EMP-1024',
      full_name: 'Aarav Joshi',
      email: 'aarav.joshi@company.com',
      phone: '+1 (415) 555-0124',
      gender: 'Male',
      date_of_birth: '1996-10-19',
      department_name: 'Marketing',
      designation: 'Performance Marketing Analyst',
      joining_date: formatDateOffset(5, 9),
      salary: 680000,
      experience: 3,
      status: 'Inactive',
      address: '880 Duboce Ave, San Francisco, CA',
    },
  ];
}

export function createTables(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      manager_name TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      budget REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      gender TEXT NOT NULL,
      date_of_birth TEXT NOT NULL,
      department_id INTEGER NOT NULL,
      designation TEXT NOT NULL,
      joining_date TEXT NOT NULL,
      salary REAL NOT NULL,
      experience REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Active',
      address TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (department_id) REFERENCES departments(id) ON UPDATE CASCADE ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      entity_name TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_employees_dept ON employees(department_id);
    CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);
    CREATE INDEX IF NOT EXISTS idx_employees_name ON employees(full_name);
    CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
  `);
}

export function seedInitialData(): void {
  const deptCountRow = db.prepare('SELECT COUNT(*) AS count FROM departments').get() as { count: number };
  const empCountRow = db.prepare('SELECT COUNT(*) AS count FROM employees').get() as { count: number };

  if (deptCountRow.count > 0 || empCountRow.count > 0) {
    return;
  }

  const insertDept = db.prepare(`
    INSERT INTO departments (name, code, manager_name, description, budget)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertEmp = db.prepare(`
    INSERT INTO employees (
      employee_code, full_name, email, phone, gender, date_of_birth,
      department_id, designation, joining_date, salary, experience, status, address
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertActivity = db.prepare(`
    INSERT INTO activity_logs (action, entity_type, entity_id, entity_name, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const runSeed = db.transaction(() => {
    const deptIdMap = new Map<string, number>();

    for (const dept of DEFAULT_DEPARTMENTS) {
      const result = insertDept.run(dept.name, dept.code, dept.manager_name, dept.description, dept.budget);
      deptIdMap.set(dept.name, Number(result.lastInsertRowid));
    }

    const employees = getSampleEmployees();
    for (const emp of employees) {
      const deptId = deptIdMap.get(emp.department_name);
      if (!deptId) continue;
      insertEmp.run(
        emp.employee_code,
        emp.full_name,
        emp.email,
        emp.phone,
        emp.gender,
        emp.date_of_birth,
        deptId,
        emp.designation,
        emp.joining_date,
        emp.salary,
        emp.experience,
        emp.status,
        emp.address
      );
    }

    const recentActivities = [
      ['CREATE', 'Employee', 'EMP-1023', 'Ethan Reynolds', 'Onboarded as Regional Sales Manager in Sales', formatDateOffset(0, 18) + ' 09:30:00'],
      ['CREATE', 'Employee', 'EMP-1022', 'Isabella Morales', 'Onboarded as People Operations Associate in Human Resources', formatDateOffset(0, 11) + ' 11:15:00'],
      ['CREATE', 'Employee', 'EMP-1021', 'Karthik Subramanian', 'Onboarded as Backend Engineer in Information Technology', formatDateOffset(0, 4) + ' 10:00:00'],
      ['UPDATE', 'Employee', 'EMP-1008', 'Priya Menon', 'Updated employment status to On Leave', formatDateOffset(0, 2) + ' 14:45:00'],
      ['SYSTEM', 'System', 'DB-INIT', 'System Initialization', 'Initialized SQLite database with 6 departments and 24 employee records', formatDateOffset(0, 1) + ' 08:00:00'],
    ];

    for (const [action, entityType, entityId, entityName, details, createdAt] of recentActivities) {
      insertActivity.run(action, entityType, entityId, entityName, details, createdAt);
    }
  });

  runSeed();
}

export function initializeDatabase(): void {
  createTables();
  seedInitialData();
}

export function resetDatabaseToSample(): void {
  const runReset = db.transaction(() => {
    db.prepare('DELETE FROM employees').run();
    db.prepare('DELETE FROM departments').run();
    db.prepare('DELETE FROM activity_logs').run();
    db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('employees', 'departments', 'activity_logs')").run();
  });

  runReset();
  seedInitialData();
}

export function logActivity(
  action: string,
  entityType: string,
  entityId: string | number,
  entityName: string,
  details: string
): void {
  db.prepare(`
    INSERT INTO activity_logs (action, entity_type, entity_id, entity_name, details)
    VALUES (?, ?, ?, ?, ?)
  `).run(action, entityType, String(entityId), entityName, details);
}
