import React, { useMemo, useState } from 'react';
import { Plus, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import {
  evaluateGlucoseStatus,
  getContextLabel,
  type GlucoseLog,
  type UserTargetSettings,
} from '../types/glucose';

type PeriodDays = 7 | 14 | 30 | 90;
type ContextFilter = 'all' | 'fasting' | 'after_meal' | 'other';

interface GlucoseTrendChartProps {
  logs: GlucoseLog[];
  targets: Omit<UserTargetSettings, 'userId'>;
  onAddClick?: () => void;
  onSelectLog?: (log: GlucoseLog) => void;
  compact?: boolean;
}

const PERIOD_OPTIONS: { value: PeriodDays; label: string }[] = [
  { value: 7, label: '7일' },
  { value: 14, label: '14일' },
  { value: 30, label: '30일' },
  { value: 90, label: '90일' },
];

const CONTEXT_FILTERS: { value: ContextFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'fasting', label: '공복' },
  { value: 'after_meal', label: '식후' },
  { value: 'other', label: '식전/취침' },
];

function matchesContextFilter(log: GlucoseLog, filter: ContextFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'fasting') return log.context === 'fasting';
  if (filter === 'after_meal') {
    return log.context === 'after_meal_1h' || log.context === 'after_meal_2h';
  }
  return log.context === 'before_meal' || log.context === 'bedtime' || log.context === 'random';
}

export const GlucoseTrendChart: React.FC<GlucoseTrendChartProps> = ({
  logs,
  targets,
  onAddClick,
  onSelectLog,
  compact = false,
}) => {
  const [periodDays, setPeriodDays] = useState<PeriodDays>(14);
  const [contextFilter, setContextFilter] = useState<ContextFilter>('all');
  const [activeLogId, setActiveLogId] = useState<string | null>(null);

  const { filteredLogs, previousPeriodAvg } = useMemo(() => {
    const now = Date.now();
    const startMs = now - periodDays * 24 * 60 * 60 * 1000;
    const prevStartMs = startMs - periodDays * 24 * 60 * 60 * 1000;

    const current = logs
      .filter((l) => l.measuredAtMs >= startMs && matchesContextFilter(l, contextFilter))
      .sort((a, b) => a.measuredAtMs - b.measuredAtMs);

    const prev = logs.filter(
      (l) =>
        l.measuredAtMs >= prevStartMs &&
        l.measuredAtMs < startMs &&
        matchesContextFilter(l, contextFilter)
    );
    const prevAvg =
      prev.length > 0 ? Math.round(prev.reduce((acc, cur) => acc + cur.value, 0) / prev.length) : null;

    return { filteredLogs: current, previousPeriodAvg: prevAvg };
  }, [logs, periodDays, contextFilter]);

  const stats = useMemo(() => {
    if (filteredLogs.length === 0) {
      return null;
    }
    const values = filteredLogs.map((l) => l.value);
    const sum = values.reduce((a, b) => a + b, 0);
    const avg = Math.round(sum / values.length);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const inTargetCount = filteredLogs.filter(
      (l) => evaluateGlucoseStatus(l.value, l.context, targets).level === 'normal'
    ).length;
    const inTargetPct = Math.round((inTargetCount / filteredLogs.length) * 100);

    const fastingLogs = filteredLogs.filter((l) => l.context === 'fasting');
    const postMealLogs = filteredLogs.filter(
      (l) => l.context === 'after_meal_1h' || l.context === 'after_meal_2h'
    );
    const fastingAvg =
      fastingLogs.length > 0
        ? Math.round(fastingLogs.reduce((a, b) => a + b.value, 0) / fastingLogs.length)
        : null;
    const postMealAvg =
      postMealLogs.length > 0
        ? Math.round(postMealLogs.reduce((a, b) => a + b.value, 0) / postMealLogs.length)
        : null;

    const estimatedA1c = ((avg + 46.7) / 28.7).toFixed(1);
    const deltaFromPrev = previousPeriodAvg !== null ? avg - previousPeriodAvg : null;

    return {
      avg,
      min,
      max,
      inTargetCount,
      total: filteredLogs.length,
      inTargetPct,
      fastingAvg,
      postMealAvg,
      estimatedA1c,
      deltaFromPrev,
    };
  }, [filteredLogs, targets, previousPeriodAvg]);

  const activeLog = useMemo(() => {
    if (filteredLogs.length === 0) return null;
    if (activeLogId) {
      const found = filteredLogs.find((l) => l.id === activeLogId);
      if (found) return found;
    }
    return filteredLogs[filteredLogs.length - 1];
  }, [filteredLogs, activeLogId]);

  // Chart geometry
  const width = 720;
  const height = compact ? 250 : 300;
  const padLeft = 46;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const upperBandValue = contextFilter === 'fasting' ? targets.fastingMax : targets.postMealMax;
  const lowerBandValue = targets.fastingMin;

  const { minY, maxY, yTicks } = useMemo(() => {
    const rawMin =
      filteredLogs.length > 0
        ? Math.min(lowerBandValue - 15, ...filteredLogs.map((l) => l.value))
        : 50;
    const rawMax =
      filteredLogs.length > 0
        ? Math.max(upperBandValue + 30, ...filteredLogs.map((l) => l.value))
        : 180;

    const yMin = Math.max(20, Math.floor(rawMin / 20) * 20);
    const yMax = Math.min(620, Math.ceil(rawMax / 20) * 20);
    const span = Math.max(60, yMax - yMin);
    const step = span <= 120 ? 30 : span <= 240 ? 40 : 60;

    const ticks: number[] = [];
    for (let v = yMin; v <= yMax; v += step) {
      ticks.push(v);
    }
    if (ticks[ticks.length - 1] < yMax) {
      ticks.push(yMax);
    }
    return { minY: yMin, maxY: ticks[ticks.length - 1], yTicks: ticks };
  }, [filteredLogs, lowerBandValue, upperBandValue]);

  const nowMs = Date.now();
  const minTimeMs = nowMs - periodDays * 24 * 60 * 60 * 1000;
  const timeSpanMs = Math.max(1, nowMs - minTimeMs);

  const getX = (ms: number) => {
    const clamped = Math.min(nowMs, Math.max(minTimeMs, ms));
    return padLeft + ((clamped - minTimeMs) / timeSpanMs) * plotW;
  };

  const getY = (val: number) => {
    const ratio = (val - minY) / Math.max(1, maxY - minY);
    return padTop + plotH - ratio * plotH;
  };

  const points = useMemo(
    () =>
      filteredLogs.map((log) => ({
        log,
        x: getX(log.measuredAtMs),
        y: getY(log.value),
        status: evaluateGlucoseStatus(log.value, log.context, targets),
      })),
    [filteredLogs, minY, maxY, minTimeMs, nowMs, targets]
  );

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 1
      ? `M ${points[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} ` +
        points.map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') +
        ` L ${points[points.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`
      : '';

  const xTicks = useMemo(() => {
    const count = periodDays === 7 ? 7 : 5;
    const ticks = [];
    for (let i = 0; i < count; i++) {
      const ratio = i / (count - 1);
      const ms = minTimeMs + ratio * timeSpanMs;
      const d = new Date(ms);
      const label = i === count - 1 ? '오늘' : `${d.getMonth() + 1}/${d.getDate()}`;
      ticks.push({ x: padLeft + ratio * plotW, label });
    }
    return ticks;
  }, [periodDays, minTimeMs, timeSpanMs, plotW]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (points.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    let nearest = points[0];
    let minDist = Math.abs(points[0].x - relX);
    for (let i = 1; i < points.length; i++) {
      const dist = Math.abs(points[i].x - relX);
      if (dist < minDist) {
        minDist = dist;
        nearest = points[i];
      }
    }
    setActiveLogId(nearest.log.id);
  };

  const activePoint = activeLog ? points.find((p) => p.log.id === activeLog.id) : null;
  const activeStatus = activeLog
    ? evaluateGlucoseStatus(activeLog.value, activeLog.context, targets)
    : null;

  const bandTopY = getY(Math.min(maxY, upperBandValue));
  const bandBottomY = getY(Math.max(minY, lowerBandValue));

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">혈당 추이 그래프</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            목표 범위({lowerBandValue}~{upperBandValue} mg/dL) 음영과 시간별 변화 추이
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Period Segmented Tabs */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#EEF3F1]">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPeriodDays(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[34px] ${
                  periodDays === opt.value
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Context Filter Tabs */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#EEF3F1]">
            {CONTEXT_FILTERS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setContextFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[34px] ${
                  contextFilter === opt.value
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Selected Point Live Readout Bar */}
      <div className="mt-4 rounded-xl bg-[#F6F8F7] border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 min-h-[52px]">
        {activeLog && activeStatus ? (
          <>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {activeLog.value} <span className="text-xs font-sans font-medium text-slate-500">mg/dL</span>
              </span>
              <span className={`text-xs font-semibold ${activeStatus.textClass}`}>
                {activeStatus.label}
              </span>
              <span className="text-xs text-slate-400" aria-hidden="true">·</span>
              <span className="text-xs font-medium text-slate-700">
                {getContextLabel(activeLog.context)}
              </span>
              <span className="text-xs text-slate-400" aria-hidden="true">·</span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {activeLog.measuredDate} {activeLog.measuredTime}
              </span>
              {activeLog.note && (
                <>
                  <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                  <span className="text-xs text-slate-600 truncate max-w-[220px]">{activeLog.note}</span>
                </>
              )}
            </div>
            {onSelectLog && (
              <button
                type="button"
                onClick={() => onSelectLog(activeLog)}
                className="text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap"
              >
                수정하기
              </button>
            )}
          </>
        ) : (
          <span className="text-xs text-slate-500">
            선택한 기간에 기록된 혈당 수치가 없습니다.
          </span>
        )}
      </div>

      {/* SVG Interactive Chart */}
      <div className="mt-4 relative">
        {filteredLogs.length === 0 ? (
          <div className="h-[220px] rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-center px-4">
            <p className="text-sm font-semibold text-slate-700">
              최근 {periodDays}일 동안 기록된 데이터가 없습니다
            </p>
            <p className="text-xs text-slate-500 mt-1">
              오늘 혈당을 입력하면 변화 추이 그래프가 자동으로 그려집니다
            </p>
            {onAddClick && (
              <button
                type="button"
                onClick={onAddClick}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                혈당 입력하기
              </button>
            )}
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto touch-pan-y select-none overflow-visible"
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerMove}
            role="img"
            aria-label="혈당 변화 추이 그래프"
          >
            <defs>
              <linearGradient id="glucoseAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0D9488" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#0D9488" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Target range shaded band */}
            {bandBottomY > bandTopY && (
              <rect
                x={padLeft}
                y={bandTopY}
                width={plotW}
                height={bandBottomY - bandTopY}
                fill="#10B981"
                fillOpacity="0.08"
                rx="4"
              />
            )}

            {/* Horizontal grid lines & Y axis labels */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={padLeft + plotW}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[11px] font-mono"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Target boundary reference dashed lines */}
            <line
              x1={padLeft}
              y1={bandTopY}
              x2={padLeft + plotW}
              y2={bandTopY}
              stroke="#10B981"
              strokeWidth="1"
              strokeDasharray="4 4"
              strokeOpacity="0.55"
            />
            <line
              x1={padLeft}
              y1={bandBottomY}
              x2={padLeft + plotW}
              y2={bandBottomY}
              stroke="#10B981"
              strokeWidth="1"
              strokeDasharray="4 4"
              strokeOpacity="0.55"
            />

            {/* X axis labels */}
            {xTicks.map((tick, idx) => (
              <text
                key={idx}
                x={tick.x}
                y={height - 10}
                textAnchor={idx === 0 ? 'start' : idx === xTicks.length - 1 ? 'end' : 'middle'}
                className="fill-slate-400 text-[11px] font-mono"
              >
                {tick.label}
              </text>
            ))}

            {/* Area & Trend line */}
            {areaPath && <path d={areaPath} fill="url(#glucoseAreaGrad)" />}
            {points.length > 1 && (
              <polyline
                fill="none"
                stroke="#0D9488"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={polylinePoints}
              />
            )}

            {/* Active vertical crosshair */}
            {activePoint && (
              <line
                x1={activePoint.x}
                y1={padTop}
                x2={activePoint.x}
                y2={padTop + plotH}
                stroke="#0F766E"
                strokeWidth="1"
                strokeDasharray="3 3"
                strokeOpacity="0.6"
              />
            )}

            {/* Data point markers */}
            {points.map((pt) => {
              const isSelected = activePoint?.log.id === pt.log.id;
              return (
                <g
                  key={pt.log.id}
                  onClick={() => setActiveLogId(pt.log.id)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={10}
                      fill={pt.status.dotColor}
                      fillOpacity={0.18}
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 6 : 4.5}
                    fill={pt.status.dotColor}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Legend & Summary KPI Row */}
      <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            정상
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
            주의
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
            높음
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" />
            저혈당
          </span>
        </div>

        {stats && stats.deltaFromPrev !== null && (
          <div className="inline-flex items-center gap-1 font-medium text-slate-700">
            {stats.deltaFromPrev < 0 ? (
              <>
                <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                <span>직전 {periodDays}일 대비 평균 {Math.abs(stats.deltaFromPrev)} mg/dL 낮아짐</span>
              </>
            ) : stats.deltaFromPrev > 0 ? (
              <>
                <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
                <span>직전 {periodDays}일 대비 평균 {stats.deltaFromPrev} mg/dL 높아짐</span>
              </>
            ) : (
              <>
                <Minus className="w-3.5 h-3.5 text-slate-400" />
                <span>직전 {periodDays}일과 평균 동일</span>
              </>
            )}
          </div>
        )}
      </div>

      {stats && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#F6F8F7] p-3.5">
            <p className="text-xs text-slate-500">{periodDays}일 평균</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              {stats.avg} <span className="text-xs font-sans font-normal text-slate-500">mg/dL</span>
            </p>
            <p className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
              추정 당화혈색소 {stats.estimatedA1c}%
            </p>
          </div>

          <div className="rounded-xl bg-[#F6F8F7] p-3.5">
            <p className="text-xs text-slate-500">목표 범위 달성</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-700">
              {stats.inTargetPct}%
            </p>
            <p className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
              {stats.inTargetCount} / {stats.total}회 정상
            </p>
          </div>

          <div className="rounded-xl bg-[#F6F8F7] p-3.5">
            <p className="text-xs text-slate-500">공복 · 식후 평균</p>
            <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              {stats.fastingAvg ?? '—'} <span className="text-slate-400">/</span>{' '}
              {stats.postMealAvg ?? '—'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">공복 / 식후 (mg/dL)</p>
          </div>

          <div className="rounded-xl bg-[#F6F8F7] p-3.5">
            <p className="text-xs text-slate-500">최저 · 최고</p>
            <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              {stats.min} <span className="text-slate-400">~</span> {stats.max}
            </p>
            <p className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
              총 {stats.total}회 측정
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
