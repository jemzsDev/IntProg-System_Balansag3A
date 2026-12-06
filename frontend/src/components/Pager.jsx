export default function Pager({ page, pages, onChange }) {
  if (pages <= 1) return null
  return (
    <div className="toolbar" style={{ justifyContent: 'center' }}>
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  )
}