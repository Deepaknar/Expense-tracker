import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  BadgeIndianRupee,
  Download,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  Wallet
} from 'lucide-react';
import { api } from './api.js';

const categories = ['Food', 'Transport', 'Housing', 'Utilities', 'Health', 'Travel', 'Subscriptions', 'Salary', 'Freelance'];

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
});

const defaultExpense = {
  type: 'expense',
  category: 'Food',
  merchant: '',
  amount: '',
  currency: 'INR',
  date: new Date().toISOString().slice(0, 10),
  note: ''
};

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('expense-token') || '');
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    username: 'employee',
    email: '',
    password: 'employee'
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [users, setUsers] = useState([]);
  const [overview, setOverview] = useState(null);
  const [filters, setFilters] = useState({ category: '', type: '' });
  const [expenseForm, setExpenseForm] = useState(defaultExpense);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const isDeepakAdmin = currentUser?.role === 'admin' && currentUser?.username === 'deepak';

  useEffect(() => {
    if (!token) {
      return;
    }

    api
      .me(token)
      .then(({ user }) => setCurrentUser(user))
      .catch(() => logout());
  }, [token]);

  useEffect(() => {
    if (!token || !currentUser) {
      return;
    }

    loadWorkspaceData();
  }, [token, currentUser, filters]);

  async function loadWorkspaceData() {
    setLoading(true);
    setMessage('');

    try {
      const [expenseData, summaryData] = await Promise.all([api.expenses(token, filters), api.summary(token)]);
      setExpenses(expenseData.expenses);
      setSummary(summaryData.summary);

      if (isDeepakAdmin) {
        const [userData, overviewData] = await Promise.all([api.users(token), api.adminOverview(token)]);
        setUsers(userData.users);
        setOverview(overviewData.overview);
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function submitAuth(event) {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const data =
        authMode === 'register'
          ? await api.register(authForm)
          : await api.login({ identifier: authForm.username, password: authForm.password });

      localStorage.setItem('expense-token', data.token);
      setToken(data.token);
      setCurrentUser(data.user);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function addExpense(event) {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      await api.createExpense(token, {
        ...expenseForm,
        amount: Number(expenseForm.amount)
      });
      setExpenseForm(defaultExpense);
      await loadWorkspaceData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function removeExpense(id) {
    setLoading(true);
    setMessage('');

    try {
      await api.deleteExpense(token, id);
      await loadWorkspaceData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function changeRole(id, role) {
    setLoading(true);
    setMessage('');

    try {
      await api.updateRole(token, id, role);
      await loadWorkspaceData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('expense-token');
    setToken('');
    setCurrentUser(null);
    setExpenses([]);
    setSummary(null);
    setUsers([]);
    setActiveTab('dashboard');
  }

  function exportCsv() {
    const headings = ['Date', 'Type', 'Category', 'Merchant', 'Amount', 'Currency', 'User'];
    const rows = expenses.map((expense) => [
      formatDate(expense.date),
      expense.type,
      expense.category,
      expense.merchant,
      expense.amount,
      expense.currency,
      typeof expense.user === 'object' ? expense.user.name : currentUser.name
    ]);
    const csv = [headings, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'expense-export.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  const totalCards = useMemo(() => {
    const totals = summary?.totals || { income: 0, expenses: 0, balance: 0, savingsRate: 0 };
    return [
      { label: 'Balance', value: money.format(totals.balance), icon: Wallet, tone: 'green' },
      { label: 'Income', value: money.format(totals.income), icon: TrendingUp, tone: 'blue' },
      { label: 'Expenses', value: money.format(totals.expenses), icon: TrendingDown, tone: 'rose' },
      { label: 'Savings Rate', value: `${totals.savingsRate}%`, icon: BadgeIndianRupee, tone: 'gold' }
    ];
  }, [summary]);

  if (!token || !currentUser) {
    return (
      <main className="auth-page">
        <section className="auth-visual" aria-label="Expense tracker preview">
          <div className="brand-mark">
            <Wallet size={28} />
            <span>Ledgerly</span>
          </div>
          <div className="preview-board">
            <span>Monthly Balance</span>
            <strong>{money.format(67401)}</strong>
            <div className="preview-bars" aria-hidden="true">
              <i style={{ height: '48%' }} />
              <i style={{ height: '76%' }} />
              <i style={{ height: '42%' }} />
              <i style={{ height: '88%' }} />
              <i style={{ height: '58%' }} />
            </div>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-heading">
            <p>Expense Tracker</p>
            <h1>{authMode === 'login' ? 'Sign in to your workspace' : 'Register employee account'}</h1>
          </div>

          <div className="segmented" role="tablist" aria-label="Authentication mode">
            <button className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')} type="button">
              <LockKeyhole size={16} />
              Login
            </button>
            <button className={authMode === 'register' ? 'active' : ''} onClick={() => setAuthMode('register')} type="button">
              <UserPlus size={16} />
              Register
            </button>
          </div>

          <form className="stack-form" onSubmit={submitAuth}>
            {authMode === 'register' && (
              <label>
                Name
                <input value={authForm.name} onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} />
              </label>
            )}
            <label>
              Username
              <input value={authForm.username} onChange={(event) => setAuthForm({ ...authForm, username: event.target.value })} />
            </label>
            {authMode === 'register' && (
              <label>
                Email
                <input
                  type="email"
                  value={authForm.email}
                  onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                />
              </label>
            )}
            <label>
              Password
              <input
                type="password"
                value={authForm.password}
                onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
              />
            </label>
            <button className="primary-action" disabled={loading} type="submit">
              <Mail size={18} />
              {authMode === 'login' ? 'Sign In' : 'Create Employee'}
            </button>
          </form>

          {message && <p className="status-message">{message}</p>}
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-mark compact">
          <Wallet size={24} />
          <span>Ledgerly</span>
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => setActiveTab('dashboard')} type="button">
            <LayoutDashboard size={18} />
            Dashboard
          </button>
          <button className={activeTab === 'activity' ? 'active' : ''} onClick={() => setActiveTab('activity')} type="button">
            <Download size={18} />
            Activity
          </button>
          {isDeepakAdmin && (
            <button className={activeTab === 'admin' ? 'active' : ''} onClick={() => setActiveTab('admin')} type="button">
              <ShieldCheck size={18} />
              Admin
            </button>
          )}
        </nav>
        <div className="profile-block">
          <strong>{currentUser.name}</strong>
          <span>@{currentUser.username} - {currentUser.role}</span>
          <button onClick={logout} type="button">
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <p>{new Date().toLocaleDateString('en-IN', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            <h1>{activeTab === 'admin' ? 'Admin control' : 'Expense workspace'}</h1>
          </div>
          <button className="icon-button" onClick={exportCsv} type="button" title="Export CSV" aria-label="Export CSV">
            <Download size={18} />
          </button>
        </header>

        {message && <p className="status-message inline">{message}</p>}

        {activeTab === 'dashboard' && (
          <>
            <section className="metric-grid" aria-label="Financial summary">
              {totalCards.map((card) => (
                <article className={`metric-card ${card.tone}`} key={card.label}>
                  <card.icon size={22} />
                  <span>{card.label}</span>
                  <strong>{card.value}</strong>
                </article>
              ))}
            </section>

            <section className="content-grid">
              <div className="panel chart-panel">
                <div className="panel-heading">
                  <h2>Cash flow</h2>
                  <span>Income vs expense</span>
                </div>
                <ResponsiveContainer width="100%" height={285}>
                  <AreaChart data={summary?.monthly || []} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dfe6d9" />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <YAxis tickFormatter={(value) => `${Math.round(value / 1000)}k`} tickLine={false} axisLine={false} />
                    <Tooltip formatter={(value) => money.format(value)} />
                    <Area dataKey="income" stroke="#226d4f" fill="#226d4f22" strokeWidth={3} />
                    <Area dataKey="expenses" stroke="#d36d35" fill="#d36d3518" strokeWidth={3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <form className="panel expense-form" onSubmit={addExpense}>
                <div className="panel-heading">
                  <h2>Add transaction</h2>
                  <span>{expenseForm.type}</span>
                </div>
                <div className="segmented compact-control">
                  <button
                    className={expenseForm.type === 'expense' ? 'active' : ''}
                    onClick={() => setExpenseForm({ ...expenseForm, type: 'expense' })}
                    type="button"
                  >
                    Expense
                  </button>
                  <button
                    className={expenseForm.type === 'income' ? 'active' : ''}
                    onClick={() => setExpenseForm({ ...expenseForm, type: 'income', category: 'Salary' })}
                    type="button"
                  >
                    Income
                  </button>
                </div>
                <label>
                  Merchant
                  <input
                    value={expenseForm.merchant}
                    onChange={(event) => setExpenseForm({ ...expenseForm, merchant: event.target.value })}
                    placeholder="Fresh Basket"
                  />
                </label>
                <div className="form-row">
                  <label>
                    Amount
                    <input
                      min="1"
                      type="number"
                      value={expenseForm.amount}
                      onChange={(event) => setExpenseForm({ ...expenseForm, amount: event.target.value })}
                      placeholder="2500"
                    />
                  </label>
                  <label>
                    Date
                    <input
                      type="date"
                      value={expenseForm.date}
                      onChange={(event) => setExpenseForm({ ...expenseForm, date: event.target.value })}
                    />
                  </label>
                </div>
                <label>
                  Category
                  <select value={expenseForm.category} onChange={(event) => setExpenseForm({ ...expenseForm, category: event.target.value })}>
                    {categories.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
                <button className="primary-action" disabled={loading} type="submit">
                  <Plus size={18} />
                  Add Transaction
                </button>
              </form>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h2>Category performance</h2>
                <span>Net movement</span>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={summary?.byCategory || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dfe6d9" />
                  <XAxis dataKey="category" tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(value) => `${Math.round(value / 1000)}k`} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value) => money.format(value)} />
                  <Bar dataKey="total" fill="#347a9c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>
          </>
        )}

        {activeTab === 'activity' && (
          <section className="panel wide-panel">
            <div className="panel-heading responsive-heading">
              <div>
                <h2>Transactions</h2>
                <span>{expenses.length} records</span>
              </div>
              <div className="filter-row">
                <select value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
                <select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
                  <option value="">All types</option>
                  <option value="expense">Expenses</option>
                  <option value="income">Income</option>
                </select>
              </div>
            </div>
            <ExpenseTable expenses={expenses} currentUser={currentUser} onDelete={removeExpense} />
          </section>
        )}

        {activeTab === 'admin' && isDeepakAdmin && (
          <AdminPanel users={users} overview={overview} onRoleChange={changeRole} />
        )}
      </main>
    </div>
  );
}

function ExpenseTable({ expenses, currentUser, onDelete }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Merchant</th>
            <th>Category</th>
            <th>User</th>
            <th>Amount</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => (
            <tr key={expense.id}>
              <td>{formatDate(expense.date)}</td>
              <td>
                <strong>{expense.merchant}</strong>
                <span>{expense.type}</span>
              </td>
              <td>{expense.category}</td>
              <td>{typeof expense.user === 'object' ? expense.user.name : currentUser.name}</td>
              <td className={expense.type === 'income' ? 'positive' : 'negative'}>
                {expense.type === 'income' ? '+' : '-'}
                {money.format(expense.amount)}
              </td>
              <td>
                <button className="icon-button danger" onClick={() => onDelete(expense.id)} type="button" title="Delete transaction">
                  <Trash2 size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {expenses.length === 0 && <p className="empty-state">No transactions match the selected filters.</p>}
    </div>
  );
}

function AdminPanel({ users, overview, onRoleChange }) {
  return (
    <>
      <section className="metric-grid admin-metrics">
        <article className="metric-card green">
          <Users size={22} />
          <span>Total Users</span>
          <strong>{overview?.users || users.length}</strong>
        </article>
        <article className="metric-card gold">
          <ShieldCheck size={22} />
          <span>Admins</span>
          <strong>{overview?.admins || users.filter((user) => user.role === 'admin').length}</strong>
        </article>
        <article className="metric-card blue">
          <BadgeIndianRupee size={22} />
          <span>Tracked Volume</span>
          <strong>{money.format(overview?.trackedVolume || 0)}</strong>
        </article>
      </section>
      <section className="panel wide-panel">
        <div className="panel-heading">
          <h2>Role management</h2>
          <span>{users.length} accounts</span>
        </div>
        <div className="user-grid">
          {users.map((user) => (
            <article className="user-row" key={user.id}>
              <div>
                <strong>{user.name}</strong>
                <span>@{user.username}</span>
              </div>
              <select value={user.role} onChange={(event) => onRoleChange(user.id, event.target.value)}>
                <option value="user">user</option>
                <option value="admin">admin</option>
              </select>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short'
  });
}
