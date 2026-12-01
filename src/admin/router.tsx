import { createHashRouter, Navigate, type RouteObject } from "react-router-dom";
import { RequireAdmin } from "../cms/auth/RequireAdmin";
import { AdminLayout } from "./layout/AdminLayout";
import { RouteError, RouteFallback } from "./pages/RouteError";

/** Lazy route: the page chunk is downloaded only when first visited. */
const page = (load: () => Promise<{ default: React.ComponentType }>): Pick<RouteObject, "lazy"> => ({
  lazy: async () => ({ Component: (await load()).default }),
});

const authPages: RouteObject[] = [
  { path: "/admin/login", ...page(() => import("./pages/exports").then((m) => ({ default: m.LoginPage }))), errorElement: <RouteError />, hydrateFallbackElement: <RouteFallback /> },
  { path: "/admin/forgot-password", ...page(() => import("./pages/exports").then((m) => ({ default: m.ForgotPasswordPage }))), errorElement: <RouteError />, hydrateFallbackElement: <RouteFallback /> },
  { path: "/admin/reset-password", ...page(() => import("./pages/exports").then((m) => ({ default: m.ResetPasswordPage }))), errorElement: <RouteError />, hydrateFallbackElement: <RouteFallback /> },
];

const moduleRoutes: RouteObject[] = [
  ["profile", "ProfilePage"],
  ["skills", "SkillsPage"],
  ["experience", "ExperiencePage"],
  ["projects", "ProjectsPage"],
  ["education", "EducationPage"],
  ["resume", "ResumePage"],
  ["contact", "ContactPage"],
].map(([path, name]) => ({
  path: `/admin/${path}`,
  ...page(() => import("./pages/modules").then((m) => ({ default: (m as unknown as Record<string, React.ComponentType>)[name] }))),
  errorElement: <RouteError />,
}));

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [{ path: "/admin/_components", ...page(() => import("./pages/ComponentsGallery").then((m) => ({ default: m.ComponentsGallery }))), errorElement: <RouteError /> }]
  : [];

export function createAdminRouter() {
  return createHashRouter(
    [
    ...authPages,
    { path: "/admin", element: <Navigate to="/admin/dashboard" replace /> },
    {
      element: <RequireAdmin />,
      errorElement: <RouteError />,
      hydrateFallbackElement: <RouteFallback />,
      children: [
        {
          element: <AdminLayout />,
          children: [
            { path: "/admin/dashboard", ...page(() => import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage }))), errorElement: <RouteError /> },
            { path: "/admin/account", ...page(() => import("./pages/AccountPage").then((m) => ({ default: m.AccountPage }))), errorElement: <RouteError /> },
            ...moduleRoutes,
            ...devRoutes,
            { path: "/admin/*", ...page(() => import("./pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage }))), errorElement: <RouteError /> },
          ],
        },
      ],
    },
    { path: "*", element: <Navigate to="/admin/login" replace /> },
    ],
  );
}
