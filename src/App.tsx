/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';

import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import { AuthProvider } from './context/AuthContext';

// Pages
import Landing from './pages/Landing';
import Login from './pages/AuthLogin';
import Register from './pages/AuthRegister';
import ForgotAccount from './pages/ForgotAccount';
import Dashboard from './pages/MemberDashboard';
import Profile from './pages/AccountProfile';
import Events from './pages/Events';
import ManageEvents from './pages/ManageEvents';
import Membership from './pages/Membership';
import Report from './pages/Report';
import MembershipPlan from './pages/MembershipPlan';

function AnimatedRoutes() {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Landing />} />
        <Route path="/events" element={<Events />} />
        <Route path="/forgot-account" element={<ForgotAccount />} />
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/manage-events" element={<ManageEvents />} />
          <Route path="/membership" element={<Membership />} />
          <Route path="/membership-plan" element={<MembershipPlan/>} />
          <Route path="/report" element={<Report />} />
        </Route>
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AnimatedRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
