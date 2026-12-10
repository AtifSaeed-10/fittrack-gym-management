import { useCallback, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { getApiError, login, setAccessToken } from './lib/api'
import DashboardLayout from './components/layout/DashboardLayout'
import Dashboard from './pages/Dashboard'
import LoginPage from './pages/LoginPage'
import ResourcePage from './pages/ResourcePage'
import { navItems } from './config/navigation'

export default function App() {
  const [user, setUser] = useState(null)

  const handleLogin = useCallback(async (email, password) => {
    try {
      const authenticatedUser = await login(email, password)
      if (authenticatedUser.role !== 'admin') {
        setAccessToken(null)
        throw new Error('This dashboard requires an administrator account.')
      }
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
    return <LoginPage onLogin={handleLogin} />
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
        {navItems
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
