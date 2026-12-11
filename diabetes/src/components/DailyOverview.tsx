import React, { useMemo } from 'react';
import { CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import {
  evaluateGlucoseStatus,
  formatKoreanDate,
  getContextLabel,
  getRecentDays,
  getTodayDateStr,
  type GlucoseLog,
  type UserTargetSettings,
} from '../types/glucose';

interface DailyOverviewProps {
  logs: GlucoseLog[];
  selectedDate: string;
  targets: Omit<UserTargetSettings, 'userId'>;
  onSelectDate: (dateStr: string) => void;
  onAddLog: (dateStr?: string) => void;
  onEditLog: (log: GlucoseLog) => void;
  onDeleteLog: (logId: string) => Promise<void>;
}

export const DailyOverview: React.FC<DailyOverviewProps> = ({
  logs,
  selectedDate,
  targets,
  onSelectDate,
  onAddLog,
  onEditLog,
  onDeleteLog,
}) => {
  const recentDays = useMemo(() => getRecentDays(7), []);
  const todayStr = getTodayDateStr();

  const dayLogs = useMemo(
    () =>
      logs
        .filter((l) => l.measuredDate === selectedDate)
        .sort((a, b) => b.measuredAtMs - a.measuredAtMs),
    [logs, selectedDate]
  );

  const countByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of logs) {
      map.set(log.measuredDate, (map.get(log.measuredDate) ?? 0) + 1);
    }
    return map;
  }, [logs]);

  const dayStats = useMemo(() => {
    if (dayLogs.length === 0) return null;
    const avg = Math.round(dayLogs.reduce((a, b) => a + b.value, 0) / dayLogs.length);
    const min = Math.min(...dayLogs.map((l) => l.value));
    const max = Math.max(...dayLogs.map((l) => l.value));
    return { avg, min, max };
  }, [dayLogs]);

  const progressRatio = Math.min(1, dayLogs.length / Math.max(1, targets.dailyGoalCount));
  const ringCircumference = 2 * Math.PI * 18;
  const ringOffset = ringCircumference * (1 - progressRatio);

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
      {/* Header with Daily Progress Ring */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{formatKoreanDate(selectedDate)}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            일일 목표 {targets.dailyGoalCount}회 중{' '}
            <span className="font-mono font-semibold text-teal-700">{dayLogs.length}회</span> 기록
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-11 h-11 flex items-center justify-center shrink-0" aria-label="오늘 측정 달성률">
            <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="4"
              />
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="#0D9488"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-300"
              />
            </svg>
            <span className="absolute text-[11px] font-mono font-bold tabular-nums text-slate-800">
              {dayLogs.length}/{targets.dailyGoalCount}
            </span>
          </div>
        </div>
      </div>

      {/* 7-Day Horizontal Date Scroller */}
      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {recentDays.map((day) => {
          const isSelected = day.dateStr === selectedDate;
          const count = countByDate.get(day.dateStr) ?? 0;
          return (
            <button
              key={day.dateStr}
              type="button"
              onClick={() => onSelectDate(day.dateStr)}
              className={`min-h-[58px] py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 border transition-colors ${
                isSelected
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-[#F6F8F7] border-transparent text-slate-700 hover:border-slate-200'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  isSelected ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {day.isToday ? '오늘' : day.weekday}
              </span>
              <span className="text-sm font-bold font-mono tabular-nums">{day.dayNum}</span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  count > 0
                    ? isSelected
                      ? 'bg-teal-400'
                      : 'bg-teal-600'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Day Summary Strip */}
      {dayStats && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-[#F6F8F7] px-4 py-2.5 text-xs text-slate-600">
          <span>
            하루 평균{' '}
            <strong className="font-mono tabular-nums text-slate-900">{dayStats.avg} mg/dL</strong>
          </span>
          <span className="font-mono tabular-nums">
            {dayStats.min} ~ {dayStats.max} mg/dL
          </span>
        </div>
      )}

      {/* Quick Add CTA */}
      <button
        type="button"
        onClick={() => onAddLog(selectedDate)}
        className="mt-4 w-full min-h-[48px] rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition shadow-xs"
      >
        <Plus className="w-4 h-4" />
        <span>{selectedDate === todayStr ? '오늘 혈당 입력하기' : `${formatKoreanDate(selectedDate)} 기록 추가`}</span>
      </button>

      {/* Day Readings List */}
      <div className="mt-5">
        {dayLogs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 px-4 text-center">
            <p className="text-sm font-medium text-slate-600">
              {selectedDate === todayStr
                ? '아직 오늘 입력된 혈당 기록이 없습니다.'
                : '이 날짜에 입력된 혈당 기록이 없습니다.'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              위 버튼을 눌러 공복 또는 식후 혈당을 가볍게 기록해 보세요.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {dayLogs.map((log) => {
              const status = evaluateGlucoseStatus(log.value, log.context, targets);
              return (
                <div
                  key={log.id}
                  className="py-3.5 flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: status.dotColor }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                          {log.value}
                        </span>
                        <span className="text-xs text-slate-400">mg/dL</span>
                        <span className={`text-xs font-semibold ${status.textClass}`}>
                          {status.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 mt-0.5">
                        <span className="font-medium text-slate-700">
                          {getContextLabel(log.context)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{log.measuredTime}</span>
                        {log.note && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[180px] text-slate-600">{log.note}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditLog(log)}
                      aria-label="수정"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-teal-700 hover:bg-teal-50 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteLog(log.id)}
                      aria-label="삭제"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {dayLogs.length >= targets.dailyGoalCount && (
          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>일일 목표 측정 횟수를 달성했습니다.</span>
          </div>
        )}
      </div>
    </section>
  );
};
