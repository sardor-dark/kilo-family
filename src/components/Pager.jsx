export default function Pager({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="pager">
      {page > 1 && <a href="#" onClick={(e) => { e.preventDefault(); onChange(page - 1); }}>← Oldingi</a>}
      <span>{page} / {pages}</span>
      {page < pages && <a href="#" onClick={(e) => { e.preventDefault(); onChange(page + 1); }}>Keyingi →</a>}
    </div>
  );
}
