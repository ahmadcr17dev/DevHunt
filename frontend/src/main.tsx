import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.tsx";
import { ToastProvider } from "./context/ToastProvider";
import ErrorBoundary from "./components/ErrorBoundary";
import { reloadForNewBuild } from "./utils/chunkReload";

// Vite fires this when a lazy page's chunk (or its CSS) can't be fetched, usually
// because a new deploy replaced it. Reloading picks up the new build; if that
// already happened moments ago, let the error reach the ErrorBoundary instead.
window.addEventListener("vite:preloadError", (event) => {
  if (reloadForNewBuild()) event.preventDefault();
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  </StrictMode>
);
