import { createContext, useCallback, useContext, useEffect, useRef, useState, } from "react";
import { getTransactions } from "../api/transactionApi";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import handleApiError from "../util/handleApiError";

const TransactionContext = createContext(null);

// how long loaded data counts as fresh when a page asks for it again
const STALE_AFTER_MS = 30000;

export function TransactionProvider({ children }) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [transactions, setTransactions] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const toastRef = useRef(showToast);
  toastRef.current = showToast;
  const latestRequest = useRef(0);
  const inFlight = useRef(0);
  const lastLoadedAt = useRef(0);
  const hasLoaded = useRef(false);

  // only the very first load shows skeletons, later refreshes are silent
  const loading = Boolean(token) && !loaded;

  const loadTransactions = useCallback(async () => {
    if (!token) return;
    const requestId = ++latestRequest.current;
    inFlight.current += 1;
    try {
      const data = await getTransactions();
      // ignore answers that arrive after a newer request, or after logout
      if (requestId !== latestRequest.current) return;
      setTransactions(data.transactions || []);
      lastLoadedAt.current = Date.now();
    } catch (error) {
      if (requestId === latestRequest.current) {
        toastRef.current(handleApiError(error), "error");
      }
    } finally {
      inFlight.current -= 1;
      if (requestId === latestRequest.current) {
        hasLoaded.current = true;
        setLoaded(true);
      }
    }
  }, [token]);
  useEffect(() => {
    latestRequest.current += 1;
    hasLoaded.current = false;
    lastLoadedAt.current = 0;
    setTransactions([]);
    setLoaded(false);
    if (token) {
      loadTransactions();
    }
  }, [token, loadTransactions]);
  const refreshIfStale = useCallback(() => {
    if (!token || !hasLoaded.current || inFlight.current > 0) return;
    if (Date.now() - lastLoadedAt.current < STALE_AFTER_MS) return;
    loadTransactions();
  }, [token, loadTransactions]);
  return (
    <TransactionContext.Provider
      value={{
        transactions,
        loading,
        loadTransactions,
        setTransactions,
        refreshIfStale,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
}
export function useTransactions() {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error("useTransactions must be used inside TransactionProvider");
  }
  const { refreshIfStale } = context;
  useEffect(() => {
    refreshIfStale();
  }, [refreshIfStale]);
  return context;
}
