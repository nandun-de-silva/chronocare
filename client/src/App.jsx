// The list of pages. Every page sits inside Layout (header + footer).
import { Navigate, Route, Routes } from 'react-router-dom';

import Layout from './components/Layout.jsx';
import RequireRole from './auth/RequireRole.jsx';
import HomePage from './pages/HomePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MfaSetupPage from './pages/admin/MfaSetupPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import AuditLogPage from './pages/admin/AuditLogPage.jsx';
import ReceptionDayPage from './pages/reception/ReceptionDayPage.jsx';
import ReceptionPatientsPage from './pages/reception/ReceptionPatientsPage.jsx';
import ReceptionBookPage from './pages/reception/ReceptionBookPage.jsx';
import ReceptionAppointmentPage from './pages/reception/ReceptionAppointmentPage.jsx';
import ReceptionSchedulesPage from './pages/reception/ReceptionSchedulesPage.jsx';
import ReportsPage from './pages/admin/ReportsPage.jsx';
import DoctorListPage from './pages/DoctorListPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import SetupAccountPage from './pages/SetupAccountPage.jsx';
import ChangePasswordPage from './pages/ChangePasswordPage.jsx';
import UserAccountsPage from './pages/admin/UserAccountsPage.jsx';
import UserFormPage from './pages/admin/UserFormPage.jsx';
import ClosureRequestsPage from './pages/admin/ClosureRequestsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SupportDetailPage from './pages/support/SupportDetailPage.jsx';
import SupportFormPage from './pages/support/SupportFormPage.jsx';
import SupportRequestsPage from './pages/support/SupportRequestsPage.jsx';
import StaffSupportListPage from './pages/support/StaffSupportListPage.jsx';
import StaffSupportDetailPage from './pages/support/StaffSupportDetailPage.jsx';
import HelpPage from './pages/HelpPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import LegalPage from './pages/LegalPage.jsx';
import DoctorsPage from './pages/admin/DoctorsPage.jsx';
import DoctorFormPage from './pages/admin/DoctorFormPage.jsx';
import LookupListsPage from './pages/admin/LookupListsPage.jsx';
import ServicesPage from './pages/admin/ServicesPage.jsx';
import ServiceFormPage from './pages/admin/ServiceFormPage.jsx';
import ClinicsPage from './pages/admin/ClinicsPage.jsx';
import ClinicFormPage from './pages/admin/ClinicFormPage.jsx';
import DoctorSchedulePage from './pages/admin/DoctorSchedulePage.jsx';
import AvailabilityPage from './pages/doctor/AvailabilityPage.jsx';
import DoctorProfilePage from './pages/DoctorProfilePage.jsx';
import PatientDashboardPage from './pages/PatientDashboardPage.jsx';
import MyAppointmentsPage from './pages/MyAppointmentsPage.jsx';
import AppointmentDetailPage from './pages/AppointmentDetailPage.jsx';
import RescheduleAppointmentPage from './pages/appointments/RescheduleAppointmentPage.jsx';
import BookingSummaryPage from './pages/BookingSummaryPage.jsx';
import BookingConfirmationPage from './pages/BookingConfirmationPage.jsx';
import NotificationsPage from './pages/notifications/NotificationsPage.jsx';
import DoctorDashboardPage from './pages/doctor/DoctorDashboardPage.jsx';
import DoctorAppointmentPage from './pages/doctor/DoctorAppointmentPage.jsx';

import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="register" element={<RegisterPage />} />

        {/* Patient-facing doctor discovery and booking */}
        <Route path="doctors" element={<DoctorListPage />} />
        <Route path="doctors/:doctorId" element={<DoctorProfilePage />} />
        <Route path="booking/summary" element={<BookingSummaryPage />} />
        <Route path="booking/confirmation" element={<BookingConfirmationPage />} />

        {/* CC-51 patient dashboard and own appointments */}
        <Route
          path="dashboard"
          element={
            <RequireRole roles={['PATIENT']}>
              <PatientDashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="appointments"
          element={
            <RequireRole roles={['PATIENT']}>
              <MyAppointmentsPage />
            </RequireRole>
          }
        />
        <Route
          path="appointments/:appointmentId"
          element={
            <RequireRole roles={['PATIENT']}>
              <AppointmentDetailPage />
            </RequireRole>
          }
        />
        {/* CC-48 reschedule (cancel is a dialog on the details page) */}
        <Route
          path="appointments/:appointmentId/reschedule"
          element={
            <RequireRole roles={['PATIENT']}>
              <RescheduleAppointmentPage />
            </RequireRole>
          }
        />

        {/* CC-107 the doctor's own sessions and availability */}
        <Route
          path="doctor/availability"
          element={
            <RequireRole roles={['DOCTOR']}>
              <AvailabilityPage />
            </RequireRole>
          }
        />

        {/* CC-53 notifications, for every role */}
        <Route
          path="notifications"
          element={
            <RequireRole roles={['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'ADMIN']}>
              <NotificationsPage />
            </RequireRole>
          }
        />

        {/* CC-44 patient support requests */}
        <Route
          path="support"
          element={
            <RequireRole roles={['PATIENT']}>
              <SupportRequestsPage />
            </RequireRole>
          }
        />
        <Route
          path="support/new"
          element={
            <RequireRole roles={['PATIENT']}>
              <SupportFormPage />
            </RequireRole>
          }
        />
        <Route
          path="support/:requestId"
          element={
            <RequireRole roles={['PATIENT']}>
              <SupportDetailPage />
            </RequireRole>
          }
        />

        {/* Authentication */}
        <Route path="login" element={<LoginPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="setup-account" element={<SetupAccountPage />} />
        <Route
          path="change-password"
          element={
            <RequireRole roles={['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'ADMIN']}>
              <ChangePasswordPage />
            </RequireRole>
          }
        />

        {/* Administrator dashboard */}
        <Route
          path="admin"
          element={
            <RequireRole roles={['ADMIN']}>
              <AdminPage />
            </RequireRole>
          }
        />

        {/* CC-106 doctor dashboard and appointment (FR-DOC-01 to 05, 07, 08) */}
        <Route
          path="doctor"
          element={
            <RequireRole roles={['DOCTOR']}>
              <DoctorDashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="doctor/appointments/:appointmentId"
          element={
            <RequireRole roles={['DOCTOR']}>
              <DoctorAppointmentPage />
            </RequireRole>
          }
        />

        {/* Administrator audit log (CC-57) */}
        <Route
          path="admin/audit-log"
          element={
            <RequireRole roles={['ADMIN']}>
              <AuditLogPage />
            </RequireRole>
          }
        />

        {/* CC-54 reception */}
        <Route
          path="reception"
          element={
            <RequireRole roles={['RECEPTIONIST']}>
              <ReceptionDayPage />
            </RequireRole>
          }
        />
        <Route
          path="reception/patients"
          element={
            <RequireRole roles={['RECEPTIONIST']}>
              <ReceptionPatientsPage />
            </RequireRole>
          }
        />
        <Route
          path="reception/book/:patientId"
          element={
            <RequireRole roles={['RECEPTIONIST']}>
              <ReceptionBookPage />
            </RequireRole>
          }
        />
        <Route
          path="reception/appointments/:appointmentId"
          element={
            <RequireRole roles={['RECEPTIONIST']}>
              <ReceptionAppointmentPage />
            </RequireRole>
          }
        />
        <Route
          path="reception/schedules"
          element={
            <RequireRole roles={['RECEPTIONIST']}>
              <ReceptionSchedulesPage />
            </RequireRole>
          }
        />

        {/* Administrator reports (CC-56) */}
        <Route
          path="admin/reports"
          element={
            <RequireRole roles={['ADMIN']}>
              <ReportsPage />
            </RequireRole>
          }
        />

        {/* Administrator user management */}
        <Route
          path="admin/users"
          element={
            <RequireRole roles={['ADMIN']}>
              <UserAccountsPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/users/new"
          element={
            <RequireRole roles={['ADMIN']}>
              <UserFormPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/users/:id"
          element={
            <RequireRole roles={['ADMIN']}>
              <UserFormPage />
            </RequireRole>
          }
        />

        {/* CC-91 administrator sign-in security */}
        <Route
          path="admin/security"
          element={
            <RequireRole roles={['ADMIN']}>
              <MfaSetupPage />
            </RequireRole>
          }
        />

        {/* CC-45 doctor management and the specialisation and consultation-type lists */}
        <Route
          path="admin/doctors"
          element={
            <RequireRole roles={['ADMIN']}>
              <DoctorsPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/doctors/new"
          element={
            <RequireRole roles={['ADMIN']}>
              <DoctorFormPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/doctors/:id"
          element={
            <RequireRole roles={['ADMIN']}>
              <DoctorFormPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/lists"
          element={
            <RequireRole roles={['ADMIN']}>
              <LookupListsPage />
            </RequireRole>
          }
        />

        {/* CC-50 My profile. It also holds the CC-93 account closure section. */}
        <Route
          path="profile"
          element={
            <RequireRole roles={['PATIENT']}>
              <ProfilePage />
            </RequireRole>
          }
        />
        {/* CC-52 staff support and the public help page */}
        <Route
          path="staff/support"
          element={
            <RequireRole roles={['RECEPTIONIST', 'ADMIN']}>
              <StaffSupportListPage />
            </RequireRole>
          }
        />
        <Route
          path="staff/support/:requestId"
          element={
            <RequireRole roles={['RECEPTIONIST', 'ADMIN']}>
              <StaffSupportDetailPage />
            </RequireRole>
          }
        />
        <Route path="help" element={<HelpPage />} />
        {/* CC-132: public About and legal pages (linked from the footer). */}
        <Route path="about" element={<AboutPage />} />
        <Route path="privacy" element={<LegalPage page="privacy" />} />
        <Route path="terms" element={<LegalPage page="terms" />} />
        <Route path="accessibility" element={<LegalPage page="accessibility" />} />

        {/* The closure section's temporary page (CC-93) now lives on the profile. */}
        <Route path="account" element={<Navigate to="/profile" replace />} />
        <Route
          path="admin/closure-requests"
          element={
            <RequireRole roles={['ADMIN']}>
              <ClosureRequestsPage />
            </RequireRole>
          }
        />

        {/* CC-46 healthcare services */}
        <Route
          path="admin/services"
          element={
            <RequireRole roles={['ADMIN']}>
              <ServicesPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/services/new"
          element={
            <RequireRole roles={['ADMIN']}>
              <ServiceFormPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/services/:id"
          element={
            <RequireRole roles={['ADMIN']}>
              <ServiceFormPage />
            </RequireRole>
          }
        />

        {/* CC-55 clinics and doctor schedules */}
        <Route
          path="admin/clinics"
          element={
            <RequireRole roles={['ADMIN']}>
              <ClinicsPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/clinics/new"
          element={
            <RequireRole roles={['ADMIN']}>
              <ClinicFormPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/clinics/:id"
          element={
            <RequireRole roles={['ADMIN']}>
              <ClinicFormPage />
            </RequireRole>
          }
        />
        <Route
          path="admin/doctors/:id/schedule"
          element={
            <RequireRole roles={['ADMIN']}>
              <DoctorSchedulePage />
            </RequireRole>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
