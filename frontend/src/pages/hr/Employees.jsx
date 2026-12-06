import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import Notice from '../../components/Notice'
import Pager from '../../components/Pager'

const PAGE_SIZE = 20

function EmployeeForm({ value, supervisors, onClose, onSaved }) {
  const isNew = !value.employee_id
  const [f, setF] = useState({
    first_name: value.first_name || '',
    last_name: value.last_name || '',
    email: value.email || '',
    password: '',
    role: value.role || 'employee',
    department: value.department || '',
    supervisor_id: value.supervisor_id || '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    // only employees have a supervisor
    const body = { ...f, supervisor_id: f.role === 'employee' ? f.supervisor_id : '' }
    try {
      if (isNew) await api.post('employees.php', body)
      else await api.put(`employees.php?id=${value.employee_id}`, body)
      onSaved(`Employee ${f.first_name} ${f.last_name} saved.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card" onSubmit={save}>
      <h3>{isNew ? 'Add employee' : 'Edit employee'}</h3>
      <Notice kind="error" text={error} />

      <label>First name</label>
      <input value={f.first_name} onChange={set('first_name')} />

      <label>Last name</label>
      <input value={f.last_name} onChange={set('last_name')} />

      <label>Email</label>
      <input type="email" value={f.email} onChange={set('email')} />

      <label>{isNew ? 'Password (at least 6 characters)' : 'New password (leave blank to keep the current one)'}</label>
      <input type="password" value={f.password} onChange={set('password')} />

      <label>Role</label>
      <select value={f.role} onChange={set('role')}>
        <option value="employee">Employee</option>
        <option value="supervisor">Supervisor</option>
        <option value="hr">HR</option>
      </select>

      <label>Department</label>
      <input value={f.department} onChange={set('department')} />

      {f.role === 'employee' && (
        <>
          <label>Assigned supervisor</label>
          <select value={f.supervisor_id} onChange={set('supervisor_id')}>
            <option value="">None</option>
            {supervisors.map((s) => (
              <option key={s.employee_id} value={s.employee_id}>
                {s.first_name} {s.last_name}
              </option>
            ))}
          </select>
        </>
      )}

      <div className="actions">
        <button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

export default function Employees() {
  const [employees, setEmployees] = useState(null)
  const [msg, setMsg] = useState({ kind: '', text: '' })
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(() => {
    api.get('employees.php')
      .then(setEmployees)
      .catch((e) => setMsg({ kind: 'error', text: e.message }))
  }, [])

  useEffect(() => { load() }, [load])

  async function remove(emp) {
    if (!window.confirm(`Delete ${emp.first_name} ${emp.last_name}?`)) return
    try {
      await api.del(`employees.php?id=${emp.employee_id}`)
      setMsg({ kind: 'ok', text: 'Employee deleted.' })
    } catch (e) {
      setMsg({ kind: 'error', text: e.message })
    }
    load()
  }

  if (!employees) {
    return msg.text ? <Notice kind={msg.kind} text={msg.text} /> : <div>Loading...</div>
  }

  const supervisors = employees.filter((e) => e.role === 'supervisor')
  const nameOf = (id) => {
    const s = employees.find((e) => String(e.employee_id) === String(id))
    return s ? `${s.first_name} ${s.last_name}` : ''
  }

  const q = search.trim().toLowerCase()
  const filtered = employees.filter((e) =>
    (!role || e.role === role) &&
    (!q ||
      `${e.first_name} ${e.last_name}`.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q)))
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <div>
      <h2>Employees</h2>
      <Notice kind={msg.kind} text={msg.text} />

      <div className="toolbar">
        <input
          placeholder="Search name, email or department"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        />
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }}>
          <option value="">All roles</option>
          <option value="hr">HR</option>
          <option value="supervisor">Supervisor</option>
          <option value="employee">Employee</option>
        </select>
        <button onClick={() => { setMsg({ kind: '', text: '' }); setEditing({}) }}>+ Add employee</button>
      </div>

      {editing && (
        <EmployeeForm
          key={editing.employee_id || 'new'}
          value={editing}
          supervisors={supervisors}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null)
            setMsg({ kind: 'ok', text })
            load()
          }}
        />
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Department</th>
              <th>Supervisor</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan="6">No employees found.</td></tr>
            )}
            {rows.map((e) => (
              <tr key={e.employee_id}>
                <td>{e.first_name} {e.last_name}</td>
                <td>{e.email}</td>
                <td><span className="badge">{e.role}</span></td>
                <td>{e.department}</td>
                <td>{nameOf(e.supervisor_id)}</td>
                <td>
                  <div className="actions" style={{ marginTop: 0 }}>
                    <button onClick={() => { setMsg({ kind: '', text: '' }); setEditing(e) }}>Edit</button>
                    <button onClick={() => remove(e)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pager page={current} pages={pages} onChange={setPage} />
    </div>
  )
}