import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Layout } from "./components/Layout";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { EmergenciesPage } from "./pages/EmergenciesPage";
import { LiveMapPage } from "./pages/LiveMapPage";
import { AiCommandPage } from "./pages/AiCommandPage";
import { InventoryPage } from "./pages/InventoryPage";
import { RequestsPage } from "./pages/RequestsPage";
import { VehiclesPage } from "./pages/VehiclesPage";
import { RouteOptPage } from "./pages/RouteOptPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { UsersPage } from "./pages/UsersPage";
import { SettingsPage } from "./pages/SettingsPage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080F1E] text-slate-400">
        Verifying RescueAI command session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="emergencies" element={<EmergenciesPage />} />
              <Route path="map" element={<LiveMapPage />} />
              <Route path="ai-command" element={<AiCommandPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="requests" element={<RequestsPage />} />
              <Route path="vehicles" element={<VehiclesPage />} />
              <Route path="routes" element={<RouteOptPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
