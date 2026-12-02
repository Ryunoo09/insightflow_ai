import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";

import { AnalysisListPage } from "./features/analysis/pages/AnalysisListPage";
import { AnalysisPage } from "./features/analysis/pages/AnalysisPage";
import { RequireAuth } from "./features/auth/RequireAuth";
import { LoginPage } from "./features/auth/pages/LoginPage";
import { RegisterPage } from "./features/auth/pages/RegisterPage";
import { VerifyOtpPage } from "./features/auth/pages/VerifyOtpPage";
import { DatasetDetailPage } from "./features/datasets/pages/DatasetDetailPage";
import { DatasetExplorerPage } from "./features/datasets/pages/DatasetExplorerPage";
import { DatasetNewPage } from "./features/datasets/pages/DatasetNewPage";
import { DatasetsPage } from "./features/datasets/pages/DatasetsPage";
import { DashboardDetailPage } from "./features/dashboards/pages/DashboardDetailPage";
import { DashboardsPage } from "./features/dashboards/pages/DashboardsPage";
import { LandingPage } from "./features/marketing/pages/LandingPage";
import { AppShell } from "./features/workspaces/components/AppShell";
import { AppPage } from "./features/workspaces/pages/AppPage";
import { OverviewPage } from "./features/workspaces/pages/OverviewPage";

const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "/verify-otp", element: <VerifyOtpPage /> },
  {
    path: "/app",
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <AppPage /> },
      { path: ":workspaceId/overview", element: <OverviewPage /> },
      { path: ":workspaceId/datasets", element: <DatasetsPage /> },
      { path: ":workspaceId/datasets/new", element: <DatasetNewPage /> },
      { path: ":workspaceId/datasets/:datasetId", element: <DatasetDetailPage /> },
      { path: ":workspaceId/datasets/:datasetId/explorer", element: <DatasetExplorerPage /> },
      { path: ":workspaceId/analysis", element: <AnalysisListPage /> },
      { path: ":workspaceId/analysis/:sessionId", element: <AnalysisPage /> },
      { path: ":workspaceId/dashboards", element: <DashboardsPage /> },
      { path: ":workspaceId/dashboards/:dashboardId", element: <DashboardDetailPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/app" replace /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
