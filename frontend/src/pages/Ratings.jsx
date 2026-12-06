import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import Notice from '../components/Notice'
import Pager from '../components/Pager'

const PAGE_SIZE = 20
const ADJECTIVES = ['Outstanding', 'Very Satisfactory', 'Satisfactory', 'Unsatisfactory', 'Poor']

export default function Ratings({ title }) {
  const [items, setItems] = useState(null)
  const [msg, setMsg] = useState({ kind: '', text: '' })
  const [search, setSearch] = useState('')
  const [adj, setAdj] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(() => {
    api.get('ratings.php')
      .then(setItems)
      .catch((e) => setMsg({ kind: 'error', text: e.message }))
  }, [])

  useEffect(() => { load() }, [load])

  if (!items) {
    return msg.text ? <Notice kind={msg.kind} text={msg.text} /> : <div>Loading...</div>
  }

  const q = search.trim().toLowerCase()
  const filtered = items.filter((r) =>
    (!adj || r.adjective === adj) &&
    (!q ||
      `${r.first_name} ${r.last_name}`.toLowerCase().includes(q) ||
      r.target_title.toLowerCase().includes(q)))
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <div>
      <h2>{title}</h2>
      <div className="toolbar">
        <input
          placeholder="Search employee or target"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        />
        <select value={adj} onChange={(e) => { setAdj(e.target.value); setPage(1) }}>
          <option value="">All ratings</option>
          {ADJECTIVES.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Target</th>
              <th>Quality</th>
              <th>Efficiency</th>
              <th>Timeliness</th>
              <th>Final</th>
              <th>Rating</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan="8">No ratings found.</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.rating_id}>
                <td>{r.first_name} {r.last_name}</td>
                <td>{r.target_title}</td>
                <td>{r.quality}</td>
                <td>{r.efficiency}</td>
                <td>{r.timeliness}</td>
                <td><strong>{r.final_rating}</strong></td>
                <td><span className="badge">{r.adjective}</span></td>
                <td>{r.remarks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pager page={current} pages={pages} onChange={setPage} />
    </div>
  )
}