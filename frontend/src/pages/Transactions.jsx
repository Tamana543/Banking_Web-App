import { useEffect, useState,useMemo } from "react";
import { Download, FileText,SlidersHorizontal } from "lucide-react";
import { useToast } from "../context/ToastContext";
import { downloadCsv, formatCsvDate } from "../util/exportCsv";
import { generateTransactionId } from "../util/transactionId";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import DashboardLayout from "../components/dashboard/DashboardLayout";
import TransactionList from "../components/dashboard/TransactionList";
import { useTransactions } from "../context/TransactionContext";
import ActionModal from "../components/common/ActionModel";
import { getCurrentUser } from "../api/authApi";
import handleApiError from "../util/handleApiError";
import { generateStatementPdf } from "../util/statementPdf";
import "../styles/dashboard/dashboard.css";

const emptyFilters = {
  from: "",
  to: "",
  minAmount: "",
  maxAmount: "",
  status: "all",
  tag: "all",
};

const toNumber = (value) => {
  if (value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};
function Transactions() {
  // states

  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const { transactions, loading, setTransactions } = useTransactions();
  const { showToast } = useToast();
  const [showStatement, setShowStatement] = useState(false);
  const [statementFrom, setStatementFrom] = useState("");
  const [statementTo, setStatementTo] = useState("");
  const [generating, setGenerating] = useState(false);
  const [printMode, setPrintMode] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [advanced, setAdvanced] = useState(emptyFilters);

  const availableTags = useMemo(() => {
    const tags = new Set();
    transactions.forEach((t) => (t.tags || []).forEach((tag) => tags.add(tag)));
    return [...tags].sort();
  }, [transactions]);

  // if the selected tag disappears (its last use was removed), go back to "all"
  useEffect(() => {
    if (advanced.tag !== "all" && !availableTags.includes(advanced.tag)) {
      setAdvanced((current) => ({ ...current, tag: "all" }));
    }
  }, [availableTags, advanced.tag]);

  const activeFilterCount = Object.keys(emptyFilters).filter(
    (key) => advanced[key] !== emptyFilters[key],
  ).length;

  const fromDate = advanced.from ? new Date(`${advanced.from}T00:00:00`) : null;
  const toDate = advanced.to ? new Date(`${advanced.to}T23:59:59.999`) : null;
  const minAmount = toNumber(advanced.minAmount);
  const maxAmount = toNumber(advanced.maxAmount);

  let rangeProblem = "";
  if (minAmount !== null && maxAmount !== null && minAmount > maxAmount) {
    rangeProblem = "The minimum amount is higher than the maximum.";
  } else if (fromDate && toDate && fromDate > toDate) {
    rangeProblem = "The start date is after the end date.";
  }
   const filteredTransactions = transactions.filter((transaction) => {
    const search = searchTerm.toLowerCase();
    const matchesSearch =
      transaction.type.toLowerCase().includes(search) ||
      transaction.description?.toLowerCase().includes(search) ||
      transaction.tags?.some((tag) => tag.includes(search)) ||
      transaction.status.toLowerCase().includes(search);
    const matchesFilter = filter === "all" ? true : transaction.type === filter;
    const created = new Date(transaction.createdAt);
    const matchesDate =
      (!fromDate || created >= fromDate) && (!toDate || created <= toDate);
    const amount = Number(transaction.amount);
    const matchesAmount =
      (minAmount === null || amount >= minAmount) &&
      (maxAmount === null || amount <= maxAmount);
    const matchesStatus =
      advanced.status === "all" || transaction.status === advanced.status;
    const matchesTag =
      advanced.tag === "all" || (transaction.tags || []).includes(advanced.tag);
    return ( matchesSearch && matchesFilter && matchesDate && matchesAmount && matchesStatus && matchesTag );
  });
  const sortedTransactions = [...filteredTransactions].sort(
    // never forgot that sort change the main array so get a copy
    (a, b) => {
      switch (sortBy) {
        case "oldest":
          return new Date(a.createdAt) - new Date(b.createdAt);
        case "highest":
          return b.amount - a.amount;
        case "lowest":
          return a.amount - b.amount;
        case "newest":
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    },
  );
  const handleExport = () => {
    const headers = [
      "Date",
      "Reference",
      "Type",
      "Description",
      "Amount",
      "Status",
      "Tags",
    ];
    const rows = sortedTransactions.map((t) => [
      formatCsvDate(t.createdAt),
      generateTransactionId(t._id),
      t.type,
      t.description || "",
      Number(t.amount).toFixed(2),
      t.type === "loan" && t.repaidAt ? "repaid" : t.status,
      (t.tags || []).join("; "),
    ]);
    const today = formatCsvDate(new Date()).slice(0, 10);
    downloadCsv(`bankist-transactions-${today}.csv`, headers, rows);
    showToast(`Exported ${rows.length} transactions.`, "success");
  };
  const openStatement = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);
    setStatementFrom(formatCsvDate(start).slice(0, 10));
    setStatementTo(formatCsvDate(end).slice(0, 10));
    setPrintMode(false);
    setShowStatement(true);
  };
  const handleStatement = async () => {
    if (!statementFrom || !statementTo) {
      showToast("Choose both dates.", "error");
      return;
    }
    if (statementFrom > statementTo) {
      showToast("The start date must be before the end date.", "error");
      return;
    }
    const printWindow = printMode ? window.open("", "_blank") : null;
    try {
      setGenerating(true);
      const data = await getCurrentUser();
      const count = await generateStatementPdf({
        user: data.user,
        transactions,
        from: statementFrom,
        to: statementTo,
        mode: printMode ? "print" : "download",
        printWindow,
      });
      showToast(
        printMode
          ? "Statement opened for printing."
          : `Statement ready (${count} transactions).`,
        "success",
      );
      setShowStatement(false);
    } catch (error) {
      if (printWindow) printWindow.close();
      showToast(handleApiError(error), "error");
    } finally {
      setGenerating(false);
    }
  };
  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="transaction-toolbar">
        <div className="transaction-sort">
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="" disabled>
              Sort
            </option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="highest">Highest Amount</option>
            <option value="lowest">Lowest Amount</option>
          </select>
        </div>
        <div className="transaction-search">
          <input
            type="text"
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="transaction-filter">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="deposit">Deposits</option>
            <option value="withdrawal">Withdrawals</option>
            <option value="transfer">Transfers</option>
            <option value="loan">Loans</option>
          </select>
        </div>
        <div className="export-actions">
          <button type="button" className="export-btn" onClick={() => setShowFilters((open) => !open)} aria-expanded={showFilters} aria-controls="advanced-filters"
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && (
              <span className="filter-count">{activeFilterCount}</span>
            )}
          </button>
          <button type="button" className="export-btn" onClick={handleExport} disabled={sortedTransactions.length === 0} >
            <Download size={18} aria-hidden="true" />
            Export CSV
          </button>
          <button type="button" className="export-btn" onClick={openStatement} disabled={loading} >
            <FileText size={18} aria-hidden="true" />
            PDF Statement
          </button>
        </div>
      </div>
            {showFilters && (
        <div
          id="advanced-filters"
          className="advanced-filters"
          role="group"
          aria-label="Advanced filters"
        >
          <div className="filter-field">
            <label htmlFor="filter-from">From date</label>
            <input
              id="filter-from"
              type="date"
              max={advanced.to || undefined}
              value={advanced.from}
              onChange={(e) => setAdvanced({ ...advanced, from: e.target.value })}
            />
          </div>
          <div className="filter-field">
            <label htmlFor="filter-to">To date</label>
            <input
              id="filter-to"
              type="date"
              min={advanced.from || undefined}
              value={advanced.to}
              onChange={(e) => setAdvanced({ ...advanced, to: e.target.value })}
            />
          </div>
          <div className="filter-field">
            <label htmlFor="filter-min">Minimum amount</label>
            <input
              id="filter-min"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              placeholder="0"
              value={advanced.minAmount}
              onChange={(e) =>
                setAdvanced({ ...advanced, minAmount: e.target.value })
              }
            />
          </div>
          <div className="filter-field">
            <label htmlFor="filter-max">Maximum amount</label>
            <input
              id="filter-max"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              placeholder="Any"
              value={advanced.maxAmount}
              onChange={(e) =>
                setAdvanced({ ...advanced, maxAmount: e.target.value })
              }
            />
          </div>
          <div className="filter-field">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              value={advanced.status}
              onChange={(e) => setAdvanced({ ...advanced, status: e.target.value })}
            >
              <option value="all">All statuses</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="filter-tag">Tag</label>
            <select
              id="filter-tag"
              value={advanced.tag}
              disabled={availableTags.length === 0}
              onChange={(e) => setAdvanced({ ...advanced, tag: e.target.value })}
            >
              <option value="all">
                {availableTags.length === 0 ? "No tags yet" : "All tags"}
              </option>
              {availableTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="filters-clear"
            onClick={() => setAdvanced(emptyFilters)}
            disabled={activeFilterCount === 0}
          >
            Clear filters
          </button>
          {rangeProblem && (
            <p className="filter-hint" role="alert">
              {rangeProblem}
            </p>
          )}
        </div>
      )}
      {(searchTerm || filter !== "all" || activeFilterCount > 0) && (
        <p className="filter-summary" aria-live="polite">
          Showing {sortedTransactions.length} of {transactions.length} transactions
        </p>
      )}
      <TransactionList title="Transaction History" transactions={sortedTransactions} loading={loading} onTransactionUpdated={(updated) => setTransactions((list) => list.map((t) => (t._id === updated._id ? updated : t)), ) } />
      <ActionModal
        isOpen={showStatement}
        title="Account Statement"
        submitText={printMode ? "Print" : "Download PDF"}
        loading={generating}
        onClose={() => {
          if (!generating) setShowStatement(false);
        }}
        onSubmit={handleStatement}
      >
        <label htmlFor="statement-from">
          <strong>From</strong>
        </label>
        <input
          id="statement-from"
          type="date"
          max={statementTo || undefined}
          value={statementFrom}
          onChange={(e) => setStatementFrom(e.target.value)}
          style={{ colorScheme: "dark" }}
        />
        <br />
        <br />
        <label htmlFor="statement-to">
          <strong>To</strong>
        </label>
        <input
          id="statement-to"
          type="date"
          min={statementFrom || undefined}
          max={formatCsvDate(new Date()).slice(0, 10)}
          value={statementTo}
          onChange={(e) => setStatementTo(e.target.value)}
          style={{ colorScheme: "dark" }}
        />
        <br />
        <br />
        <label htmlFor="statement-print">
          <input
            id="statement-print"
            type="checkbox"
            checked={printMode}
            onChange={(e) => setPrintMode(e.target.checked)}
            style={{
              width: "18px",
              height: "18px",
              padding: 0,
              margin: "0 10px 0 0",
              verticalAlign: "middle",
              accentColor: "#d4af37",
            }}
          />
          Open for printing instead of downloading
        </label>
      </ActionModal>
    </DashboardLayout>
  );
}
export default Transactions;
