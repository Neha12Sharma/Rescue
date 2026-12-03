import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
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
import AdminMap from './pages/AdminMap';
import AdminDispatch from './pages/AdminDispatch';
import AdminUsers from './pages/AdminUsers';
import AdminNotifications from './pages/AdminNotifications';
import AdminAuditLogs from './pages/AdminAuditLogs';
import AdminResourceRequests from './pages/AdminResourceRequests';
import ResponderDashboard from './pages/ResponderDashboard';
import ResponderLogin from './pages/ResponderLogin';
import ResponderAssignments from './pages/ResponderAssignments';
import ResponderActiveMission from './pages/ResponderActiveMission';
import ResponderMap from './pages/ResponderMap';
import ResponderFieldReports from './pages/ResponderFieldReports';
import ResponderResourceRequests from './pages/ResponderResourceRequests';
import ResponderHistory from './pages/ResponderHistory';
import ResponderProfile from './pages/ResponderProfile';
import RequireAuth from './components/RequireAuth';
import HospitalLogin from './pages/HospitalLogin';
import HospitalDashboard from './pages/HospitalDashboard';
import HospitalAlerts from './pages/HospitalAlerts';
import HospitalTransfers from './pages/HospitalTransfers';
import HospitalCapacity from './pages/HospitalCapacity';
import HospitalHistory from './pages/HospitalHistory';
import HospitalProfile from './pages/HospitalProfile';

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
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/incidents" element={<AdminIncidents />} />
          <Route path="/admin/incident/:id" element={<AdminIncidentDetails />} />
          <Route path="/admin/resources" element={<AdminResources />} />
          <Route path="/admin/responders" element={<AdminResponders />} />
          <Route path="/admin/hospitals" element={<AdminHospitals />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/map" element={<AdminMap />} />
          <Route path="/admin/dispatch" element={<AdminDispatch />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/notifications" element={<AdminNotifications />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
          <Route path="/admin/resource-requests" element={<AdminResourceRequests />} />
          {/* Responder */}
          <Route path="/responder/login" element={<ResponderLogin />} />
          <Route path="/responder/dashboard" element={<ResponderDashboard />} />
          <Route path="/responder/assignments" element={<ResponderAssignments />} />
          <Route path="/responder/active-mission" element={<ResponderActiveMission />} />
          <Route path="/responder/map" element={<ResponderMap />} />
          <Route path="/responder/field-reports" element={<ResponderFieldReports />} />
          <Route path="/responder/resource-requests" element={<ResponderResourceRequests />} />
          <Route path="/responder/history" element={<ResponderHistory />} />
          <Route path="/responder/profile" element={<ResponderProfile />} />
          {/* Hospital */}
          <Route path="/hospital/login" element={<HospitalLogin />} />
          <Route path="/hospital/dashboard" element={<HospitalDashboard />} />
          <Route path="/hospital/alerts" element={<HospitalAlerts />} />
          <Route path="/hospital/transfers" element={<HospitalTransfers />} />
          <Route path="/hospital/capacity" element={<HospitalCapacity />} />
          <Route path="/hospital/history" element={<HospitalHistory />} />
          <Route path="/hospital/profile" element={<HospitalProfile />} />
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
