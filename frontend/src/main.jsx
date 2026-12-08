import React from "react";
import { BrowserRouter } from "react-router-dom";
import ReactDOM from "react-dom/client";
import "./styles/global.css";
import App from "./App.jsx";
import { API_BASE_URL } from "./config";
import { ToastProvider } from "./context/ToastContext.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { TransactionProvider } from "./context/TransactionContext.jsx";
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <ToastProvider>
        <TransactionProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </TransactionProvider>
      </ToastProvider>
    </AuthProvider>
  </React.StrictMode>
);

// Read requests (GET) to our API are retried while it wakes up.
const originalFetch = window.fetch.bind(window);
const RETRY_DELAYS = [3000, 5000, 8000, 10000, 12000, 15000];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

window.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input.url;
  const method = (
    init?.method ||
    (typeof input !== "string" && input.method) ||
    "GET"
  ).toUpperCase();
  const isApiRead =
    API_BASE_URL && url.startsWith(API_BASE_URL) && method === "GET";
  if (!isApiRead) return originalFetch(input, init);

  for (let attempt = 0; ; attempt++) {
    try {
      const response = await originalFetch(input, init);
      const stillWaking = [502, 503, 504].includes(response.status);
      if (!stillWaking || attempt >= RETRY_DELAYS.length) return response;
    } catch (error) {
      if (attempt >= RETRY_DELAYS.length) throw error;
    }
    await wait(RETRY_DELAYS[attempt]);
  }
};