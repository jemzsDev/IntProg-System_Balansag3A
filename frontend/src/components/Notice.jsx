export default function Notice({ kind, text }) {
  if (!text) return null
  const colors = kind === 'error'
    ? { background: '#fee2e2', color: '#991b1b' }
    : { background: '#dcfce7', color: '#166534' }
  return (
    <div style={{ ...colors, padding: '10px 14px', borderRadius: 6, margin: '12px 0' }}>
      {text}
    </div>
  )
}