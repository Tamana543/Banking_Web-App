import {createContext,useCallback,useContext,useEffect, useRef,useState, } from "react";
import { getTransactions } from "../api/transactionApi";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import handleApiError from "../util/handleApiError";

const TransactionContext = createContext(null);

// how long loaded data counts as fresh when a page asks for it again
const STALE_AFTER_MS = 30000;

export function TransactionProvider({children}){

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