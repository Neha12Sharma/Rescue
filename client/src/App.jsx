import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import RequireAuth from './components/RequireAuth';
import { AuthProvider } from './context/AuthContext';

// pages
import Landing from './pages/Landing';
import CitizenDashboard from './pages/CitizenDashboard';
import ReportEmergency from './pages/ReportEmergency';
import MyReports from './pages/MyReports';
import IncidentDetails from './pages/IncidentDetails';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AdminIncidents from './pages/AdminIncidents';
import AdminIncidentDetails from './pages/AdminIncidentDetails';
import AdminResources from './pages/AdminResources';
import AdminResponders from './pages/AdminResponders';
import AdminHospitals from './pages/AdminHospitals';
import AdminAnalytics from './pages/AdminAnalytics';
import AdminSettings from './pages/AdminSettings';
import ResponderDashboard from './pages/ResponderDashboard';
import AssignedIncident from './pages/AssignedIncident';
import ResponseStatusUpdate from './pages/ResponseStatusUpdate';
import HospitalDashboard from './pages/HospitalDashboard';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Landing />} />
          {/* Public incident details */}
          <Route path="/incident/:id" element={<IncidentDetails />} />
          {/* Citizen */}
          <Route path="/citizen/dashboard" element={<CitizenDashboard />} />
          <Route path="/citizen/report" element={<ReportEmergency />} />
          <Route path="/citizen/reports" element={<MyReports />} />
          <Route path="/citizen/incident/:id" element={<IncidentDetails />} />
          {/* Admin */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<RequireAuth allowedRoles={['ADMIN']}><AdminDashboard /></RequireAuth>} />
          <Route path="/admin/incidents" element={<RequireAuth allowedRoles={['ADMIN']}><AdminIncidents /></RequireAuth>} />
          <Route path="/admin/incident/:id" element={<AdminIncidentDetails />} />
          <Route path="/admin/resources" element={<AdminResources />} />
          <Route path="/admin/responders" element={<AdminResponders />} />
          <Route path="/admin/hospitals" element={<AdminHospitals />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/settings" element={<RequireAuth allowedRoles={['ADMIN']}><AdminSettings /></RequireAuth>} />
          {/* Responder */}
          <Route path="/responder/dashboard" element={<ResponderDashboard />} />
          <Route path="/responder/assigned" element={<AssignedIncident />} />
          <Route path="/responder/status" element={<ResponseStatusUpdate />} />
          {/* Hospital */}
          <Route path="/hospital/dashboard" element={<HospitalDashboard />} />
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
