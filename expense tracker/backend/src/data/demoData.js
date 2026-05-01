export const demoUsers = [
  {
    name: 'Employee',
    username: 'employee',
    email: 'employee@fintrack.dev',
    password: 'employee',
    role: 'user'
  },
  {
    name: 'Deepak',
    username: 'deepak',
    email: 'deepakadmin@fintrack.dev',
    password: 'deepak',
    role: 'admin'
  }
];

export const categories = [
  'Food',
  'Transport',
  'Housing',
  'Utilities',
  'Health',
  'Travel',
  'Subscriptions',
  'Salary',
  'Freelance'
];

const rows = [
  ['employee@fintrack.dev', 'income', 'Salary', 'Acme Payroll', 92000, 0, 2],
  ['employee@fintrack.dev', 'expense', 'Housing', 'Metro Apartments', 24500, 0, 5],
  ['employee@fintrack.dev', 'expense', 'Food', 'Fresh Basket', 5800, 0, 7],
  ['employee@fintrack.dev', 'expense', 'Transport', 'City Metro', 2200, 0, 9],
  ['employee@fintrack.dev', 'expense', 'Subscriptions', 'Cloud Suite', 1499, 0, 11],
  ['employee@fintrack.dev', 'expense', 'Travel', 'Weekend Rail', 3400, 0, 16],
  ['employee@fintrack.dev', 'income', 'Freelance', 'Design Sprint', 18000, 1, 4],
  ['employee@fintrack.dev', 'expense', 'Health', 'Wellness Clinic', 4200, 1, 10],
  ['employee@fintrack.dev', 'expense', 'Utilities', 'Power Grid', 3100, 1, 12],
  ['employee@fintrack.dev', 'expense', 'Food', 'Lunch Club', 7600, 1, 19],
  ['employee@fintrack.dev', 'income', 'Salary', 'Acme Payroll', 92000, 2, 2],
  ['employee@fintrack.dev', 'expense', 'Housing', 'Metro Apartments', 24500, 2, 5],
  ['employee@fintrack.dev', 'expense', 'Travel', 'Client Visit', 9800, 2, 14],
  ['employee@fintrack.dev', 'expense', 'Transport', 'Ride Share', 3600, 2, 18],
  ['employee@fintrack.dev', 'income', 'Salary', 'Acme Payroll', 92000, 3, 2],
  ['employee@fintrack.dev', 'expense', 'Food', 'Grocery Hub', 6400, 3, 9],
  ['employee@fintrack.dev', 'expense', 'Subscriptions', 'Productivity App', 999, 3, 13],
  ['deepakadmin@fintrack.dev', 'income', 'Salary', 'Platform Payroll', 132000, 0, 1],
  ['deepakadmin@fintrack.dev', 'expense', 'Travel', 'Conference Stay', 18500, 0, 8],
  ['deepakadmin@fintrack.dev', 'expense', 'Food', 'Team Dinner', 9200, 0, 15],
  ['deepakadmin@fintrack.dev', 'income', 'Freelance', 'API Consulting', 42000, 1, 6],
  ['deepakadmin@fintrack.dev', 'expense', 'Utilities', 'Office Internet', 5400, 1, 12]
];

export function createDemoExpenses(userLookup) {
  const now = new Date();

  return rows.map(([email, type, category, merchant, amount, monthOffset, day]) => ({
    user: userLookup.get(email),
    type,
    category,
    merchant,
    amount,
    currency: 'INR',
    date: new Date(now.getFullYear(), now.getMonth() - monthOffset, day),
    note: type === 'income' ? 'Recurring income' : 'Auto-seeded demo transaction'
  }));
}

