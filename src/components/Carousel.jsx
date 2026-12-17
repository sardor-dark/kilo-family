import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

function SlideLink({ to, children, ...rest }) {
  return to && to.startsWith('/') ? (
    <Link to={to} {...rest}>{children}</Link>
  ) : (
    <a href={to || '#'} {...rest}>{children}</a>
  );
}

// slides: [{ key, title, subtitle, cta, link, style }]
export default function Carousel({ slides }) {
  const [i, setI] = useState(0);
  const n = slides.length;

  useEffect(() => {
    if (n < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % n), 5500);
    return () => clearInterval(t);
  }, [n, i]);

  const go = (k) => setI((k + n) % n);
  if (!n) return null;

  return (
    <section className="carousel">
      {slides.map((s, k) => (
        <SlideLink key={s.key} to={s.link} className={'slide' + (k === i ? ' on' : '')} style={s.style}>
          <div>
            <h2>{s.title}</h2>
            {s.subtitle && <p>{s.subtitle}</p>}
            {s.cta && <span className="btn-white">{s.cta}</span>}
          </div>
        </SlideLink>
      ))}
      {n > 1 && (
        <>
          <button className="arrow prev" type="button" aria-label="Oldingi" onClick={() => go(i - 1)}>‹</button>
          <button className="arrow next" type="button" aria-label="Keyingi" onClick={() => go(i + 1)}>›</button>
          <div className="dots">
            {slides.map((s, k) => (
              <button key={s.key} type="button" className={'dot' + (k === i ? ' on' : '')} aria-label={`Slayd ${k + 1}`} onClick={() => go(k)} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
