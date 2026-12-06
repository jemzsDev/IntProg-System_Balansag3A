import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import Notice from '../../components/Notice'
import Pager from '../../components/Pager'

const PAGE_SIZE = 20
const SCORES = [1, 2, 3, 4, 5]

function RateForm({ target, onClose, onSaved }) {
  const [accs, setAccs] = useState([])
  const [rating, setRating] = useState(null)
  const [f, setF] = useState({ quality: '', efficiency: '', timeliness: '', remarks: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    api.get(`accomplishments.php?target_id=${target.target_id}`)
      .then(setAccs)
      .catch(() => {})
    api.get(`ratings.php?target_id=${target.target_id}`)
      .then((list) => {
        if (list.length > 0) {
          const r = list[0]
          setRating(r)
          setF({
            quality: String(r.quality),
            efficiency: String(r.efficiency),
            timeliness: String(r.timeliness),
            remarks: r.remarks || '',
          })
        }
      })
      .catch(() => {})
  }, [target.target_id])

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const num = (v) => (v === '' ? null : Number(v))
    const body = {
      target_id: target.target_id,
      quality: num(f.quality),
      efficiency: num(f.efficiency),
      timeliness: num(f.timeliness),
      remarks: f.remarks,
    }
    try {
      const res = rating
        ? await api.put(`ratings.php?id=${rating.rating_id}`, body)
        : await api.post('ratings.php', body)
      onSaved(`Rating saved for "${target.target_title}": ${res.final_rating} (${res.adjective}).`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const scoreSelect = (k, label) => (
    <>
      <label>{label}</label>
      <select value={f[k]} onChange={set(k)}>
        <option value="">Select 1 to 5</option>
        {SCORES.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </>
  )

  return (
    <form className="card" onSubmit={save}>
      <h3>{rating ? 'Change rating' : 'Rate target'}: {target.target_title}</h3>
      <p>
        Employee: <strong>{target.first_name} {target.last_name}</strong><br />
        Success indicator: {target.success_indicator}
      </p>

      <strong>Accomplishments</strong>
      {accs.length === 0 ? (
        <p>None recorded yet.</p>
      ) : (
        <ul>
          {accs.map((a) => (
            <li key={a.accomplishment_id}>
              {a.accomplishment_date}: {a.description}
              {a.evidence ? ` (evidence: ${a.evidence})` : ''}
            </li>
          ))}
        </ul>
      )}

      {rating && (
        <p>Current rating: <strong>{rating.final_rating}</strong> ({rating.adjective})</p>
      )}

      <Notice kind="error" text={error} />
      {scoreSelect('quality', 'Quality')}
      {scoreSelect('efficiency', 'Efficiency')}
      {scoreSelect('timeliness', 'Timeliness')}

      <label>Remarks (optional)</label>
      <textarea rows="2" value={f.remarks} onChange={set('remarks')} />

      <p style={{ fontSize: 14 }}>The server calculates the final rating and the adjective when you save.</p>

      <div className="actions">
        <button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save rating'}</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

export default function TeamTargets() {
  const [targets, setTargets] = useState(null)
  const [msg, setMsg] = useState({ kind: '', text: '' })
  const [rating, setRating] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(() => {
    api.get('targets.php')
      .then(setTargets)
      .catch((e) => setMsg({ kind: 'error', text: e.message }))
  }, [])

  useEffect(() => { load() }, [load])

  if (!targets) {
    return msg.text ? <Notice kind={msg.kind} text={msg.text} /> : <div>Loading...</div>
  }

  const q = search.trim().toLowerCase()
  const filtered = targets.filter((t) =>
    (!status || t.status === status) &&
    (!q ||
      `${t.first_name} ${t.last_name}`.toLowerCase().includes(q) ||
      t.target_title.toLowerCase().includes(q)))
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <div>
      <h2>Team Targets</h2>
      <Notice kind={msg.kind} text={msg.text} />

      <div className="toolbar">
        <input
          placeholder="Search employee or target"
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
      </div>

      {rating && (
        <RateForm
          key={rating.target_id}
          target={rating}
          onClose={() => setRating(null)}
          onSaved={(text) => {
            setRating(null)
            setMsg({ kind: 'ok', text })
            load()
          }}
        />
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Target</th>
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
                <td>{t.first_name} {t.last_name}</td>
                <td>{t.target_title}</td>
                <td>{t.success_indicator}</td>
                <td>{t.target_date}</td>
                <td><span className="badge">{t.status.replace('_', ' ')}</span></td>
                <td>
                  <button onClick={() => { setMsg({ kind: '', text: '' }); setRating(t) }}>
                    {t.status === 'rated' ? 'Change rating' : 'Rate'}
                  </button>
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