import { Navigate, Route, Routes } from 'react-router-dom';

import PublicLayout from './layouts/PublicLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Home from './pages/public/Home.jsx';
import About from './pages/public/About.jsx';
import Contact from './pages/public/Contact.jsx';
import Login from './pages/public/Login.jsx';
import Register from './pages/public/Register.jsx';
import FindJobs from './pages/public/FindJobs.jsx';
import JobDetails from './pages/public/JobDetails.jsx';
import Legal from './pages/public/Legal.jsx';
import NotFound from './pages/public/NotFound.jsx';

import WorkerDashboard from './pages/worker/WorkerDashboard.jsx';
import WorkerProfile from './pages/worker/WorkerProfile.jsx';
import MyApplications from './pages/worker/MyApplications.jsx';
import SavedJobs from './pages/worker/SavedJobs.jsx';

import EmployerDashboard from './pages/employer/EmployerDashboard.jsx';
import BusinessProfile from './pages/employer/BusinessProfile.jsx';
import PostJob from './pages/employer/PostJob.jsx';
import ManageJobs from './pages/employer/ManageJobs.jsx';
import Applicants from './pages/employer/Applicants.jsx';
import WorkerDirectory from './pages/employer/WorkerDirectory.jsx';

import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import ManageUsers from './pages/admin/ManageUsers.jsx';
import AdminJobs from './pages/admin/ManageJobs.jsx';
import ManageApplications from './pages/admin/ManageApplications.jsx';
import ManageReports from './pages/admin/ManageReports.jsx';

import Notifications from './pages/shared/Notifications.jsx';
import Messages from './pages/shared/Messages.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/jobs" element={<FindJobs />} />
        <Route path="/jobs/:id" element={<JobDetails />} />
        <Route path="/privacy" element={<Legal />} />
        <Route path="/terms" element={<Legal />} />
      </Route>

      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Worker */}
      <Route
        path="/worker"
        element={
          <ProtectedRoute roles={['worker']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<WorkerDashboard />} />
        <Route path="profile" element={<WorkerProfile />} />
        <Route path="applications" element={<MyApplications />} />
        <Route path="saved" element={<SavedJobs />} />
        <Route path="messages" element={<Messages />} />
      </Route>

      {/* Employer */}
      <Route
        path="/employer"
        element={
          <ProtectedRoute roles={['employer']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<EmployerDashboard />} />
        <Route path="profile" element={<BusinessProfile />} />
        <Route path="jobs" element={<ManageJobs />} />
        <Route path="jobs/new" element={<PostJob />} />
        <Route path="jobs/:id/edit" element={<PostJob />} />
        <Route path="jobs/:id/applicants" element={<Applicants />} />
        <Route path="workers" element={<WorkerDirectory />} />
        <Route path="messages" element={<Messages />} />
      </Route>

      {/* Admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="workers" element={<ManageUsers role="worker" />} />
        <Route path="employers" element={<ManageUsers role="employer" />} />
        <Route path="jobs" element={<AdminJobs />} />
        <Route path="applications" element={<ManageApplications />} />
        <Route path="reports" element={<ManageReports />} />
      </Route>

      {/* Shared signed-in pages */}
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Notifications />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

