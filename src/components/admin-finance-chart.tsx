"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

type OrderPoint = { total: number; created_at: string; payment_status: string; status: string };
type ExpenseMap = Record<string, number>;
const STORAGE_KEY = "forevere-admin-monthly-expenses-v1";
const money = (value: number) => `₹${Math.round(value).toLocaleString("en-IN")}`;
const expenseListeners = new Set<() => void>();

function subscribeToExpenses(listener: () => void) {
  expenseListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    expenseListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getExpenseSnapshot() {
  try { return window.localStorage.getItem(STORAGE_KEY) ?? "{}"; }
  catch { return null; }
}

function getServerExpenseSnapshot() {
  return "{}";
}

function notifyExpenseListeners() {
  expenseListeners.forEach((listener) => listener());
}

export function AdminFinanceChart({ orders }: { orders: OrderPoint[] }) {
  const thisYear = new Date().getFullYear();
  const [view, setView] = useState<"monthly" | "yearly">("monthly");
  const [year, setYear] = useState(thisYear);
  const expenseSnapshot = useSyncExternalStore(subscribeToExpenses, getExpenseSnapshot, getServerExpenseSnapshot);
  const { expenses, readError } = useMemo(() => {
    if (expenseSnapshot === null) return { expenses: {}, readError: true };
    try {
      const saved = JSON.parse(expenseSnapshot) as ExpenseMap;
      return { expenses: saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {}, readError: false };
    } catch {
      return { expenses: {}, readError: true };
    }
  }, [expenseSnapshot]);
  const [month, setMonth] = useState(`${thisYear}-${String(new Date().getMonth() + 1).padStart(2, "0")}`);
  const [amount, setAmount] = useState("");
  const [notice, setNotice] = useState("");

  const data = useMemo(() => {
    const entries = view === "monthly"
      ? Array.from({ length: 12 }, (_, i) => ({ key: `${year}-${String(i + 1).padStart(2, "0")}`, label: new Date(year, i, 1).toLocaleString("en-IN", { month: "short" }) }))
      : Array.from({ length: 5 }, (_, i) => { const y = year - 4 + i; return { key: String(y), label: String(y) }; });
    return entries.map(({ key, label }) => {
      const revenue = orders.reduce((sum, order) => {
        if (!(order.payment_status === "paid" || order.payment_status === "cod") || order.status === "cancelled") return sum;
        const date = new Date(order.created_at);
        const bucket = view === "monthly" ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` : String(date.getFullYear());
        return bucket === key ? sum + Number(order.total) : sum;
      }, 0);
      const cost = view === "monthly" ? Number(expenses[key] ?? 0) : Object.entries(expenses).reduce((sum, [monthKey, value]) => monthKey.startsWith(`${key}-`) ? sum + Number(value) : sum, 0);
      return { key, label, revenue, expense: cost, profit: revenue - cost };
    });
  }, [expenses, orders, view, year]);

  const min = Math.min(0, ...data.map((item) => item.profit));
  const max = Math.max(1, ...data.flatMap((item) => [item.revenue, item.expense, item.profit]));
  const range = max - min;
  const zeroY = 172 - ((0 - min) / range) * 142;
  const barW = view === "monthly" ? 10 : 22;
  const groupW = 720 / data.length;
  function saveExpense(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 0 || !/^\d{4}-\d{2}$/.test(month)) return setNotice("Enter a valid month and non-negative expense.");
    const next = { ...expenses, [month]: value };
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); notifyExpenseListeners(); setNotice("Expense saved in this browser."); setAmount(""); }
    catch { setNotice("Expense could not be saved in this browser."); }
  }

  return <section className="admin-finance-panel" aria-labelledby="finance-chart-title">
    <div className="admin-finance-heading"><div><p className="admin-page-intro">STORE PERFORMANCE</p><h2 id="finance-chart-title" className="category-admin-heading">Revenue, expenses &amp; profit</h2><p className="admin-page-intro">Revenue comes from non-cancelled paid and cash-on-delivery orders. Profit here is revenue minus the expenses you enter.</p></div>
      <div className="finance-chart-controls"><label>View<select value={view} onChange={(event) => setView(event.target.value as "monthly" | "yearly")}><option value="monthly">Month by month</option><option value="yearly">Year by year</option></select></label><label>{view === "monthly" ? "Year" : "End year"}<select value={year} onChange={(event) => setYear(Number(event.target.value))}>{Array.from({ length: 10 }, (_, i) => thisYear - 5 + i).map((y) => <option key={y} value={y}>{y}</option>)}</select></label></div>
    </div>
    <div className="finance-chart-wrap"><svg className="finance-chart" viewBox="0 0 760 220" role="img" aria-label={`${view === "monthly" ? "Monthly" : "Yearly"} revenue, expenses, and profit chart`}>
      {[0, 1, 2, 3].map((line) => { const y = 30 + line * 47; const value = max - (max - min) * line / 3; return <g key={line}><line x1="36" x2="752" y1={y} y2={y} stroke="#e4ded4" strokeWidth="1"/><text x="2" y={y + 3} fill="#81796e" fontSize="9">{money(value)}</text></g>; })}
      {data.map((item, index) => { const center = 42 + index * groupW + groupW / 2; const values = [item.revenue, item.expense, item.profit]; const colors = ["#9d7b4c", "#c9beb0", item.profit >= 0 ? "#44594a" : "#a2584d"]; return <g key={item.key}>{values.map((value, series) => { const height = Math.max(1, Math.abs(value) / range * 142); const y = value >= 0 ? zeroY - height : zeroY; const x = center - barW * 1.65 + series * barW * 1.1; return <rect key={series} x={x} y={y} width={barW} height={height} rx="2" fill={colors[series]}><title>{`${item.label} · ${["Revenue", "Expenses", "Profit"][series]}: ${money(value)}`}</title></rect>; })}<text x={center} y="205" textAnchor="middle" fill="#625d54" fontSize="9">{item.label}</text></g>; })}
      <line x1="36" x2="752" y1={zeroY} y2={zeroY} stroke="#a69b8a" strokeWidth="1" />
    </svg></div>
    <div className="finance-legend"><span><i className="revenue-key" />Revenue</span><span><i className="expense-key" />Expenses</span><span><i className="profit-key" />Profit</span></div>
    <form className="finance-expense-form" onSubmit={saveExpense}><h3>Record monthly expenses</h3><p className="admin-page-intro">Saved on this browser for this local preview.</p><div className="finance-expense-fields"><label>Month<input type="month" required value={month} onChange={(event) => setMonth(event.target.value)} /></label><label>Expenses (₹)<input type="number" required min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={expenses[month] ? String(expenses[month]) : "0.00"} /></label><button className="button button-dark">Save expenses</button></div>{(readError || notice) && <p className="auth-message" role="status">{readError ? "Saved expenses could not be read in this browser." : notice}</p>}</form>
  </section>;
}
