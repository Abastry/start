import { useLayoutEffect, useRef, useState } from 'react';
import { MONTHS_SHORT_DE, formatCompactEUR, formatEUR, formatPercent } from '../format';

function useContainerWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

export function DonutChart({
  data,
  centerLabel,
  centerValue,
}: {
  data: { id: string; label: string; color: string; emoji: string; value: number; share: number }[];
  centerLabel: string;
  centerValue: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = 70;
  const stroke = 26;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const activeEntry = data.find((d) => d.id === active);

  return (
    <div className="donut-wrap">
      <div className="donut">
        <svg viewBox="0 0 180 180" role="img" aria-label={`${centerLabel}: ${centerValue}`}>
          <circle cx="90" cy="90" r={radius} fill="none" stroke="var(--line-soft)" strokeWidth={stroke} />
          {total > 0 &&
            data.map((entry) => {
              const fraction = entry.value / total;
              const dash = fraction * circumference;
              const dashOffset = -offset * circumference;
              offset += fraction;
              const isActive = active === entry.id;
              return (
                <circle
                  key={entry.id}
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke={entry.color}
                  strokeWidth={isActive ? stroke + 6 : stroke}
                  strokeDasharray={`${Math.max(dash - 1.5, 0)} ${circumference - Math.max(dash - 1.5, 0)}`}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 90 90)"
                  className="donut-slice"
                  tabIndex={0}
                  role="button"
                  aria-label={`${entry.label}: ${formatEUR(entry.value, false)} pro Jahr, ${formatPercent(entry.share * 100)}`}
                  onMouseEnter={() => setActive(entry.id)}
                  onMouseLeave={() => setActive((cur) => (cur === entry.id ? null : cur))}
                  onFocus={() => setActive(entry.id)}
                  onBlur={() => setActive((cur) => (cur === entry.id ? null : cur))}
                />
              );
            })}
        </svg>
        <div className="donut-center" aria-hidden="true">
          {activeEntry ? (
            <>
              <span className="donut-center-label">{activeEntry.label}</span>
              <strong className="donut-center-value">{formatPercent(activeEntry.share * 100)}</strong>
              <span className="donut-center-sub">{formatEUR(activeEntry.value, false)} / Jahr</span>
            </>
          ) : (
            <>
              <span className="donut-center-label">{centerLabel}</span>
              <strong className="donut-center-value">{centerValue}</strong>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function PillBars({
  data,
}: {
  data: { id: string; label: string; color: string; yearly: number; monthly: number; share: number; emoji: string }[];
}) {
  const max = Math.max(...data.map((d) => d.yearly), 1);
  return (
    <ul className="pill-bars">
      {data.map((entry) => (
        <li key={entry.id} className="pill-bar-row">
          <div className="pill-bar-meta">
            <span className="pill-bar-name">
              <span aria-hidden="true">{entry.emoji}</span> {entry.label}
            </span>
            <span className="pill-bar-value">
              <strong>{formatEUR(entry.monthly)}</strong> / Monat
              <small>
                {formatEUR(entry.yearly)} / Jahr · {formatPercent(entry.share * 100)}
              </small>
            </span>
          </div>
          <div className="pill-bar-track" aria-hidden="true">
            <div
              className="pill-bar-fill"
              style={{ width: `${Math.max((entry.yearly / max) * 100, 2)}%`, backgroundColor: entry.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function YearBars({ monthlyTotals }: { monthlyTotals: number[] }) {
  const max = Math.max(...monthlyTotals, 1);
  return (
    <div className="year-bars" role="img" aria-label="Monatliche Ausgaben im Jahresverlauf">
      {monthlyTotals.map((value, index) => {
        const height = value > 0 ? Math.max((value / max) * 100, 3) : 0;
        return (
          <div key={index} className="year-bar-col" title={`${MONTHS_SHORT_DE[index]}: ${formatEUR(value)}`}>
            <span className="year-bar-value">{value > 0 ? formatCompactEUR(value) : '–'}</span>
            <div className="year-bar-track">
              <div className="year-bar-fill" style={{ height: `${height}%` }} />
            </div>
            <span className="year-bar-label">{MONTHS_SHORT_DE[index]}</span>
          </div>
        );
      })}
    </div>
  );
}

export interface ForecastPoint {
  year: number;
  month: number;
  total: number;
  cumulative: number;
}

export function ForecastChart({ data }: { data: ForecastPoint[] }) {
  const { ref, width } = useContainerWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 220;
  const pad = { top: 16, right: 16, bottom: 30, left: 52 };
  const innerW = Math.max(width - pad.left - pad.right, 10);
  const innerH = height - pad.top - pad.bottom;
  const maxValue = Math.max(...data.map((d) => d.total), 1);
  const niceMax = Math.ceil(maxValue / 100) * 100 || 100;
  const stepX = data.length > 1 ? innerW / (data.length - 1) : 0;
  const x = (i: number) => pad.left + i * stepX;
  const y = (v: number) => pad.top + innerH - (v / niceMax) * innerH;
  const linePath = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.total).toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${x(data.length - 1).toFixed(1)},${(pad.top + innerH).toFixed(1)} L${x(0).toFixed(1)},${(pad.top + innerH).toFixed(1)} Z`;
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => niceMax * t);
  const labelEvery = data.length > 10 ? Math.ceil(data.length / 8) : data.length > 6 ? 2 : 1;
  const hovered = hover !== null ? data[hover] : null;

  return (
    <div className="forecast" ref={ref}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          className="forecast-svg"
          role="img"
          aria-label="Vorschau der monatlichen Zahlungen der nächsten Monate"
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="forecastFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2f6b4f" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2f6b4f" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {gridLines.map((value) => (
            <g key={value}>
              <line x1={pad.left} x2={width - pad.right} y1={y(value)} y2={y(value)} stroke="var(--line-soft)" strokeDasharray={value === 0 ? undefined : '3 4'} />
              <text x={pad.left - 8} y={y(value) + 4} textAnchor="end" className="forecast-axis-label">
                {formatCompactEUR(value)}
              </text>
            </g>
          ))}
          <path d={areaPath} fill="url(#forecastFill)" />
          <path d={linePath} fill="none" stroke="#2f6b4f" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          {data.map((d, i) => (
            <g key={`${d.year}-${d.month}`}>
              {(i % labelEvery === 0 || i === data.length - 1) && (
                <text x={x(i)} y={height - 8} textAnchor="middle" className="forecast-axis-label">
                  {MONTHS_SHORT_DE[d.month - 1]}
                  {d.month === 1 || i === 0 ? ` ${String(d.year).slice(2)}` : ''}
                </text>
              )}
              <circle
                cx={x(i)}
                cy={y(d.total)}
                r={hover === i ? 5.5 : 3.5}
                fill={hover === i ? '#1f3b2c' : '#fbfaf6'}
                stroke="#2f6b4f"
                strokeWidth={2}
              />
              <rect
                x={x(i) - stepX / 2}
                y={pad.top}
                width={Math.max(stepX, 16)}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onTouchStart={() => setHover(i)}
              />
            </g>
          ))}
        </svg>
      )}
      {hovered && (
        <div
          className="forecast-tooltip"
          style={{
            left: `${Math.min(Math.max(((hover as number) / Math.max(data.length - 1, 1)) * 100, 12), 84)}%`,
          }}
        >
          <span>
            {MONTHS_SHORT_DE[hovered.month - 1]} {hovered.year}
          </span>
          <strong>{formatEUR(hovered.total)}</strong>
          <small>Gesamt seit Beginn: {formatEUR(hovered.cumulative)}</small>
        </div>
      )}
    </div>
  );
}
