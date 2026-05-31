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
const About = lazy(() => import('./pages/About'));
const Login = lazy(() => import('./pages/AuthLogin'));
const Register = lazy(() => import('./pages/AuthRegister'));
const ForgotAccount = lazy(() => import('./pages/ForgotAccount'));
const Dashboard = lazy(() => import('./pages/MemberDashboard'));
const Profile = lazy(() => import('./pages/AccountProfile'));
const Events = lazy(() => import('./pages/Events'));
const EventRegister = lazy(() => import('./pages/EventRegister'));
const ManageEvents = lazy(() => import('./pages/ManageEvents'));
const Membership = lazy(() => import('./pages/Membership'));
const MembershipPlan = lazy(() => import('./pages/MembershipPlan'));
const Certification = lazy(() => import('./pages/Certification'));
const CertificationApply = lazy(() => import('./pages/CertificationApply'));
const CertificationPayment = lazy(() => import('./pages/CertificationPayment'));
const ManageCertifications = lazy(() => import('./pages/ManageCertifications'));
const Finance = lazy(() => import('./pages/Finance'));
const PaymentFinish = lazy(() => import('./pages/PaymentFinish'));
const PaymentUnfinish = lazy(() => import('./pages/PaymentUnfinish'));
const PaymentError = lazy(() => import('./pages/PaymentError'));


const PageLoader = () => (
  <main className="min-h-screen bg-surface flex items-center justify-center px-6">
    <div className="relative flex items-center justify-center">
      <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse"></div>
      <div className="w-12 h-12 rounded-full border-4 border-surface-container-highest border-t-primary animate-spin relative z-10" />
    </div>
  </main>
);

function AnimatedRoutes() {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<PageLoader />}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Landing />} />
          <Route path="/about" element={<About />} />
          <Route path="/events" element={<Events />} />
          <Route path="/certification" element={<Certification />} />
          <Route path="/forgot-account" element={<ForgotAccount />} />
          <Route path="/payment/finish" element={<PaymentFinish />} />
          <Route path="/payment/unfinish" element={<PaymentUnfinish />} />
          <Route path="/payment/error" element={<PaymentError />} />
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/events/register/:id" element={<EventRegister />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/certification/apply/:id" element={<CertificationApply />} />
            <Route path="/payment/certification/:id" element={<CertificationPayment />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['General Admin']} />}>
            <Route path="/manage-events" element={<ManageEvents />} />
            <Route path="/membership" element={<Membership />} />
            <Route path="/manage-certifications" element={<ManageCertifications />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['Financial Admin']} />}>
            <Route path="/membership-plan" element={<MembershipPlan/>} />
            <Route path="/admin/finance" element={<Finance />} />
            <Route path="/admin/finance/transactions" element={<Finance />} />
            <Route path="/admin/finance/reports" element={<Finance />} />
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
