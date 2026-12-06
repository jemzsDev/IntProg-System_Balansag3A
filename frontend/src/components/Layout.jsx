import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { menus, roleLabel } from '../roles'

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function onLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div>
      <header className="app-header">
        <span className="brand">TargetLumina</span>
        <nav className="app-nav">
          {(menus[user.role] || []).map((m) => (
            <NavLink key={m.to} to={m.to} end>{m.label}</NavLink>
          ))}
        </nav>
        <span className="app-user">
          <strong>{user.name}</strong>
          <small>{roleLabel[user.role]}</small>
        </span>
        <button onClick={onLogout}>Log out</button>
      </header>
      <main className="app-main">{children}</main>
    </div>
  )
}