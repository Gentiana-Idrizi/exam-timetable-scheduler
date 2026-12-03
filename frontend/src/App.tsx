import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { RequireRole } from "./auth/RequireRole";
import AppShell from "./layouts/AppShell";
import AlgorithmPage from "./pages/AlgorithmPage";
import HomePage from "./pages/HomePage";
import HowItWorksPage from "./pages/HowItWorksPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProfilePage from "./pages/ProfilePage";
import BenchmarkPage from "./pages/admin/BenchmarkPage";
import DashboardPage from "./pages/admin/DashboardPage";
import DataPage from "./pages/admin/DataPage";
import PublishPage from "./pages/admin/PublishPage";
import SchedulesPage from "./pages/admin/SchedulesPage";
import VisualizerPage from "./pages/admin/VisualizerPage";
import StudentSchedulePage from "./pages/student/StudentSchedulePage";

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <>
    <ScrollToTop />
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/si-funksionon" element={<HowItWorksPage />} />
      <Route path="/algoritmi" element={<AlgorithmPage />} />
      <Route path="/hyrja" element={<LoginPage />} />

      <Route
        path="/admin"
        element={
          <RequireRole roles={["admin"]}>
            <AppShell variant="admin" />
          </RequireRole>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="te-dhenat" element={<DataPage />} />
        <Route path="vizualizimi" element={<VisualizerPage />} />
        <Route path="orari" element={<SchedulesPage />} />
        <Route path="publikimi" element={<PublishPage />} />
        <Route path="krahasimi" element={<BenchmarkPage />} />
        <Route path="profili" element={<ProfilePage />} />
      </Route>

      <Route
        path="/orari"
        element={
          <RequireRole roles={["student", "staff"]}>
            <AppShell variant="student" />
          </RequireRole>
        }
      >
        <Route index element={<StudentSchedulePage />} />
        <Route path="profili" element={<ProfilePage />} />
      </Route>

      <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </>
  );
}
