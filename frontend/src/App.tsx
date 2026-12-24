
import React, {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { MeResponse, Role } from 'portal-shared';
import { api } from './api';

import AttendancePage from './pages/AttendancePage';
import ExamPage from './pages/ExamPage';
import LoginPage from './pages/LoginPage';
import OnboardingPage from './pages/OnboardingPage';
import MyAttendancePage from './pages/MyAttendancePage';
import DashboardPage from './pages/DashboardPage';
import SessionsPage from './pages/SessionsPage';
import StudentsPage from './pages/StudentsPage';
import SemestersPage from './pages/SemestersPage';
import ExamsPage from './pages/ExamsPage';
import ExamSubmissionsPage from './pages/ExamSubmissionsPage';
import AssignmentsPage from './pages/AssignmentsPage';
import ExamAnalysisPage from './pages/ExamAnalysisPage';
import Nav from './components/Nav';
import StudentAssignmentsPage from './pages/StudentAssignmentsPage';
import StudentAssignmentDetailPage from './pages/StudentAssignmentDetailPage';

// Protects instructor/admin pages
function ProtectedRoute({
  role,
  children,
}: {
  role: Role | null | undefined;
  children: ReactNode;
}) {
  if (role === undefined) {
    return <p>Loading...</p>;
  }

  if (role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Protects student pages that require a linked student profile
function StudentRoute({
  me,
  children,
}: {
  me: MeResponse | null | undefined;
  children: ReactNode;
}) {
  if (me === undefined) {
    return <p>Loading...</p>;
  }

  if (me?.role !== 'student') {
    return <Navigate to="/login" replace />;
  }

  if (!me.student) {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <>
      <Nav student />
      {children}
    </>
  );
}

// Protects student assignment pages
function StudentAssignmentsRoute({
  me,
  children,
}: {
  me: MeResponse | null | undefined;
  children: ReactNode;
}) {
  if (me === undefined) {
    return <p>Loading...</p>;
  }

  if (me?.role !== 'student') {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <Nav student />
      {children}
    </>
  );
}

export default function App() {
  const [me, setMe] = useState<MeResponse | null | undefined>(undefined);

  // Tracks the newest authentication request
  const authRequestId = useRef(0);

  // Load the currently authenticated user
  useEffect(() => {
    let active = true;

    const requestId = ++authRequestId.current;

    api.me()
      .then((user) => {
        if (active && requestId === authRequestId.current) {
          setMe(user);
        }
      })
      .catch(() => {
        if (active && requestId === authRequestId.current) {
          setMe(null);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const role = me?.role;

  // Refresh user information after successful login
  const handleLogin = async () => {
    // Invalidate any older authentication requests
    const requestId = ++authRequestId.current;

    try {
      const user = await api.me();

      // Only the newest request can update authentication state
      if (requestId === authRequestId.current) {
        setMe(user);
      }
    } catch (error) {
      if (requestId === authRequestId.current) {
        setMe(null);
      }

      throw error;
    }
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Student attendance */}
        <Route
          path="/attendance"
          element={
            <StudentRoute me={me}>
              <AttendancePage />
            </StudentRoute>
          }
        />

        <Route
          path="/my-attendance"
          element={
            <StudentRoute me={me}>
              <MyAttendancePage />
            </StudentRoute>
          }
        />

        {/* Student onboarding */}
        <Route
          path="/onboarding"
          element={
            me === undefined ? (
              <p>Loading...</p>
            ) : me?.role === 'student' && !me.student ? (
              <>
                <Nav student />
                <OnboardingPage />
              </>
            ) : (
              <Navigate
                to={me?.role === 'admin' ? '/dashboard' : '/login'}
                replace
              />
            )
          }
        />

        {/* Student assignments */}
        <Route
          path="/me/assignments"
          element={
            <StudentAssignmentsRoute me={me}>
              <StudentAssignmentsPage />
            </StudentAssignmentsRoute>
          }
        />

        <Route
          path="/me/assignments/:id"
          element={
            <StudentAssignmentsRoute me={me}>
              <StudentAssignmentDetailPage />
            </StudentAssignmentsRoute>
          }
        />

        {/* Public exam page */}
        <Route path="/exam/:token" element={<ExamPage />} />

        {/* Login */}
        <Route
          path="/login"
          element={<LoginPage onLogin={handleLogin} />}
        />

        {/* Admin pages */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute role={role}>
              <Nav />
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/sessions"
          element={
            <ProtectedRoute role={role}>
              <Nav />
              <SessionsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/students"
          element={
            <ProtectedRoute role={role}>
              <Nav />
              <StudentsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/semesters"
          element={
            <ProtectedRoute role={role}>
              <Nav />
              <SemestersPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/exams"
          element={
            <ProtectedRoute role={role}>
              <Nav />
              <ExamsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/exams/:id/submissions"
          element={
            <ProtectedRoute role={role}>
              <Nav />
              <ExamSubmissionsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/assignments"
          element={
            <ProtectedRoute role={role}>
              <Nav />
              <AssignmentsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/exams/:id/analysis"
          element={
            <ProtectedRoute role={role}>
              <Nav />
              <ExamAnalysisPage />
            </ProtectedRoute>
          }
        />

        {/* Unknown routes */}
        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
