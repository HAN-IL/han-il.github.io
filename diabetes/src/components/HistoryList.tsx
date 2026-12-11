import React, { useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import {
  CONTEXT_OPTIONS,
  evaluateGlucoseStatus,
  formatKoreanDate,
  getContextLabel,
  type GlucoseContext,
  type GlucoseLog,
  type UserTargetSettings,
} from '../types/glucose';

interface HistoryListProps {
  logs: GlucoseLog[];
  targets: Omit<UserTargetSettings, 'userId'>;
  onAddLog: () => void;
  onEditLog: (log: GlucoseLog) => void;
  onDeleteLog: (logId: string) => Promise<void>;
}

export const HistoryList: React.FC<HistoryListProps> = ({
  logs,
  targets,
  onAddLog,
  onEditLog,
  onDeleteLog,
}) => {
  const [searchText, setSearchText] = useState('');
  const [contextFilter, setContextFilter] = useState<'all' | GlucoseContext>('all');

  const filtered = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return logs.filter((log) => {
      if (contextFilter !== 'all' && log.context !== contextFilter) return false;
      if (!query) return true;
      return (
        log.note.toLowerCase().includes(query) ||
        log.measuredDate.includes(query) ||
        String(log.value).includes(query) ||
        getContextLabel(log.context).toLowerCase().includes(query)
      );
    });
  }, [logs, searchText, contextFilter]);

  const groupedByDate = useMemo(() => {
    const groups: { date: string; items: GlucoseLog[] }[] = [];
    for (const log of filtered) {
      const last = groups[groups.length - 1];
      if (last && last.date === log.measuredDate) {
        last.items.push(log);
      } else {
        groups.push({ date: log.measuredDate, items: [log] });
      }
    }
    return groups;
  }, [filtered]);

  const handleExportCSV = () => {
    if (filtered.length === 0) return;
    const headers = ['날짜', '시간', '측정시점', '혈당(mg/dL)', '상태', '메모'];
    const rows = filtered.map((l) => {
      const status = evaluateGlucoseStatus(l.value, l.context, targets).label;
      const escapedNote = `"${l.note.replace(/"/g, '""')}"`;
      return [
        l.measuredDate,
        l.measuredTime,
        getContextLabel(l.context),
        String(l.value),
        status,
        escapedNote,
      ].join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blood-glucose-records-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">전체 혈당 기록</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            총 <span className="font-mono font-semibold text-slate-700">{filtered.length}건</span>의 기록을 날짜별로 확인합니다
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 min-h-[42px] whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            CSV 내보내기
          </button>
          <button
            type="button"
            onClick={onAddLog}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 min-h-[42px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            새 기록
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mt-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="메모, 날짜(YYYY-MM-DD), 수치 검색..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 bg-[#F6F8F7] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <select
          value={contextFilter}
          onChange={(e) => setContextFilter(e.target.value as 'all' | GlucoseContext)}
          aria-label="측정 시점 필터"
          className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-[#F6F8F7] text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          <option value="all">모든 시점</option>
          {CONTEXT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Grouped History List */}
      <div className="mt-6 space-y-6">
        {groupedByDate.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-12 px-4 text-center">
            <p className="text-sm font-medium text-slate-600">표시할 혈당 기록이 없습니다.</p>
            <p className="text-xs text-slate-400 mt-1">
              검색 조건을 바꾸거나 새로운 혈당 수치를 입력해 주세요.
            </p>
          </div>
        ) : (
          groupedByDate.map((group) => {
            const avg = Math.round(
              group.items.reduce((acc, item) => acc + item.value, 0) / group.items.length
            );
            return (
              <div key={group.date}>
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <h3 className="text-xs font-bold text-slate-700">
                    {formatKoreanDate(group.date)}
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {group.items.length}회 · 평균 {avg} mg/dL
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {group.items.map((log) => {
                    const status = evaluateGlucoseStatus(log.value, log.context, targets);
                    return (
                      <div
                        key={log.id}
                        className="py-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: status.dotColor }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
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
                                  <span className="text-slate-600">{log.note}</span>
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
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
