import React, { useEffect, useState } from "react";
import {
  Wallet, TrendingUp, TrendingDown, LayoutDashboard,
  Receipt, PiggyBank, BarChart3, Upload, Bell,
  LogOut, Plus, Trash2, RefreshCw
} from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Legend
} from "recharts";
import api from "./services/api";
import "./index.css";

const money = value =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value || 0));

export default function App() {
  const [token, setToken] = useState(
    localStorage.getItem("expense_token")
  );
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("Dashboard");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [summary, setSummary] = useState({});
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [cashflow, setCashflow] = useState([]);
  const [categoryReport, setCategoryReport] = useState([]);
  const [budgetReport, setBudgetReport] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "", email: "", password: ""
  });

  const [transactionForm, setTransactionForm] = useState({
    amount: "", description: "", type: "EXPENSE",
    currency: "INR", date: new Date().toISOString().slice(0, 10),
    categoryId: ""
  });

  const [budgetForm, setBudgetForm] = useState({
    amount: "", period: "MONTHLY", categoryId: ""
  });

  function notify(text) {
    setMessage(text);
    setTimeout(() => setMessage(""), 3000);
  }

  async function loadData() {
    if (!token) return;

    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        api.get("/reports/summary"),
        api.get("/transactions"),
        api.get("/categories"),
        api.get("/budgets"),
        api.get("/reports/cashflow"),
        api.get("/reports/categories"),
        api.get("/reports/budgets"),
        api.get("/notifications")
      ]);

      setSummary(results[0].data);
      setTransactions(results[1].data.items || []);
      setCategories(results[2].data);
      setBudgets(results[3].data);
      setCashflow(results[4].data);
      setCategoryReport(results[5].data);
      setBudgetReport(results[6].data);
      setNotifications(results[7].data.items || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load information. Check your API connection."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [token]);

  async function handleAuth(event) {
    event.preventDefault();
    setError("");

    try {
      const endpoint = authMode === "login"
        ? "/auth/login"
        : "/auth/register";

      const response = await api.post(endpoint, authForm);

      localStorage.setItem("expense_token", response.data.token);
      setToken(response.data.token);
      setUser(response.data.user);
      notify("Welcome to Smart Expense Tracker!");
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    }
  }

  function logout() {
    localStorage.removeItem("expense_token");
    setToken(null);
    setUser(null);
    setPage("Dashboard");
  }

  async function addTransaction(event) {
    event.preventDefault();
    setError("");

    try {
      await api.post("/transactions", {
        ...transactionForm,
        amount: Number(transactionForm.amount),
        date: new Date(transactionForm.date).toISOString(),
        categoryId: transactionForm.categoryId || undefined
      });

      setTransactionForm({
        amount: "",
        description: "",
        type: "EXPENSE",
        currency: "INR",
        date: new Date().toISOString().slice(0, 10),
        categoryId: ""
      });

      notify("Transaction added successfully");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add transaction");
    }
  }

  async function deleteTransaction(id) {
    try {
      await api.delete(`/transactions/${id}`);
      notify("Transaction deleted");
      await loadData();
    } catch (err) {
      setError("Could not delete transaction");
    }
  }

  async function addBudget(event) {
    event.preventDefault();

    try {
      await api.post("/budgets", {
        ...budgetForm,
        amount: Number(budgetForm.amount),
        categoryId: budgetForm.categoryId || undefined
      });

      setBudgetForm({
        amount: "",
        period: "MONTHLY",
        categoryId: ""
      });

      notify("Budget created");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create budget");
    }
  }

  async function deleteBudget(id) {
    try {
      await api.delete(`/budgets/${id}`);
      notify("Budget deleted");
      await loadData();
    } catch (err) {
      setError("Could not delete budget");
    }
  }

  async function uploadCSV(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const form = new FormData();
    form.append("file", file);

    try {
      const response = await api.post("/import/csv", form);
      notify(
        `Imported ${response.data.imported} of ${response.data.totalRows} rows`
      );
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "CSV import failed");
    }

    event.target.value = "";
  }

  async function markRead(id) {
    try {
      await api.patch(`/notifications/${id}/read`);
      await loadData();
    } catch (err) {
      setError("Could not update notification");
    }
  }

  if (!token) {
    return (
      <main className="auth-screen">
        <form className="auth-card" onSubmit={handleAuth}>
          <div className="brand-icon"><Wallet size={30} /></div>
          <h1>Smart Expense Tracker</h1>
          <p>Manage your money with smarter insights.</p>

          {authMode === "register" && (
            <input
              placeholder="Your name"
              value={authForm.name}
              onChange={e => setAuthForm({
                ...authForm, name: e.target.value
              })}
            />
          )}

          <input
            type="email"
            required
            placeholder="Email address"
            value={authForm.email}
            onChange={e => setAuthForm({
              ...authForm, email: e.target.value
            })}
          />

          <input
            type="password"
            required
            minLength="8"
            placeholder="Password (minimum 8 characters)"
            value={authForm.password}
            onChange={e => setAuthForm({
              ...authForm, password: e.target.value
            })}
          />

          {error && <div className="error">{error}</div>}

          <button className="primary full">
            {authMode === "login" ? "Sign In" : "Create Account"}
          </button>

          <button
            type="button"
            className="text-button"
            onClick={() => {
              setAuthMode(authMode === "login" ? "register" : "login");
              setError("");
            }}
          >
            {authMode === "login"
              ? "New here? Create an account"
              : "Already registered? Sign in"}
          </button>
        </form>
      </main>
    );
  }

  const menu = [
    ["Dashboard", LayoutDashboard],
    ["Transactions", Receipt],
    ["Budgets", PiggyBank],
    ["Reports", BarChart3],
    ["Import", Upload],
    ["Notifications", Bell]
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Wallet /></div>
          <div>
            <strong>SmartExpense</strong>
            <small>Personal Finance</small>
          </div>
        </div>

        <div className="menu-label">WORKSPACE</div>

        {menu.map(([name, Icon]) => (
          <button
            key={name}
            className={`nav-item ${page === name ? "active" : ""}`}
            onClick={() => setPage(name)}
          >
            <Icon size={19} />
            {name}
            {name === "Notifications" && notifications.filter(n => !n.read).length > 0 &&
              <span className="count">
                {notifications.filter(n => !n.read).length}
              </span>
            }
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="user-info">
            <div className="avatar">
              {(user?.name || user?.email || "U")[0].toUpperCase()}
            </div>
            <div>
              <strong>{user?.name || "My Account"}</strong>
              <small>{user?.email || "Signed in"}</small>
            </div>
          </div>
          <button className="nav-item" onClick={logout}>
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>{page}</h2>
            <p>Personal finance overview and management</p>
          </div>
          <button className="icon-button" onClick={loadData}>
            <RefreshCw size={18} />
          </button>
        </header>

        {error && <div className="error">{error}</div>}
        {message && <div className="success">{message}</div>}
        {loading && <p className="muted">Updating your information...</p>}

        {page === "Dashboard" && (
          <>
            <section className="welcome">
              <div>
                <span>FINANCIAL OVERVIEW</span>
                <h1>Take control of your money.</h1>
                <p>Track spending, manage budgets and understand your cash flow.</p>
              </div>
              <Wallet size={54} />
            </section>

            <section className="kpi-grid">
              <KPI title="Total Income" value={money(summary.monthIncome)} icon={<TrendingUp />} />
              <KPI title="Total Expenses" value={money(summary.monthSpend)} icon={<TrendingDown />} />
              <KPI title="Net Balance" value={money(summary.net)} icon={<Wallet />} />
              <KPI title="Transactions" value={summary.transactionCount || 0} icon={<Receipt />} />
            </section>

            <section className="panel-grid">
              <div className="panel">
                <h3>Cash Flow Overview</h3>
                <p className="muted">Daily income and expenses this month</p>
                <div className="chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={cashflow}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" hide />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="income" stroke="#16a34a" />
                      <Line type="monotone" dataKey="expense" stroke="#f97316" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="panel">
                <h3>Spending by Category</h3>
                <p className="muted">Current month's expense distribution</p>
                <div className="chart">
                  {categoryReport.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryReport}
                          dataKey="value"
                          nameKey="name"
                          outerRadius={90}
                          label
                        >
                          {categoryReport.map((item, index) => (
                            <Cell
                              key={item.name}
                              fill={[
                                "#6366f1", "#14b8a6", "#f97316",
                                "#ec4899", "#eab308", "#8b5cf6"
                              ][index % 6]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={value => money(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <div className="empty">Add expenses to see your chart.</div>}
                </div>
              </div>
            </section>

            <div className="panel">
              <h3>Recent Transactions</h3>
              <TransactionList
                items={transactions.slice(0, 5)}
                onDelete={deleteTransaction}
              />
            </div>
          </>
        )}

        {page === "Transactions" && (
          <>
            <div className="panel">
              <h3>Add New Transaction</h3>
              <form className="form-grid" onSubmit={addTransaction}>
                <input
                  required type="number" min="0.01" step="0.01"
                  placeholder="Amount"
                  value={transactionForm.amount}
                  onChange={e => setTransactionForm({
                    ...transactionForm, amount: e.target.value
                  })}
                />
                <input
                  placeholder="Description"
                  value={transactionForm.description}
                  onChange={e => setTransactionForm({
                    ...transactionForm, description: e.target.value
                  })}
                />
                <select
                  value={transactionForm.type}
                  onChange={e => setTransactionForm({
                    ...transactionForm, type: e.target.value,
                    categoryId: ""
                  })}
                >
                  <option value="EXPENSE">Expense</option>
                  <option value="INCOME">Income</option>
                </select>
                <select
                  value={transactionForm.categoryId}
                  onChange={e => setTransactionForm({
                    ...transactionForm, categoryId: e.target.value
                  })}
                >
                  <option value="">Automatic category</option>
                  {categories
                    .filter(c => c.type === transactionForm.type)
                    .map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input
                  type="date"
                  required
                  value={transactionForm.date}
                  onChange={e => setTransactionForm({
                    ...transactionForm, date: e.target.value
                  })}
                />
                <button className="primary"><Plus size={17} /> Add Transaction</button>
              </form>
            </div>

            <div className="panel">
              <h3>All Transactions</h3>
              <TransactionList items={transactions} onDelete={deleteTransaction} />
            </div>
          </>
        )}

        {page === "Budgets" && (
          <>
            <div className="panel">
              <h3>Create Spending Budget</h3>
              <form className="form-grid" onSubmit={addBudget}>
                <input
                  type="number" min="1" required
                  placeholder="Budget amount (INR)"
                  value={budgetForm.amount}
                  onChange={e => setBudgetForm({
                    ...budgetForm, amount: e.target.value
                  })}
                />
                <select
                  value={budgetForm.period}
                  onChange={e => setBudgetForm({
                    ...budgetForm, period: e.target.value
                  })}
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="WEEKLY">Weekly</option>
                </select>
                <select
                  value={budgetForm.categoryId}
                  onChange={e => setBudgetForm({
                    ...budgetForm, categoryId: e.target.value
                  })}
                >
                  <option value="">Overall budget</option>
                  {categories.filter(c => c.type === "EXPENSE").map(c =>
                    <option key={c.id} value={c.id}>{c.name}</option>
                  )}
                </select>
                <button className="primary"><Plus size={17} /> Create Budget</button>
              </form>
            </div>

            <div className="panel">
              <h3>Budget Utilization</h3>
              {budgetReport.length ? budgetReport.map(b => (
                <div className="budget-item" key={b.id}>
                  <div className="budget-heading">
                    <strong>{b.category?.name || "Overall Budget"}</strong>
                    <span>{money(b.spent)} / {money(b.limit)}</span>
                  </div>
                  <div className="progress">
                    <div
                      className={b.percentage >= 100 ? "danger-progress" : ""}
                      style={{ width: `${Math.min(b.percentage, 100)}%` }}
                    />
                  </div>
                  <small>{b.percentage}% used · {money(b.remaining)} remaining</small>
                  <button className="delete-button" onClick={() => deleteBudget(b.id)}>
                    <Trash2 size={15} /> Delete
                  </button>
                </div>
              )) : <div className="empty">No budgets created yet.</div>}
            </div>
          </>
        )}

        {page === "Reports" && (
          <>
            <section className="kpi-grid">
              <KPI title="Income" value={money(summary.monthIncome)} icon={<TrendingUp />} />
              <KPI title="Expenses" value={money(summary.monthSpend)} icon={<TrendingDown />} />
              <KPI title="Net" value={money(summary.net)} icon={<Wallet />} />
            </section>
            <div className="panel">
              <h3>Monthly Cash Flow</h3>
              <div className="chart large-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cashflow}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line dataKey="income" stroke="#16a34a" />
                    <Line dataKey="expense" stroke="#f97316" />
                    <Line dataKey="net" stroke="#6366f1" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="panel">
              <h3>Category Expense Report</h3>
              {categoryReport.map(item => (
                <div className="report-row" key={item.name}>
                  <span>{item.name}</span>
                  <strong>{money(item.value)}</strong>
                </div>
              ))}
              {!categoryReport.length && <p className="empty">No expense data available.</p>}
            </div>
          </>
        )}

        {page === "Import" && (
          <div className="panel import-panel">
            <Upload size={38} />
            <h3>Import Transactions</h3>
            <p>Upload a CSV file with date, description, amount, type and currency columns.</p>
            <label className="upload-button">
              Choose CSV File
              <input type="file" accept=".csv,text/
