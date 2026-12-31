import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import PreviewBanner from './components/PreviewBanner'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ToastContainer from './components/ToastContainer'
import ProtectedRoute from './components/ProtectedRoute'

import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import ProblemsPage from './pages/ProblemsPage'
import MySelectionPage from './pages/MySelectionPage'

import AdminLoginPage from './pages/AdminLoginPage'
import AdminLayout from './layouts/AdminLayout'
import StudentLayout from './layouts/StudentLayout'
import AdminOverviewPage from './pages/admin/AdminOverviewPage'
import AdminProblemsPage from './pages/admin/AdminProblemsPage'
import AdminStudentsPage from './pages/admin/AdminStudentsPage'
import AdminMonitoringPage from './pages/admin/AdminMonitoringPage'

import NotFoundPage from './pages/NotFoundPage'

function PublicShell({ children }) {
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFF] text-[#292D32]">
      <PreviewBanner />

      <Routes>
        {/* Public Pages */}
        <Route
          path="/"
          element={
            <PublicShell>
              <LandingPage />
            </PublicShell>
          }
        />
        <Route
          path="/login"
          element={
            <PublicShell>
              <LoginPage />
            </PublicShell>
          }
        />
        {/* Legacy routes redirected cleanly (Google Sign-In only; no registration or password reset) */}
        <Route path="/forgot-password" element={<Navigate to="/login" replace />} />
        <Route path="/register" element={<Navigate to="/login" replace />} />
        <Route path="/dashboard" element={<Navigate to="/problems" replace />} />

        {/* STUDENT PORTAL (Protected — Sidebar Dashboard Shell with Problem Statements, My Selection, Logout) */}
        <Route
          element={
            <ProtectedRoute role="student">
              <StudentLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/problems" element={<ProblemsPage />} />
          <Route path="/my-selection" element={<MySelectionPage />} />
        </Route>

        <Route path="/announcements" element={<Navigate to="/problems" replace />} />

        {/* SEPARATE ADMIN PORTAL */}
        <Route
          path="/admin/login"
          element={
            <PublicShell>
              <AdminLoginPage />
            </PublicShell>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute role="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="problems" element={<AdminProblemsPage />} />
          <Route path="students" element={<AdminStudentsPage />} />
          <Route path="monitoring" element={<AdminMonitoringPage />} />
        </Route>

        <Route
          path="*"
          element={
            <PublicShell>
              <NotFoundPage />
            </PublicShell>
          }
        />
      </Routes>

      <ToastContainer />
    </div>
  )
}
