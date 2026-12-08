import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import "./App.css";
import AuthGate from "./AuthGate";
import BudgetPanel, { currentMonthKey } from "./BudgetPanel";
import InsightsPanel from "./InsightsPanel";
import CsvImportPanel from "./CsvImportPanel";

const PAGES = {
  Dashboard: "Understand where your money is going.",
  Transactions: "Search, filter and manage your transactions.",
  Budgets: "Set spending limits and track your progress.",
  Insights: "Understand your spending patterns.",
  "Import CSV": "Import transactions from a CSV file.",
};

function Dashboard({ account, apiFetch, onLogout, logoutBusy, authError }) {
  const [transactions, setTransactions] = useState([]);
  const [transactionLoading, setTransactionLoading] = useState(true);
  const [transactionError, setTransactionError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [budgets, setBudgets] = useState([]);
  const [budgetLoading, setBudgetLoading] = useState(true);
  const [budgetError, setBudgetError] = useState("");

  const loadBudgets = async () => {
    setBudgetLoading(true);
    setBudgetError("");
    try {
      const response = await apiFetch("/api/budgets");
      if (!response.ok) throw new Error(`Budget request failed (${response.status})`);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Unexpected budget response");
      setBudgets(data);
    } catch (error) {
      setBudgetError(error.message);
    } finally {
      setBudgetLoading(false);
    }
  };

  const saveBudget = async (budget) => {
    const response = await apiFetch("/api/budgets", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(budget),
    });
    if (!response.ok) throw new Error(`Could not save budget (${response.status})`);
    const saved = await response.json();
    setBudgets(previous => [...previous.filter(b => b.month !== saved.month || b.category !== saved.category), saved]);
  };

  const deleteBudget = async (id) => {
    const response = await apiFetch(`/api/budgets/${id}`, { method: "DELETE" });
    if (!response.ok) throw new Error(`Could not delete budget (${response.status})`);
    setBudgets(previous => previous.filter(b => b.id !== id));
  };
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [transactionDate, setTransactionDate] = useState("");

  const [editingId, setEditingId] = useState(null);

  const loadTransactions = async () => {
    setTransactionLoading(true);
    setTransactionError("");
    try {
      const response = await apiFetch("/api/transactions");
      if (!response.ok) throw new Error(`Transaction request failed (${response.status})`);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Unexpected transaction response");
      setTransactions(data);
    } catch (error) {
      console.error("Error loading transactions:", error);
      setTransactionError("Unable to load transactions. Check that the backend is running.");
    } finally {
      setTransactionLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
    loadBudgets();
  }, []);

  const resetForm = () => {
    setMerchant("");
    setAmount("");
    setCategory("");
    setTransactionDate("");
    setEditingId(null);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    resetForm();
    setShowForm(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const transactionData = {
      merchant: merchant,
      amount: Number(amount),
      category: category,
      transactionDate: transactionDate,
    };

    try {
      const url =
        editingId === null
          ? "/api/transactions"
          : `/api/transactions/${editingId}`;

      const method = editingId === null ? "POST" : "PUT";

      const response = await apiFetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(transactionData),
      });

      if (!response.ok) {
        throw new Error("Failed to save transaction");
      }

      resetForm();
      setShowForm(false);

      loadTransactions();
    } catch (error) {
      console.error("Error saving transaction:", error);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await apiFetch(
        `/api/transactions/${id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete transaction");
      }

      loadTransactions();
    } catch (error) {
      console.error("Error deleting transaction:", error);
    }
  };

  const handleEdit = (transaction) => {
    setEditingId(transaction.id);

    setMerchant(transaction.merchant);
    setAmount(transaction.amount);
    setCategory(transaction.category);
    setTransactionDate(transaction.transactionDate || "");

    setShowForm(true);
  };

  const currentMonthTransactions = useMemo(() => {
    const now = new Date();

    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    return transactions.filter((transaction) => {
      if (!transaction.transactionDate) {
        return false;
      }

      const date = new Date(
        `${transaction.transactionDate}T00:00:00`
      );

      return (
        date.getFullYear() === currentYear &&
        date.getMonth() === currentMonth
      );
    });
  }, [transactions]);

  const totalSpent = useMemo(() => {
    return currentMonthTransactions.reduce(
      (total, transaction) => {
        return total + Number(transaction.amount);
      },
      0
    );
  }, [currentMonthTransactions]);

  const categoryTotals = useMemo(() => {
    const totals = {};

    currentMonthTransactions.forEach((transaction) => {
      const currentCategory = transaction.category;

      if (!totals[currentCategory]) {
        totals[currentCategory] = 0;
      }

      totals[currentCategory] += Number(transaction.amount);
    });

    return totals;
  }, [currentMonthTransactions]);

  const topCategory = useMemo(() => {
    const categories = Object.entries(categoryTotals);

    if (categories.length === 0) {
      return ["None", 0];
    }

    return categories.reduce((highest, current) => {
      return current[1] > highest[1] ? current : highest;
    });
  }, [categoryTotals]);

  const spendingTrend = useMemo(() => {
    const dailyTotals = {};

    currentMonthTransactions.forEach((transaction) => {
      const date = transaction.transactionDate;

      if (!dailyTotals[date]) {
        dailyTotals[date] = 0;
      }

      dailyTotals[date] += Number(transaction.amount);
    });

    return Object.entries(dailyTotals)
      .sort(([dateA], [dateB]) =>
        dateA.localeCompare(dateB)
      )
      .map(([date, dailyAmount]) => {
        const readableDate = new Date(
          `${date}T00:00:00`
        ).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });

        return {
          date: readableDate,
          amount: Number(dailyAmount.toFixed(2)),
        };
      });
  }, [currentMonthTransactions]);

  const sortedTransactions = useMemo(() => {
    return [...transactions].sort((a, b) =>
      (b.transactionDate || "").localeCompare(a.transactionDate || "") ||
      Number(b.id) - Number(a.id)
    );
  }, [transactions]);

  const availableCategories = useMemo(() => {
    return [...new Set(transactions.map((t) => t.category).filter(Boolean))].sort();
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sortedTransactions.filter((t) =>
      (!term || String(t.merchant || "").toLowerCase().includes(term)) &&
      (!categoryFilter || t.category === categoryFilter)
    );
  }, [sortedTransactions, search, categoryFilter]);

  const visibleTransactions = activePage === "Dashboard"
    ? sortedTransactions.slice(0, 5)
    : filteredTransactions;

  const overall = budgets.find(b => b.month === currentMonthKey() && b.category === "Overall");
  const monthlyBudget = budgetLoading || budgetError || !overall ? null : Number(overall.amount);
  const remaining = monthlyBudget === null ? null : monthlyBudget - totalSpent;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">$</div>
          <span>SpendWise</span>
        </div>

        <nav>
          {Object.keys(PAGES).map((page) => (
            <button
              key={page}
              type="button"
              className={`nav-item${activePage === page ? " active" : ""}`}
              aria-current={activePage === page ? "page" : undefined}
              onClick={() => setActivePage(page)}
            >
              {page}
            </button>
          ))}
        </nav>
        <div className="account-controls">
          <span>{account.email}</span>
          <button className="small-button" onClick={onLogout} disabled={logoutBusy}>{logoutBusy ? "Signing out…" : "Sign out"}</button>
          {authError && <p role="alert" className="auth-error">{authError}</p>}
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">
              PERSONAL FINANCE
            </p>

            <h1>{activePage}</h1>

            <p className="subtitle">{PAGES[activePage]}</p>
          </div>

          {(activePage === "Dashboard" || activePage === "Transactions") && (
            <button className="add-button" onClick={openAddForm}>
              + Add Transaction
            </button>
          )}
        </header>

        {activePage === "Dashboard" && (
          <>
        <section className="stats-grid">
          <div className="stat-card">
            <p>Total Spent</p>

            <h2>
              ${totalSpent.toFixed(2)}
            </h2>

            <span>This month</span>
          </div>

          <div className="stat-card">
            <p>Monthly Budget</p>

            <h2>
              {monthlyBudget === null ? (budgetLoading ? "Loading…" : budgetError ? "Unavailable" : "Not set") : `$${monthlyBudget.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </h2>

            <span>This month</span>
          </div>

          <div className="stat-card">
            <p>Remaining</p>

            <h2>
              {remaining === null ? "—" : `$${remaining.toFixed(2)}`}
            </h2>

            <span>
              {remaining === null ? "Set a monthly budget" : remaining < 0 ? "Over budget" : `${((remaining / monthlyBudget) * 100).toFixed(0)}% remaining`}
            </span>
          </div>

          <div className="stat-card">
            <p>Top Category</p>

            <h2>
              {topCategory[0]}
            </h2>

            <span>
              ${topCategory[1].toFixed(2)} spent
            </span>
          </div>
        </section>

        <section className="dashboard-grid">
          <div className="panel spending-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">
                  OVERVIEW
                </p>

                <h3>
                  Spending Trend
                </h3>
              </div>

              <button className="small-button">
                This Month
              </button>
            </div>

            <div className="real-chart">
              {spendingTrend.length > 0 ? (
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <LineChart
                    data={spendingTrend}
                    margin={{
                      top: 20,
                      right: 25,
                      left: 0,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      stroke="rgba(0, 255, 123, 0.08)"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="date"
                      stroke="#536159"
                      tick={{
                        fill: "#536159",
                        fontSize: 11,
                      }}
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      stroke="#536159"
                      tick={{
                        fill: "#536159",
                        fontSize: 11,
                      }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) =>
                        `$${value}`
                      }
                    />

                    <Tooltip
                      contentStyle={{
                        background: "#030604",
                        border:
                          "1px solid rgba(0,255,123,0.3)",
                        borderRadius: "8px",
                        color: "#ffffff",
                      }}
                      labelStyle={{
                        color: "#00ff7b",
                      }}
                      formatter={(value) => [
                        `$${Number(value).toFixed(2)}`,
                        "Spent",
                      ]}
                    />

                    <Line
                      type="monotone"
                      dataKey="amount"
                      stroke="#00ff7b"
                      strokeWidth={3}
                      dot={{
                        r: 4,
                        fill: "#00ff7b",
                        stroke: "#001a0c",
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6,
                        fill: "#00ff7b",
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-chart">
                  Add dated transactions to see your
                  spending trend.
                </div>
              )}
            </div>
          </div>

          <div className="panel category-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">
                  BREAKDOWN
                </p>

                <h3>
                  By Category
                </h3>
              </div>
            </div>

            <div className="category-list">
              {Object.entries(categoryTotals).map(
                ([currentCategory, currentAmount]) => (
                  <div
                    className="category-row"
                    key={currentCategory}
                  >
                    <span>
                      {currentCategory}
                    </span>

                    <strong>
                      ${currentAmount.toFixed(2)}
                    </strong>
                  </div>
                )
              )}
            </div>
          </div>
        </section>

          </>
        )}

        {(activePage === "Dashboard" || activePage === "Transactions") && (
        <section className="panel transactions-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">
                {activePage === "Dashboard" ? "RECENT ACTIVITY" : "ALL ACTIVITY"}
              </p>

              <h3>
                Transactions
              </h3>
            </div>

            {activePage === "Dashboard" && (
              <button className="small-button" onClick={() => setActivePage("Transactions")}>
                View All
              </button>
            )}
          </div>

          {activePage === "Transactions" && (
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "12px", marginBottom: "20px" }}>
              <label style={{ display: "grid", gap: "6px" }}>
                Search merchant
                <input
                  type="search"
                  placeholder="Search transactions..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  style={{ padding: "10px", borderRadius: "8px", border: "1px solid #375047", background: "#101713", color: "#fff" }}
                />
              </label>
              <label style={{ display: "grid", gap: "6px" }}>
                Category
                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  style={{ padding: "10px", borderRadius: "8px", border: "1px solid #375047", background: "#101713", color: "#fff" }}
                >
                  <option value="">All categories</option>
                  {availableCategories.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
              <button className="small-button" onClick={() => { setSearch(""); setCategoryFilter(""); }}>Clear filters</button>
              <span>{visibleTransactions.length} transaction{visibleTransactions.length === 1 ? "" : "s"}</span>
            </div>
          )}

          <div className="transaction-table">
            <div className="table-header">
              <span>Merchant</span>
              <span>Category</span>
              <span>Date</span>
              <span>Amount</span>
              <span>Actions</span>
            </div>

            {visibleTransactions.length === 0 && (
              <p style={{ padding: "20px", textAlign: "center" }}>No transactions found.</p>
            )}
            {visibleTransactions.map((transaction) => (
              <div
                className="transaction-row"
                key={transaction.id}
              >
                <span>
                  {transaction.merchant}
                </span>

                <span>
                  {transaction.category}
                </span>

                <span>
                  {transaction.transactionDate ||
                    "No date"}
                </span>

                <strong>
                  $
                  {Number(
                    transaction.amount
                  ).toFixed(2)}
                </strong>

                <div className="transaction-actions">
                  <button
                    className="edit-button"
                    onClick={() =>
                      handleEdit(transaction)
                    }
                  >
                    Edit
                  </button>

                  <button
                    className="delete-button"
                    onClick={() =>
                      handleDelete(transaction.id)
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
        )}

        {activePage === "Budgets" && (
          <BudgetPanel budgets={budgets} transactions={transactions}
            loading={budgetLoading} error={budgetError} onRetry={loadBudgets}
            onSave={saveBudget} onDelete={deleteBudget} />
        )}

        {activePage === "Insights" && (
          <InsightsPanel transactions={transactions} loading={transactionLoading}
            error={transactionError} onRetry={loadTransactions} />
        )}

        <div hidden={activePage !== "Import CSV"}>
          <CsvImportPanel apiFetch={apiFetch} transactions={transactions} loading={transactionLoading}
            error={transactionError} onReload={loadTransactions} />
        </div>
      </main>

      {showForm && (
        <div className="modal-overlay">
          <div className="transaction-modal">
            <div className="modal-header">
              <div>
                <p className="eyebrow">
                  {editingId === null
                    ? "NEW TRANSACTION"
                    : "EDIT TRANSACTION"}
                </p>

                <h2>
                  {editingId === null
                    ? "Add Transaction"
                    : "Edit Transaction"}
                </h2>
              </div>

              <button
                className="close-button"
                onClick={closeForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Merchant

                <input
                  type="text"
                  placeholder="Chipotle"
                  value={merchant}
                  onChange={(event) =>
                    setMerchant(
                      event.target.value
                    )
                  }
                  required
                />
              </label>

              <label>
                Amount

                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="18.99"
                  value={amount}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                  required
                />
              </label>

              <label>
                Category

                <select
                  value={category}
                  onChange={(event) =>
                    setCategory(
                      event.target.value
                    )
                  }
                  required
                >
                  <option value="">
                    Select category
                  </option>

                  <option value="Food">
                    Food
                  </option>

                  <option value="Groceries">
                    Groceries
                  </option>

                  <option value="Shopping">
                    Shopping
                  </option>

                  <option value="Transportation">
                    Transportation
                  </option>

                  <option value="Entertainment">
                    Entertainment
                  </option>

                  <option value="Bills">
                    Bills
                  </option>

                  <option value="Other">
                    Other
                  </option>
                </select>
              </label>

              <label>
                Transaction Date

                <input
                  type="date"
                  value={transactionDate}
                  onChange={(event) =>
                    setTransactionDate(
                      event.target.value
                    )
                  }
                  required
                />
              </label>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-button"
                >
                  {editingId === null
                    ? "Add Transaction"
                    : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() { return <AuthGate Dashboard={Dashboard} />; }
