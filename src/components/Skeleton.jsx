// Mahsulotlar yuklanguncha ko'rinadigan "yarqiroq" bo'sh kartochkalar
export default function SkeletonGrid({ n = 8 }) {
  return (
    <div className="grid" aria-busy="true">
      {Array.from({ length: n }, (_, i) => (
        <div className="card sk" key={i}>
          <div className="thumb" />
          <div className="sk-line" />
          <div className="sk-line s" />
        </div>
      ))}
    </div>
  );
}
