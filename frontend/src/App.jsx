import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import { homeFor } from './roles'
import Layout from './components/Layout'
import Login from './pages/Login'
import Ratings from './pages/Ratings'
import Targets from './pages/employee/Targets'
import Accomplishments from './pages/employee/Accomplishments'
import TeamTargets from './pages/supervisor/TeamTargets'
import Employees from './pages/hr/Employees'
import Periods from './pages/hr/Periods'

function RequireRole({ role, children }) {
  const { user, loading } = useAuth()
  if (loading) return <div>Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />
  return children
}

function Protected({ role, children }) {
  return (
    <RequireRole role={role}>
      <Layout>{children}</Layout>
    </RequireRole>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/" element={<Protected role="employee"><Targets /></Protected>} />
      <Route path="/accomplishments" element={<Protected role="employee"><Accomplishments /></Protected>} />
      <Route path="/ratings" element={<Protected role="employee"><Ratings title="My Ratings" /></Protected>} />

      <Route path="/supervisor" element={<Protected role="supervisor"><TeamTargets /></Protected>} />
      <Route path="/supervisor/ratings" element={<Protected role="supervisor"><Ratings title="Team Ratings" /></Protected>} />

      <Route path="/hr" element={<Protected role="hr"><Employees /></Protected>} />
      <Route path="/hr/periods" element={<Protected role="hr"><Periods /></Protected>} />
      <Route path="/hr/ratings" element={<Protected role="hr"><Ratings title="All Ratings" /></Protected>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}