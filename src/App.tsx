import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ForgotPasswordPage from './features/auth/pages/ForgotPasswordPage';
import LoginPage from './features/auth/pages/LoginPage';
import RegisterPage from './features/auth/pages/RegisterPage';
import DashboardPage from './features/dashboard/DashboardPage';
import KPIsSummaryPage from './features/dashboard/KPIsSummaryPage';
import DamageAnalysisPage from './features/damage-analysis/DamageAnalysisPage';
import MapPage from './features/map/MapPage';
import ProtectedRoute from './routes/ProtectedRoute';
import { useAuth } from './contexts/AuthContext';
import PrioritiesPage from './features/priorities/PrioritiesPage';
import CostsPage from './features/costs/CostsPage';
import CostProjectDetailsPage from './features/costs/ProjectDetailsPage';
import FieldTasksPage from './features/field-tasks/FieldTasksPage';
import ProjectsPage from './features/projects/ProjectsPage';
import ReportsPage from './features/reports/ReportsPage';
import TransparencyPage from './features/transparency/TransparencyPage';
import AuditLogPage from './features/audit-log/AuditLogPage';
import UsersPage from './features/users/UsersPage';
import PendingReviewsPage from './features/pending-reviews/PendingReviewsPage';
import MaterialPricesPage from './features/material-prices/MaterialPricesPage';

const FieldTaskDetailsPage = lazy(() =>
  import('./features/field-tasks/FieldTaskDetailsPage')
);

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF3E8]">
      <div className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E5D5BF] border-t-[#B87333]" />
        <p className="mt-3 text-sm text-[#96754F]">جاري التحقق...</p>
      </div>
    </div>
  );
}

function App() {
  const { userRole, isInitializing } = useAuth();

  /* عرض شاشة تحميل أثناء قراءة الجلسة */
  if (isInitializing) {
    return <LoadingScreen />;
  }

  if (!userRole) {
    return (
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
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

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute
            allowedRoles={['admin', 'gov_employee', 'engineer', 'field_team', 'donor']}
            currentUserRole={userRole}
          >
            <DashboardPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/summary"
        element={
          <ProtectedRoute
            allowedRoles={['admin', 'gov_employee']}
            currentUserRole={userRole}
          >
            <KPIsSummaryPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/map"
        element={
          <ProtectedRoute
            allowedRoles={['admin', 'gov_employee', 'engineer', 'field_team', 'donor']}
            currentUserRole={userRole}
          >
            <MapPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/damage-analysis"
        element={
          <ProtectedRoute allowedRoles={['engineer']} currentUserRole={userRole}>
            <DamageAnalysisPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/costs"
        element={
          <ProtectedRoute allowedRoles={['gov_employee']} currentUserRole={userRole}>
            <CostsPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/costs/:id"
        element={
          <ProtectedRoute allowedRoles={['gov_employee']} currentUserRole={userRole}>
            <CostProjectDetailsPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/priorities"
        element={
          <ProtectedRoute allowedRoles={['gov_employee']} currentUserRole={userRole}>
            <PrioritiesPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/projects"
        element={
          <ProtectedRoute
            allowedRoles={['gov_employee', 'field_team', 'donor']}
            currentUserRole={userRole}
          >
            <ProjectsPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/projects/:id"
        element={
          <ProtectedRoute
            allowedRoles={['gov_employee', 'field_team']}
            currentUserRole={userRole}
          >
            <CostProjectDetailsPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/field-tasks"
        element={
          <ProtectedRoute allowedRoles={['field_team']} currentUserRole={userRole}>
            <FieldTasksPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/field-tasks/:id"
        element={
          <ProtectedRoute allowedRoles={['field_team']} currentUserRole={userRole}>
            <Suspense fallback={null}>
              <FieldTaskDetailsPage userRole={userRole} />
            </Suspense>
          </ProtectedRoute>
        }
      />

      <Route
        path="/reports"
        element={
          <ProtectedRoute allowedRoles={['gov_employee']} currentUserRole={userRole}>
            <ReportsPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/transparency"
        element={
          <ProtectedRoute allowedRoles={['donor']} currentUserRole={userRole}>
            <TransparencyPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/audit-log"
        element={
          <ProtectedRoute allowedRoles={['admin', 'gov_employee']} currentUserRole={userRole}>
            <AuditLogPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/users"
        element={
          <ProtectedRoute allowedRoles={['gov_employee']} currentUserRole={userRole}>
            <UsersPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/pending-reviews"
        element={
          <ProtectedRoute allowedRoles={['engineer', 'gov_employee', 'admin', 'field_team']} currentUserRole={userRole}>
            <PendingReviewsPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route
        path="/material-prices"
        element={
          <ProtectedRoute
            allowedRoles={['engineer', 'gov_employee', 'admin']}
            currentUserRole={userRole}
          >
            <MaterialPricesPage userRole={userRole} />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;