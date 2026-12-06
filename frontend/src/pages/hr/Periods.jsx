import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import Notice from '../../components/Notice'

function PeriodForm({ value, onClose, onSaved }) {
  const isNew = !value.period_id
  const [f, setF] = useState({
    period_name: value.period_name || '',
    start_date: value.start_date || '',
    end_date: value.end_date || '',
    status: value.status || 'open',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (isNew) await api.post('periods.php', f)
      else await api.put(`periods.php?id=${value.period_id}`, f)
      onSaved(`Rating period "${f.period_name}" saved.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card" onSubmit={save}>
      <h3>{isNew ? 'Add rating period' : 'Edit rating period'}</h3>
      <Notice kind="error" text={error} />

      <label>Name</label>
      <input value={f.period_name} onChange={set('period_name')} />

      <label>Start date</label>
      <input type="date" value={f.start_date} onChange={set('start_date')} />

      <label>End date</label>
      <input type="date" value={f.end_date} onChange={set('end_date')} />

      <label>Status</label>
      <select value={f.status} onChange={set('status')}>
        <option value="open">Open</option>
        <option value="closed">Closed</option>
      </select>

      <div className="actions">
        <button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

export default function Periods() {
  const [periods, setPeriods] = useState(null)
  const [msg, setMsg] = useState({ kind: '', text: '' })
  const [editing, setEditing] = useState(null)

  const load = useCallback(() => {
    api.get('periods.php')
      .then(setPeriods)
      .catch((e) => setMsg({ kind: 'error', text: e.message }))
  }, [])

  useEffect(() => { load() }, [load])

  async function toggle(p) {
    const next = p.status === 'open' ? 'closed' : 'open'
    try {
      await api.put(`periods.php?id=${p.period_id}`, { status: next })
      setMsg({ kind: 'ok', text: `"${p.period_name}" is now ${next}.` })
    } catch (e) {
      setMsg({ kind: 'error', text: e.message })
    }
    load()
  }

  if (!periods) {
    return msg.text ? <Notice kind={msg.kind} text={msg.text} /> : <div>Loading...</div>
  }

  return (
    <div>
      <h2>Rating Periods</h2>
      <Notice kind={msg.kind} text={msg.text} />

      <div className="toolbar">
        <button onClick={() => { setMsg({ kind: '', text: '' }); setEditing({}) }}>+ Add period</button>
      </div>

      {editing && (
        <PeriodForm
          key={editing.period_id || 'new'}
          value={editing}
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
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {periods.length === 0 && (
              <tr><td colSpan="5">No rating periods yet.</td></tr>
            )}
            {periods.map((p) => (
              <tr key={p.period_id}>
                <td>{p.period_name}</td>
                <td>{p.start_date}</td>
                <td>{p.end_date}</td>
                <td><span className="badge">{p.status}</span></td>
                <td>
                  <div className="actions" style={{ marginTop: 0 }}>
                    <button onClick={() => { setMsg({ kind: '', text: '' }); setEditing(p) }}>Edit</button>
                    <button onClick={() => toggle(p)}>{p.status === 'open' ? 'Close' : 'Open'}</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}