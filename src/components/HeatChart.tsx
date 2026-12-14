import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { formatDeg, formatHour, formatTemp, formatTick } from '../lib/format';
import { hourlyLoad } from '../lib/planner';
import type { Exposure, Units, WeatherDay } from '../lib/types';

interface Props {
  day: WeatherDay;
  exposure: Exposure;
  limit: number;
  shift: { start: number; end: number };
  selected: number;
  onSelect: (hour: number) => void;
  units: Units;
}

interface Pad {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export default function HeatChart({ day, exposure, limit, shift, selected, onSelect, units }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const update = () => setWidth(Math.max(280, Math.round(host.clientWidth)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const compact = width < 540;
  const W = width;
  const H = compact ? 208 : 252;
  const pad: Pad = compact
    ? { top: 32, right: 52, bottom: 26, left: 30 }
    : { top: 26, right: 66, bottom: 32, left: 40 };

  const model = useMemo(() => {
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const series = hourlyLoad(day, exposure);
    const values = series.map((point) => point.wbgt);
    const low = Math.min(...values, limit - 2);
    const high = Math.max(...values, limit + 1);
    const yMin = Math.floor((low - 0.5) / 5) * 5;
    const yMax = Math.max(yMin + 10, Math.ceil((high + 0.5) / 5) * 5);
    const x = (hour: number) => pad.left + (hour / 23) * plotW;
    const y = (value: number) => pad.top + plotH - ((value - yMin) / (yMax - yMin || 1)) * plotH;
    const points = series.map((point) => ({ x: x(point.hour), y: y(point.wbgt) }));
    const path = smoothPath(points);
    const area = `${path} L ${x(23).toFixed(2)} ${(pad.top + plotH).toFixed(2)} L ${x(0).toFixed(2)} ${(pad.top + plotH).toFixed(2)} Z`;
    const ticks: number[] = [];
    const step = units === 'f' ? 10 / 1.8 : 5;
    for (let tick = Math.ceil(yMin / step) * step; tick <= yMax + 1e-6; tick += step) ticks.push(tick);
    const hourTicks = compact ? [0, 8, 16, 23] : [0, 6, 12, 18, 23];
    return { series, points, path, area, x, y, yMin, yMax, ticks, hourTicks, plotW, plotH };
  }, [day, exposure, limit, W, H, pad.left, pad.right, pad.top, pad.bottom, compact, units]);

  const selectedPoint = model.series.find((point) => point.hour === selected) ?? model.series[0];
  const selectedX = model.x(selectedPoint.hour);
  const selectedY = model.y(selectedPoint.wbgt);
  const labelX = Math.min(W - pad.right - 54, Math.max(pad.left + 54, selectedX));
  const label = `${formatDeg(selectedPoint.wbgt, units)} · ${String(selectedPoint.hour).padStart(2, '0')}:00`;

  function handlePointer(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const local = ((event.clientX - rect.left) / rect.width) * W;
    const hour = Math.round(((local - pad.left) / model.plotW) * 23);
    onSelect(Math.max(0, Math.min(23, hour)));
  }

  function handleKey(event: React.KeyboardEvent<SVGSVGElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      onSelect(Math.max(0, selected - 1));
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      onSelect(Math.min(23, selected + 1));
    } else if (event.key === 'Home') {
      event.preventDefault();
      onSelect(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      onSelect(23);
    }
  }

  return (
    <div className="chart-wrap" ref={hostRef}>
      <svg
        className="chart"
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="slider"
        tabIndex={0}
        aria-label="Hour of day"
        aria-valuemin={0}
        aria-valuemax={23}
        aria-valuenow={selectedPoint.hour}
        aria-valuetext={`${formatHour(selectedPoint.hour)}. ${formatTemp(selectedPoint.wbgt, units)} WBGT.`}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onKeyDown={handleKey}
      >
        <defs>
          <linearGradient id="heat-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e0491c" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#e0491c" stopOpacity="0.02" />
          </linearGradient>
          <pattern
            id="over-hatch"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="7" stroke="#b3301f" strokeWidth="2" />
          </pattern>
          <clipPath id="above-limit">
            <rect x="0" y="0" width={W} height={Math.max(0, model.y(limit))} />
          </clipPath>
        </defs>

        {/* shift window */}
        <rect
          x={model.x(shift.start)}
          y={pad.top}
          width={Math.max(2, model.x(shift.end) - model.x(shift.start))}
          height={model.plotH}
          fill="rgba(243,195,59,0.16)"
        />

        {/* heat area */}
        <path d={model.area} fill="url(#heat-fill)" />
        <g clipPath="url(#above-limit)">
          <path d={model.area} fill="url(#over-hatch)" opacity="0.34" />
        </g>
        <path d={model.path} fill="none" stroke="#17150f" strokeWidth="2.5" strokeLinecap="round" />

        {/* grid and axes */}
        {model.ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={pad.left}
              x2={W - pad.right}
              y1={model.y(tick)}
              y2={model.y(tick)}
              stroke="rgba(23,21,15,0.12)"
            />
            <text className="chart-tick" x={pad.left - 8} y={model.y(tick) + 4} textAnchor="end">
              {formatTick(tick, units)}
            </text>
          </g>
        ))}
        {model.hourTicks.map((hour) => (
          <text key={hour} className="chart-tick" x={model.x(hour)} y={H - 9} textAnchor="middle">
            {String(hour).padStart(2, '0')}:00
          </text>
        ))}

        {/* limit */}
        <line
          x1={pad.left}
          x2={W - pad.right}
          y1={model.y(limit)}
          y2={model.y(limit)}
          stroke="#b3301f"
          strokeDasharray="5 5"
          strokeWidth="1.5"
        />
        <g transform={`translate(${W - pad.right + 6}, ${model.y(limit) - 10})`}>
          <rect width="46" height="20" fill="#f7f2e7" stroke="#b3301f" />
          <text className="chart-limit" x="23" y="14" textAnchor="middle">
            {formatDeg(limit, units)}
          </text>
        </g>
        <text className="chart-limit-caption" x={W - pad.right + 6} y={model.y(limit) + 24}>
          LIMIT
        </text>

        {/* selected hour */}
        <line
          x1={selectedX}
          x2={selectedX}
          y1={pad.top}
          y2={pad.top + model.plotH}
          stroke="rgba(23,21,15,0.4)"
          strokeDasharray="3 4"
        />
        <circle cx={selectedX} cy={selectedY} r="9" fill="rgba(224,73,28,0.16)" />
        <circle cx={selectedX} cy={selectedY} r="4.5" fill="#f7f2e7" stroke="#e0491c" strokeWidth="2.5" />
        <text className="chart-selected" x={labelX} y={pad.top - 12} textAnchor="middle">
          {label}
        </text>
      </svg>
    </div>
  );
}
