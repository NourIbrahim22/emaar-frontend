import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './features/auth/pages/LoginPage';
import RegisterPage from './features/auth/pages/RegisterPage';
import DashboardPage from './features/dashboard/DashboardPage';
import DamageAnalysisPage from './features/damage-analysis/DamageAnalysisPage';
import MapPage from './features/map/MapPage';
import ProtectedRoute from './routes/ProtectedRoute';
import { useAuth } from './contexts/AuthContext';
import PrioritiesPage from './features/priorities/PrioritiesPage';
import CostsPage from './features/costs/CostsPage';
import CostProjectDetailsPage from './features/costs/ProjectDetailsPage'; // <-- استيراد باسم مختلف
import FieldTasksPage from './features/field-tasks/FieldTasksPage';
import FieldTaskDetailsPage from './features/field-tasks/FieldTaskDetailsPage';
import ProjectsPage from './features/projects/ProjectsPage';
import ProjectDetailsPage from './features/projects/ProjectDetailsPage';
import ReportsPage from './features/reports/ReportsPage';
import TransparencyPage from './features/transparency/TransparencyPage';
import AuditLogPage from './features/audit-log/AuditLogPage';
import UsersPage from './features/users/UsersPage';
import PendingReviewsPage from './features/pending-reviews/PendingReviewsPage';
import MaterialPricesPage from './features/material-prices/MaterialPricesPage';
import AIAssistant from './components/assistant/AIAssistantWidget';
import MainLayout from './components/layout/MainLayout';

function App() {
  const { userRole } = useAuth();

  if (!userRole) {
    return (
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<Navigate to="/dashboard" replace />} />
      <Route path="/register" element={<Navigate to="/dashboard" replace />} />

      <Route path="/dashboard" element={
        <ProtectedRoute allowedRoles={['admin', 'gov_employee', 'engineer', 'field_team', 'donor']} currentUserRole={userRole}>
          <DashboardPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/map" element={
        <ProtectedRoute allowedRoles={['admin', 'gov_employee', 'engineer', 'field_team', 'donor']} currentUserRole={userRole}>
          <MapPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/damage-analysis" element={
        <ProtectedRoute allowedRoles={['engineer']} currentUserRole={userRole}>
          <DamageAnalysisPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/costs" element={
        <ProtectedRoute allowedRoles={['gov_employee']} currentUserRole={userRole}>
          <CostsPage userRole={userRole} />
        </ProtectedRoute>
      } />

      {/* مسار تفاصيل مشروع التكاليف */}
      <Route path="/costs/:id" element={
        <ProtectedRoute allowedRoles={['gov_employee']} currentUserRole={userRole}>
          <CostProjectDetailsPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/priorities" element={
        <ProtectedRoute allowedRoles={['gov_employee']} currentUserRole={userRole}>
          <PrioritiesPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/projects" element={
        <ProtectedRoute allowedRoles={['gov_employee', 'field_team', 'donor']} currentUserRole={userRole}>
          <ProjectsPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/projects/:id" element={
        <ProtectedRoute allowedRoles={['gov_employee', 'field_team', 'donor']} currentUserRole={userRole}>
          <ProjectDetailsPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/field-tasks" element={
        <ProtectedRoute allowedRoles={['field_team']} currentUserRole={userRole}>
          <FieldTasksPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/field-tasks/:id" element={
        <ProtectedRoute allowedRoles={['field_team']} currentUserRole={userRole}>
          <FieldTaskDetailsPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/reports" element={
        <ProtectedRoute allowedRoles={['gov_employee', 'donor']} currentUserRole={userRole}>
          <ReportsPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/transparency" element={
        <ProtectedRoute allowedRoles={['donor']} currentUserRole={userRole}>
          <TransparencyPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/audit-log" element={
        <ProtectedRoute allowedRoles={['admin', 'gov_employee']} currentUserRole={userRole}>
          <AuditLogPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/users" element={
        <ProtectedRoute allowedRoles={['gov_employee']} currentUserRole={userRole}>
          <UsersPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/pending-reviews" element={
        <ProtectedRoute allowedRoles={['engineer']} currentUserRole={userRole}>
          <PendingReviewsPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/material-prices" element={
        <ProtectedRoute allowedRoles={['engineer', 'gov_employee']} currentUserRole={userRole}>
          <MaterialPricesPage userRole={userRole} />
        </ProtectedRoute>
      } />

      <Route path="/assistant" element={
        <ProtectedRoute allowedRoles={['admin', 'gov_employee', 'engineer', 'field_team', 'donor']} currentUserRole={userRole}>
          <MainLayout userRole={userRole}>
            <div className="space-y-6">
              <header>
                <h1 className="text-3xl font-bold text-[#3E2A20]">مساعد إعمار الذكي</h1>
                <p className="mt-1 text-sm text-[#6B5B4A]">اسأل عن المشاريع والتكاليف والأولويات.</p>
              </header>
              <AIAssistant />
            </div>
          </MainLayout>
        </ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;