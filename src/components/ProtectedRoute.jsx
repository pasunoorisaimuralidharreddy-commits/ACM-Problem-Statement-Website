import React from 'react'
import { Navigate } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import LoadingScreen from './LoadingScreen'

export default function ProtectedRoute({ role, children }) {
  const { currentUser, authReady } = useDemo()

  if (!authReady) {
    return <LoadingScreen label="Checking authentication..." />
  }

  if (!currentUser) {
    return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />
  }

  if (role && currentUser.role !== role) {
    return <Navigate to={currentUser.role === 'admin' ? '/admin' : '/problems'} replace />
  }

  return children
}
