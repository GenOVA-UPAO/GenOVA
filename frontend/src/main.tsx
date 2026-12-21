import "./styles.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";

import { ServerWakeupNotice } from "@/core/components/server-wakeup-notice";
import { i18nReady } from "@/core/i18n/config";
import { initSentry } from "@/core/lib/observability/sentry";
import { queryClient } from "@/core/lib/query-client";

import { router } from "./app/router";

// Sentry loads in parallel with the first render, never on the critical path.
void initSentry();

const root = document.getElementById("root");
if (!root) throw new Error("Root element #root not found");

// En español es inmediato; en otro idioma espera su chunk para no pintar
// primero en español y cambiar de golpe.
void i18nReady.then(() => {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <ServerWakeupNotice />
      </QueryClientProvider>
    </StrictMode>,
  );
});
