import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./theme";
import { queryClient, router } from "./router";

// Machine-local styles (src/*.local.css, kept out of git), for the dev server only,
// so nothing in them reaches a build or the deployed site.
if (import.meta.env.DEV) {
  for (const load of Object.values(import.meta.glob("./*.local.css"))) void load();
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
