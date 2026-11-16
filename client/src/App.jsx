// The list of pages. Every page sits inside Layout (header + footer).
// Each feature adds its own pages here, for example:
//   <Route path="profile" element={<ProfilePage />} />
// A page for some roles only is wrapped in RequireRole (CC-34), for example:
//   <Route path="my-appointments" element={<RequireRole roles={['PATIENT']}><MyAppointments /></RequireRole>} />
import { Route, Routes } from 'react-router-dom';

import Layout from './components/Layout.jsx';
import RequireRole from './auth/RequireRole.jsx';
import HomePage from './pages/HomePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import DoctorListPage from './pages/DoctorListPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="doctors" element={<DoctorListPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route
          path="admin"
          element={
            <RequireRole roles={['ADMIN']}>
              <AdminPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
