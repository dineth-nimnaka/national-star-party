import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import FullScreenLoader from './components/FullScreenLoader'
import { useAuth } from './context/AuthContext'
import { ROLES, ROLE_HOME } from './firebase/auth'

import Login from './pages/Login'
import SuperAdminOverview from './pages/superadmin/Overview'
import StudentDirectory from './pages/superadmin/StudentDirectory'
import CSVUpload from './pages/superadmin/CSVUpload'
import ManageAdmins from './pages/superadmin/ManageAdmins'
import EmailCustomizer from './pages/superadmin/EmailCustomizer'
import SmsCustomizer from './pages/superadmin/SmsCustomizer'
import GateControl from './pages/superadmin/GateControl'
import CertificateControl from './pages/superadmin/CertificateControl'
import PublicPass from './pages/PublicPass'
import FindPass from './pages/FindPass'
import EntranceScanner from './pages/registration/EntranceScanner'
import OnSiteRegistration from './pages/registration/OnSiteRegistration'
import MealScanner from './pages/meal/MealScanner'
import GateScanner from './pages/gate/GateScanner'
import CertificateScanner from './pages/certificate/CertificateScanner'

function AppLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 safe-bottom">{children}</main>
    </div>
  )
}

function RoleHomeRedirect() {
  const { role, loading } = useAuth()
  if (loading) return <FullScreenLoader label="AUTHENTICATING SESSION..." />
  return <Navigate to={role ? ROLE_HOME[role] : '/login'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RoleHomeRedirect />} />

      {/* Public Digital Pass Portal */}
      <Route path="/pass/:qrToken" element={<PublicPass />} />
      <Route path="/find-pass" element={<FindPass />} />

      {/* Super Admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <SuperAdminOverview />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <StudentDirectory />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/upload"
        element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <CSVUpload />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/admins"
        element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <ManageAdmins />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/email-template"
        element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <EmailCustomizer />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/sms-template"
        element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <SmsCustomizer />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/gate-control"
        element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <GateControl />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/certificate-control"
        element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <CertificateControl />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Registration Admin */}
      <Route
        path="/registration/scanner"
        element={
          <ProtectedRoute roles={[ROLES.REGISTRATION_ADMIN, ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <EntranceScanner />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/registration/new"
        element={
          <ProtectedRoute roles={[ROLES.REGISTRATION_ADMIN, ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <OnSiteRegistration />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Meal Admin */}
      <Route
        path="/meals/scanner"
        element={
          <ProtectedRoute roles={[ROLES.MEAL_ADMIN, ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <MealScanner />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Gate Admin */}
      <Route
        path="/gate/scanner"
        element={
          <ProtectedRoute roles={[ROLES.GATE_ADMIN, ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <GateScanner />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Certificate Admin */}
      <Route
        path="/certificate/scanner"
        element={
          <ProtectedRoute roles={[ROLES.CERTIFICATE_ADMIN, ROLES.SUPER_ADMIN]}>
            <AppLayout>
              <CertificateScanner />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
