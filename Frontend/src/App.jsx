import React from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useOutletContext } from 'react-router-dom';

import MainPage from './pages/landing/LandingPage';
import Login from './pages/auth/login/LoginPage';
import Signup from './pages/auth/signup/SignupPage';
import Verify from './pages/auth/verify/VerifyPage';
import ForgotPassword from './pages/auth/forgot-password/ForgotPasswordPage';
import Dashboard from './pages/dashboard/Dashboard';
import ProfileEditPage from './pages/profile/ProfileEditPage';
import PersonalHabits from './PersonalHabits/PersonalHabits';
import Guilds from './guild/Guilds';
import GroupPlayersPage from './guild/GroupPlayersPage';
import AchievementsSkills from './pages/achievements/AchievementsSkills';
import AdminPage from './pages/admin/AdminPage';
import ProtectedRoute from './shared/ProtectedRoute';
import { AccountDeletedPage, PrivacyPolicyPage, TermsPage } from './pages/policies/PolicyPages';

function AdminRoute() {
  const player = useOutletContext();
  return player?.isAdmin ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<MainPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/account-deleted" element={<AccountDeletedPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile/edit" element={<ProfileEditPage />} />
          <Route path="/habits" element={<PersonalHabits />} />
          <Route path="/guilds" element={<Guilds />} />
          <Route path="/groups/:groupId/players" element={<GroupPlayersPage />} />
          <Route path="/achievements" element={<AchievementsSkills />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
        </Route>

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
