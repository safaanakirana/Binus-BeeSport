import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider, useI18n } from './lib/i18n';
import { currentUser, useDB } from './lib/store';
import { ToastProvider } from './components/ui';
import { Shell, homeFor } from './components/Shell';
import Login from './pages/Login';
import MemberDashboard from './pages/member/Dashboard';
import Availability from './pages/member/Availability';
import MyBookings from './pages/member/Bookings';
import Proof from './pages/member/Proof';
import NotificationsPage from './pages/shared/Notifications';
import Profile from './pages/shared/Profile';
import AdminDashboard from './pages/admin/Dashboard';
import Users from './pages/admin/Users';
import Facility from './pages/admin/Facility';
import Records from './pages/admin/Records';
import Reports from './pages/manager/Reports';

function Home() {
  const me = useDB(currentUser);
  return <Navigate to={me ? homeFor[me.role] : '/login'} replace />;
}

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="notfound">
      <p className="notfound-code tabular">404</p>
      <h1>{t('nf.title')}</h1>
      <p className="muted">{t('nf.text')}</p>
      <Link to="/" className="btn btn-primary">
        {t('nf.home')}
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/app" element={<Shell role="member" />}>
              <Route index element={<MemberDashboard />} />
              <Route path="availability" element={<Availability />} />
              <Route path="bookings" element={<MyBookings />} />
              <Route path="bookings/:id" element={<Proof />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<Profile />} />
            </Route>
            <Route path="/admin" element={<Shell role="admin" />}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<Users />} />
              <Route path="facility" element={<Facility />} />
              <Route path="records" element={<Records />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<Profile />} />
            </Route>
            <Route path="/manager" element={<Shell role="manager" />}>
              <Route index element={<Reports />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<Profile />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </I18nProvider>
  );
}
