import React, { useEffect, useState } from 'react';
import { Clock, Minus, Plus, X } from 'lucide-react';
import {
  CONTEXT_OPTIONS,
  evaluateGlucoseStatus,
  getCurrentTimeStr,
  getTodayDateStr,
  GLUCOSE_CONSTRAINTS,
  type GlucoseContext,
  type GlucoseLog,
  type UserTargetSettings,
} from '../types/glucose';
import type { GlucoseLogInput } from '../hooks/useGlucoseData';

interface GlucoseInputModalProps {
  isOpen: boolean;
  editingLog: GlucoseLog | null;
  defaultDate?: string;
  targets: Omit<UserTargetSettings, 'userId'>;
  saving: boolean;
  onClose: () => void;
  onSubmit: (input: GlucoseLogInput, editId?: string) => Promise<void>;
}

const QUICK_MEMO_CHIPS = ['현미밥', '가벼운 식사', '외식', '산책 30분', '약 복용', '공복 물 1잔'];

function suggestDefaultContext(): GlucoseContext {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 9) return 'fasting';
  if (hour >= 9 && hour < 12) return 'after_meal_2h';
  if (hour >= 12 && hour < 14) return 'before_meal';
  if (hour >= 14 && hour < 18) return 'after_meal_2h';
  if (hour >= 21 || hour < 5) return 'bedtime';
  return 'after_meal_2h';
}

export const GlucoseInputModal: React.FC<GlucoseInputModalProps> = ({
  isOpen,
  editingLog,
  defaultDate,
  targets,
  saving,
  onClose,
  onSubmit,
}) => {
  const [valueStr, setValueStr] = useState('105');
  const [context, setContext] = useState<GlucoseContext>('fasting');
  const [measuredDate, setMeasuredDate] = useState(getTodayDateStr());
  const [measuredTime, setMeasuredTime] = useState(getCurrentTimeStr());
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingLog) {
      setValueStr(String(editingLog.value));
      setContext(editingLog.context);
      setMeasuredDate(editingLog.measuredDate);
      setMeasuredTime(editingLog.measuredTime);
      setNote(editingLog.note);
    } else {
      setValueStr('105');
      setContext(suggestDefaultContext());
      setMeasuredDate(defaultDate || getTodayDateStr());
      setMeasuredTime(getCurrentTimeStr());
      setNote('');
    }
  }, [isOpen, editingLog, defaultDate]);

  if (!isOpen) return null;

  const parsedNum = Number(valueStr);
  const validNum =
    Number.isFinite(parsedNum) &&
    parsedNum >= GLUCOSE_CONSTRAINTS.MIN_VALUE &&
    parsedNum <= GLUCOSE_CONSTRAINTS.MAX_VALUE;
  const status = validNum ? evaluateGlucoseStatus(Math.round(parsedNum), context, targets) : null;

  const adjustValue = (delta: number) => {
    const base = Number.isFinite(parsedNum) && parsedNum > 0 ? Math.round(parsedNum) : 100;
    const next = Math.min(
      GLUCOSE_CONSTRAINTS.MAX_VALUE,
      Math.max(GLUCOSE_CONSTRAINTS.MIN_VALUE, base + delta)
    );
    setValueStr(String(next));
    setFormError(null);
  };

  const handleQuickMemo = (chip: string) => {
    setNote((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.includes(chip)) return trimmed;
      const joined = `${trimmed}, ${chip}`;
      return joined.slice(0, GLUCOSE_CONSTRAINTS.NOTE_MAX_LENGTH);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validNum) {
      setFormError(
        `혈당 수치를 ${GLUCOSE_CONSTRAINTS.MIN_VALUE}~${GLUCOSE_CONSTRAINTS.MAX_VALUE} mg/dL 사이로 입력해 주세요.`
      );
      return;
    }
    try {
      await onSubmit(
        {
          value: Math.round(parsedNum),
          context,
          measuredDate,
          measuredTime,
          note,
        },
        editingLog?.id
      );
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '저장에 실패했습니다. 다시 시도해 주세요.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="glucose-modal-title"
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-slate-100 px-6 pt-3 pb-4">
          <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 id="glucose-modal-title" className="text-lg font-bold text-slate-900">
                {editingLog ? '혈당 기록 수정' : '오늘 혈당 입력'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                측정 수치와 시점을 선택하면 추이 그래프에 바로 반영됩니다
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Numeric Value Entry */}
          <div className="rounded-2xl bg-[#F6F8F7] border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="glucose-value-input" className="text-xs font-semibold text-slate-600">
                혈당 수치 (mg/dL)
              </label>
              {status ? (
                <span className={`text-xs font-semibold ${status.textClass}`}>
                  {status.label} · {status.description}
                </span>
              ) : (
                <span className="text-xs text-slate-500">20 ~ 600 mg/dL</span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 mt-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustValue(-10)}
                  className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-mono font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition"
                >
                  -10
                </button>
                <button
                  type="button"
                  onClick={() => adjustValue(-1)}
                  aria-label="1 감소"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 active:scale-95 transition"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-baseline justify-center gap-1.5 min-w-0">
                <input
                  id="glucose-value-input"
                  type="number"
                  inputMode="numeric"
                  min={GLUCOSE_CONSTRAINTS.MIN_VALUE}
                  max={GLUCOSE_CONSTRAINTS.MAX_VALUE}
                  value={valueStr}
                  onChange={(e) => {
                    setValueStr(e.target.value);
                    setFormError(null);
                  }}
                  className="w-28 text-center text-4xl font-bold font-mono tabular-nums text-slate-900 bg-transparent border-b-2 border-teal-500 focus:outline-none py-1"
                  required
                />
                <span className="text-sm font-medium text-slate-500 shrink-0">mg/dL</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustValue(1)}
                  aria-label="1 증가"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 active:scale-95 transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustValue(10)}
                  className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-mono font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition"
                >
                  +10
                </button>
              </div>
            </div>
          </div>

          {/* Measurement Context */}
          <div>
            <span className="block text-xs font-semibold text-slate-600 mb-2">측정 시점</span>
            <div className="grid grid-cols-3 gap-2">
              {CONTEXT_OPTIONS.map((opt) => {
                const active = context === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setContext(opt.value)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-teal-600 border-teal-600 text-white shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="glucose-date-input" className="block text-xs font-semibold text-slate-600 mb-1.5">
                측정 날짜
              </label>
              <input
                id="glucose-date-input"
                type="date"
                value={measuredDate}
                onChange={(e) => setMeasuredDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="glucose-time-input" className="text-xs font-semibold text-slate-600">
                  측정 시각
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMeasuredDate(getTodayDateStr());
                    setMeasuredTime(getCurrentTimeStr());
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  <Clock className="w-3 h-3" />
                  지금
                </button>
              </div>
              <input
                id="glucose-time-input"
                type="time"
                value={measuredTime}
                onChange={(e) => setMeasuredTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>
          </div>

          {/* Memo */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="glucose-note-input" className="text-xs font-semibold text-slate-600">
                식사 · 활동 메모 (선택)
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {note.length}/{GLUCOSE_CONSTRAINTS.NOTE_MAX_LENGTH}
              </span>
            </div>
            <input
              id="glucose-note-input"
              type="text"
              maxLength={GLUCOSE_CONSTRAINTS.NOTE_MAX_LENGTH}
              placeholder="예: 현미밥 반 공기, 식후 산책 20분"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_MEMO_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleQuickMemo(chip)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[2] min-h-[48px] rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 transition-colors shadow-sm"
            >
              {saving ? '저장 중...' : editingLog ? '수정 완료' : '혈당 저장하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
