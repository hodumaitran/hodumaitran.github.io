import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./admin.css";
import { AdminApp } from "./AdminApp";

// A password-reset email lands on /?cms=reset&code=...; move to the admin
// route but leave the query string for supabase-js to exchange the code.
if (new URLSearchParams(window.location.search).get("cms") === "reset" && !window.location.hash.startsWith("#/admin")) {
  window.location.hash = "#/admin/reset-password";
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>,
);
