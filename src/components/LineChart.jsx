import { useRef, useState } from 'react';

const W = 720, H = 280;
const M = { top: 16, right: 20, bottom: 32, left: 40 };

// Single-series SVG line chart with a nearest-point crosshair tooltip.
export default function LineChart({ points, target }) {
  const [hover, setHover] = useState(null);
  const svgRef = useRef(null);
  const iw = W - M.left - M.right;
  const ih = H - M.top - M.bottom;

  const xs = points.map((p) => p.x);
  let x0 = Math.min(...xs), x1 = Math.max(...xs);
  if (x0 === x1) { x0 -= 86400000 * 7; x1 += 86400000 * 7; }
  const sx = (x) => M.left + ((x - x0) / (x1 - x0)) * iw;
  const sy = (y) => M.top + ih - (y / 100) * ih;

  const path = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
  const ticks = [0, 25, 50, 75, 100];
  const xTicks = pickXTicks(points, 6);

  const onMove = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    points.forEach((p, i) => { if (Math.abs(sx(p.x) - mx) < Math.abs(sx(points[best].x) - mx)) best = i; });
    setHover(best);
  };

  const hp = hover !== null ? points[hover] : null;

  return (
    <div className="chart">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Mock exam scores over time, ${points.length} exams, latest ${points[points.length - 1].y}%`}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        onTouchStart={(e) => onMove(e.touches[0])}
        onTouchMove={(e) => onMove(e.touches[0])}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid" x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} />
            <text className="axis" x={M.left - 8} y={sy(t)} dy="0.32em" textAnchor="end">{t}%</text>
          </g>
        ))}
        {xTicks.map((p) => (
          <text key={p.x} className="axis" x={sx(p.x)} y={H - 10} textAnchor="middle">
            {new Date(p.x).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
          </text>
        ))}
        {target > 0 && target <= 100 && (
          <g>
            <line className="target" x1={M.left} x2={W - M.right} y1={sy(target)} y2={sy(target)} />
            <text className="axis target-label" x={M.left + 6} y={sy(target) - 6} textAnchor="start">Target {target}%</text>
          </g>
        )}
        {hp && <line className="crosshair" x1={sx(hp.x)} x2={sx(hp.x)} y1={M.top} y2={M.top + ih} />}
        <path className="line" d={path} />
        {points.map((p, i) => (
          <circle key={i} className={i === hover ? 'pt active' : 'pt'} cx={sx(p.x)} cy={sy(p.y)} r={i === hover ? 6 : 4.5} />
        ))}
        {/* Direct label on the latest point */}
        {hover === null && (() => {
          const p = points[points.length - 1];
          return <text className="value-label" x={sx(p.x)} y={sy(p.y) - 12} textAnchor="middle">{p.y}%</text>;
        })()}
        <rect x={M.left} y={M.top} width={iw} height={ih} fill="transparent" />
      </svg>
      {hp && (
        <div
          className="tooltip"
          style={{
            left: `${(sx(hp.x) / W) * 100}%`,
            top: `${(sy(hp.y) / H) * 100}%`,
            transform: `translate(${sx(hp.x) > W * 0.7 ? '-105%' : '8%'}, -110%)`,
          }}
        >
          {hp.label !== hp.date && <div className="tt-title">{hp.label}</div>}
          <div className="tt-row"><span>{hp.date}</span><strong>{hp.y}%</strong></div>
        </div>
      )}
    </div>
  );
}

function pickXTicks(points, max) {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)]);
}
