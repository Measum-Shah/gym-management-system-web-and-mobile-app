import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import DashboardLayout from './layouts/DashboardLayout';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

import MemberOverview from './pages/member/MemberOverview';
import HealthProfilePage from './pages/member/HealthProfilePage';
import AIPlansPage from './pages/member/AIPlansPage';
import ProgressPage from './pages/member/ProgressPage';
import AttendancePage from './pages/member/AttendancePage';
import ClassesPage from './pages/member/ClassesPage';
import MembershipPage from './pages/member/MembershipPage';
import AssistantPage from './pages/member/AssistantPage';

import TrainerMembers from './pages/trainer/TrainerMembers';
import TrainerPlans from './pages/trainer/TrainerPlans';
import TrainerClasses from './pages/trainer/TrainerClasses';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminMembers from './pages/admin/AdminMembers';
import AdminCheckIn from './pages/admin/AdminCheckIn';
import AdminPackages from './pages/admin/AdminPackages';
import AdminVerifyPayments from './pages/admin/AdminVerifyPayments';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-[#475569]">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}`} replace />;
  }
  return children;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Member Portal */}
          <Route
            path="/member"
            element={
              <ProtectedRoute allowedRoles={['member']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<MemberOverview />} />
            <Route path="health" element={<HealthProfilePage />} />
            <Route path="plans" element={<AIPlansPage />} />
            <Route path="progress" element={<ProgressPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="classes" element={<ClassesPage />} />
            <Route path="membership" element={<MembershipPage />} />
            <Route path="assistant" element={<AssistantPage />} />
          </Route>

          {/* Trainer Portal */}
          <Route
            path="/trainer"
            element={
              <ProtectedRoute allowedRoles={['trainer']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<TrainerMembers />} />
            <Route path="plans" element={<TrainerPlans />} />
            <Route path="classes" element={<TrainerClasses />} />
          </Route>

          {/* Admin Portal */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="members" element={<AdminMembers />} />
            <Route path="checkin" element={<AdminCheckIn />} />
            <Route path="verify-payments" element={<AdminVerifyPayments />} />
            <Route path="packages" element={<AdminPackages />} />
            <Route path="classes" element={<TrainerClasses />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
