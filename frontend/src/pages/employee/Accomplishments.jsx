import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import Notice from '../../components/Notice'
import Pager from '../../components/Pager'

const PAGE_SIZE = 20

function AccForm({ value, targets, onClose, onSaved }) {
  const isNew = !value.accomplishment_id
  const [f, setF] = useState({
    target_id: value.target_id || '',
    description: value.description || '',
    accomplishment_date: value.accomplishment_date || '',
    evidence: value.evidence || '',
    status: value.status || 'submitted',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (isNew) await api.post('accomplishments.php', f)
      else await api.put(`accomplishments.php?id=${value.accomplishment_id}`, f)
      onSaved('Accomplishment saved.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card" onSubmit={save}>
      <h3>{isNew ? 'Add accomplishment' : 'Edit accomplishment'}</h3>
      <Notice kind="error" text={error} />

      <label>Target</label>
      {isNew ? (
        <select value={f.target_id} onChange={set('target_id')}>
          <option value="">Select a target</option>
          {targets.filter((t) => t.status !== 'rated').map((t) => (
            <option key={t.target_id} value={t.target_id}>{t.target_title}</option>
          ))}
        </select>
      ) : (
        <div>{value.target_title}</div>
      )}

      <label>Description</label>
      <textarea rows="3" value={f.description} onChange={set('description')} />

      <label>Date</label>
      <input type="date" value={f.accomplishment_date} onChange={set('accomplishment_date')} />

      <label>Evidence (optional, file name or link)</label>
      <input value={f.evidence} onChange={set('evidence')} />

      <label>Status</label>
      <select value={f.status} onChange={set('status')}>
        <option value="draft">Draft</option>
        <option value="submitted">Submitted</option>
      </select>

      <div className="actions">
        <button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

export default function Accomplishments() {
  const [items, setItems] = useState(null)
  const [targets, setTargets] = useState([])
  const [msg, setMsg] = useState({ kind: '', text: '' })
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(() => {
    api.get('accomplishments.php')
      .then(setItems)
      .catch((e) => setMsg({ kind: 'error', text: e.message }))
    api.get('targets.php').then(setTargets).catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  async function remove(a) {
    if (!window.confirm('Delete this accomplishment?')) return
    try {
      await api.del(`accomplishments.php?id=${a.accomplishment_id}`)
      setMsg({ kind: 'ok', text: 'Accomplishment deleted.' })
    } catch (e) {
      setMsg({ kind: 'error', text: e.message })
    }
    load()
  }

  if (!items) {
    return msg.text ? <Notice kind={msg.kind} text={msg.text} /> : <div>Loading...</div>
  }

  const ratedIds = new Set(targets.filter((t) => t.status === 'rated').map((t) => String(t.target_id)))
  const q = search.trim().toLowerCase()
  const filtered = items.filter((a) =>
    (!status || a.status === status) &&
    (!q ||
      a.description.toLowerCase().includes(q) ||
      a.target_title.toLowerCase().includes(q) ||
      (a.evidence || '').toLowerCase().includes(q)))
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <div>
      <h2>My Accomplishments</h2>
      <Notice kind={msg.kind} text={msg.text} />

      <div className="toolbar">
        <input
          placeholder="Search description, target or evidence"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
        </select>
        <button onClick={() => { setMsg({ kind: '', text: '' }); setEditing({}) }}>+ Add accomplishment</button>
      </div>

      {editing && (
        <AccForm
          key={editing.accomplishment_id || 'new'}
          value={editing}
          targets={targets}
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
              <th>Target</th>
              <th>Description</th>
              <th>Date</th>
              <th>Evidence</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan="6">No accomplishments found.</td></tr>
            )}
            {rows.map((a) => (
              <tr key={a.accomplishment_id}>
                <td>{a.target_title}</td>
                <td>{a.description}</td>
                <td>{a.accomplishment_date}</td>
                <td>{a.evidence}</td>
                <td><span className="badge">{a.status}</span></td>
                <td>
                  {ratedIds.has(String(a.target_id)) ? (
                    'Locked'
                  ) : (
                    <div className="actions" style={{ marginTop: 0 }}>
                      <button onClick={() => { setMsg({ kind: '', text: '' }); setEditing(a) }}>Edit</button>
                      <button onClick={() => remove(a)}>Delete</button>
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