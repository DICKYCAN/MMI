/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { Loader2 } from 'lucide-react';

import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import { AuthProvider } from './context/AuthContext';

// Lazy load Pages for better initial rendering performance
const Landing = lazy(() => import('./pages/Landing'));
<<<<<<< HEAD
const About = lazy(() => import('./pages/About'));
=======
>>>>>>> origin/main
const Login = lazy(() => import('./pages/AuthLogin'));
const Register = lazy(() => import('./pages/AuthRegister'));
const ForgotAccount = lazy(() => import('./pages/ForgotAccount'));
const Dashboard = lazy(() => import('./pages/MemberDashboard'));
const Profile = lazy(() => import('./pages/AccountProfile'));
const Events = lazy(() => import('./pages/Events'));
<<<<<<< HEAD
const EventRegister = lazy(() => import('./pages/EventRegister'));
=======
>>>>>>> origin/main
const ManageEvents = lazy(() => import('./pages/ManageEvents'));
const Membership = lazy(() => import('./pages/Membership'));
const Report = lazy(() => import('./pages/Report'));
const MembershipPlan = lazy(() => import('./pages/MembershipPlan'));
const Certification = lazy(() => import('./pages/Certification'));
const CertificationApply = lazy(() => import('./pages/CertificationApply'));
const ManageCertifications = lazy(() => import('./pages/ManageCertifications'));


// Fallback loader component
const PageLoader = () => (
  <div className="h-screen w-full flex items-center justify-center bg-surface">
    <Loader2 className="w-10 h-10 text-primary animate-spin" />
  </div>
);

function AnimatedRoutes() {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<PageLoader />}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Landing />} />
<<<<<<< HEAD
          <Route path="/about" element={<About />} />
          <Route path="/events" element={<Events />} />
          <Route path="/certification" element={<Certification />} />
=======
          <Route path="/events" element={<Events />} />
>>>>>>> origin/main
          <Route path="/forgot-account" element={<ForgotAccount />} />
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
          <Route element={<ProtectedRoute />}>
<<<<<<< HEAD
            <Route path="/events/register/:id" element={<EventRegister />} />
=======
>>>>>>> origin/main
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/manage-events" element={<ManageEvents />} />
            <Route path="/membership" element={<Membership />} />
            <Route path="/membership-plan" element={<MembershipPlan/>} />
            <Route path="/report" element={<Report />} />
<<<<<<< HEAD
=======
            <Route path="/certification" element={<Certification />} />
>>>>>>> origin/main
            <Route path="/certification/apply/:id" element={<CertificationApply />} />
            <Route path="/manage-certifications" element={<ManageCertifications />} />
          </Route>
        </Routes>
      </Suspense>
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
