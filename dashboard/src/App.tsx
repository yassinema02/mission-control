import { Routes, Route, Navigate } from "react-router-dom";

import ProjectsPage from "./pages/ProjectsPage";
import ProjectLayout from "./layouts/ProjectLayout";

export default function App() {
  return (
    <Routes>
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="/projects/:projectId/*" element={<ProjectLayout />} />
      <Route path="/" element={<Navigate to="/projects" replace />} />
    </Routes>
  );
}
