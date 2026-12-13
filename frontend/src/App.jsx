import { useCallback, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { getApiError, login, registerAccount, setAccessToken } from './lib/api'
import DashboardLayout from './components/layout/DashboardLayout'
import Dashboard from './pages/Dashboard'
import LoginPage from './pages/LoginPage'
import ResourcePage from './pages/ResourcePage'
import MemberPage from './pages/MemberPage'
import TrainerPage from './pages/TrainerPage'
import { adminNavItems } from './config/navigation'

export default function App() {
  const [user, setUser] = useState(null)

  const handleLogin = useCallback(async (email, password) => {
    try {
      const authenticatedUser = await login(email, password)
      if (!['admin', 'member', 'trainer'].includes(authenticatedUser.role)) {
        setAccessToken(null)
        throw new Error('This account role does not have a FitTrack workspace.')
      }
      setUser(authenticatedUser)
    } catch (error) {
      setAccessToken(null)
      throw new Error(getApiError(error))
    }
  }, [])

  const handleRegister = useCallback(async (account) => {
    try {
      await registerAccount(account)
      const authenticatedUser = await login(account.email, account.password)
      setUser(authenticatedUser)
    } catch (error) {
      setAccessToken(null)
      throw new Error(getApiError(error))
    }
  }, [])

  const handleLogout = useCallback(() => {
    setAccessToken(null)
    setUser(null)
  }, [])

  if (!user) {
    return <LoginPage onLogin={handleLogin} onRegister={handleRegister} />
  }

  if (user.role === 'member') {
    return (
      <Routes>
        <Route element={<DashboardLayout user={user} onLogout={handleLogout} />}>
          <Route index element={<MemberPage section="home" user={user} />} />
          <Route path="trainers" element={<MemberPage section="trainers" user={user} />} />
          <Route path="plans" element={<MemberPage section="plans" user={user} />} />
          <Route path="membership" element={<MemberPage section="membership" user={user} />} />
          <Route path="*" element={<MemberPage section="home" user={user} />} />
        </Route>
      </Routes>
    )
  }

  if (user.role === 'trainer') {
    return (
      <Routes>
        <Route element={<DashboardLayout user={user} onLogout={handleLogout} />}>
          <Route index element={<TrainerPage user={user} />} />
          <Route path="*" element={<TrainerPage user={user} />} />
        </Route>
      </Routes>
    )
  }

  return (
    <Routes>
      <Route
        element={
          <DashboardLayout
            user={user}
            onLogout={handleLogout}
          />
        }
      >
        <Route index element={<Dashboard />} />
        {adminNavItems
          .filter((item) => item.path !== '/')
          .map((item) => (
            <Route
              key={item.path}
              path={item.path}
              element={<ResourcePage title={item.label} resource={item.resource} />}
            />
          ))}
        <Route path="*" element={<ResourcePage title="Page not found" />} />
      </Route>
    </Routes>
  )
}
