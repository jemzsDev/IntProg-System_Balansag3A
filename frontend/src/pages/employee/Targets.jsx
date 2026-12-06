import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import Notice from '../../components/Notice'
import Pager from '../../components/Pager'

const PAGE_SIZE = 20

function periodName(periods, id) {
  const p = periods.find((x) => String(x.period_id) === String(id))
  return p ? p.period_name : id
}

function TargetForm({ value, periods, onClose, onSaved }) {
  const isNew = !value.target_id
  const [f, setF] = useState({
    period_id: value.period_id || '',
    target_title: value.target_title || '',
    description: value.description || '',
    success_indicator: value.success_indicator || '',
    target_date: value.target_date || '',
    status: value.status || 'pending',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (isNew) await api.post('targets.php', f)
      else await api.put(`targets.php?id=${value.target_id}`, f)
      onSaved(`Target "${f.target_title}" saved.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card" onSubmit={save}>
      <h3>{isNew ? 'Add target' : 'Edit target'}</h3>
      <Notice kind="error" text={error} />

      <label>Rating period</label>
      {isNew ? (
        <select value={f.period_id} onChange={set('period_id')}>
          <option value="">Select a period</option>
          {periods.filter((p) => p.status === 'open').map((p) => (
            <option key={p.period_id} value={p.period_id}>{p.period_name}</option>
          ))}
        </select>
      ) : (
        <div>{periodName(periods, value.period_id)}</div>
      )}

      <label>Title</label>
      <input value={f.target_title} onChange={set('target_title')} />

      <label>Description (optional)</label>
      <textarea rows="3" value={f.description} onChange={set('description')} />

      <label>Success indicator</label>
      <input value={f.success_indicator} onChange={set('success_indicator')} />

      <label>Target date</label>
      <input type="date" value={f.target_date} onChange={set('target_date')} />

      {!isNew && (
        <>
          <label>Status</label>
          <select value={f.status} onChange={set('status')}>
            <option value="pending">Pending</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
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

export default function Targets() {
  const [targets, setTargets] = useState(null)
  const [periods, setPeriods] = useState([])
  const [msg, setMsg] = useState({ kind: '', text: '' })
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(() => {
    api.get('targets.php')
      .then(setTargets)
      .catch((e) => setMsg({ kind: 'error', text: e.message }))
    api.get('periods.php').then(setPeriods).catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  async function remove(t) {
    if (!window.confirm(`Delete target "${t.target_title}"?`)) return
    try {
      await api.del(`targets.php?id=${t.target_id}`)
      setMsg({ kind: 'ok', text: 'Target deleted.' })
    } catch (e) {
      setMsg({ kind: 'error', text: e.message })
    }
    load()
  }

  if (!targets) {
    return msg.text ? <Notice kind={msg.kind} text={msg.text} /> : <div>Loading...</div>
  }

  const q = search.trim().toLowerCase()
  const filtered = targets.filter((t) =>
    (!status || t.status === status) &&
    (!q || t.target_title.toLowerCase().includes(q) || t.success_indicator.toLowerCase().includes(q)))
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <div>
      <h2>My Targets</h2>
      <Notice kind={msg.kind} text={msg.text} />

      <div className="toolbar">
        <input
          placeholder="Search title or indicator"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In progress</option>
          <option value="completed">Completed</option>
          <option value="rated">Rated</option>
        </select>
        <button onClick={() => { setMsg({ kind: '', text: '' }); setEditing({}) }}>+ Add target</button>
      </div>

      {editing && (
        <TargetForm
          key={editing.target_id || 'new'}
          value={editing}
          periods={periods}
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
              <th>Title</th>
              <th>Period</th>
              <th>Success indicator</th>
              <th>Target date</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan="6">No targets found.</td></tr>
            )}
            {rows.map((t) => (
              <tr key={t.target_id}>
                <td>{t.target_title}</td>
                <td>{periodName(periods, t.period_id)}</td>
                <td>{t.success_indicator}</td>
                <td>{t.target_date}</td>
                <td><span className="badge">{t.status.replace('_', ' ')}</span></td>
                <td>
                  {t.status === 'rated' ? (
                    'Locked'
                  ) : (
                    <div className="actions" style={{ marginTop: 0 }}>
                      <button onClick={() => { setMsg({ kind: '', text: '' }); setEditing(t) }}>Edit</button>
                      <button onClick={() => remove(t)}>Delete</button>
                    </div>
                  )}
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