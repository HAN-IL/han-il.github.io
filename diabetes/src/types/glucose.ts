export type GlucoseContext =
  | 'fasting'
  | 'before_meal'
  | 'after_meal_1h'
  | 'after_meal_2h'
  | 'bedtime'
  | 'random';

export interface GlucoseLog {
  id: string;
  userId: string;
  value: number;
  context: GlucoseContext;
  measuredDate: string; // YYYY-MM-DD
  measuredTime: string; // HH:MM
  measuredAtMs: number;
  note: string;
  createdAtMs?: number;
}

export interface UserTargetSettings {
  userId: string;
  fastingMin: number;
  fastingMax: number;
  postMealMax: number;
  dailyGoalCount: number;
}

export const DEFAULT_TARGETS: Omit<UserTargetSettings, 'userId'> = {
  fastingMin: 70,
  fastingMax: 100,
  postMealMax: 140,
  dailyGoalCount: 2,
};

export const GLUCOSE_CONSTRAINTS = {
  MIN_VALUE: 20,
  MAX_VALUE: 600,
  NOTE_MAX_LENGTH: 200,
  FASTING_MIN_LOWER: 40,
  FASTING_MIN_UPPER: 120,
  FASTING_MAX_LOWER: 80,
  FASTING_MAX_UPPER: 180,
  POST_MEAL_MAX_LOWER: 100,
  POST_MEAL_MAX_UPPER: 250,
  DAILY_GOAL_MIN: 1,
  DAILY_GOAL_MAX: 10,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  TIME_PATTERN: /^\d{2}:\d{2}$/,
} as const;

export const CONTEXT_OPTIONS: {
  value: GlucoseContext;
  label: string;
  shortLabel: string;
  isFastingLike: boolean;
}[] = [
  { value: 'fasting', label: '공복 (아침)', shortLabel: '공복', isFastingLike: true },
  { value: 'before_meal', label: '식전', shortLabel: '식전', isFastingLike: true },
  { value: 'after_meal_1h', label: '식후 1시간', shortLabel: '식후 1h', isFastingLike: false },
  { value: 'after_meal_2h', label: '식후 2시간', shortLabel: '식후 2h', isFastingLike: false },
  { value: 'bedtime', label: '취침 전', shortLabel: '취침 전', isFastingLike: true },
  { value: 'random', label: '수시 측정', shortLabel: '수시', isFastingLike: false },
];

export function getContextLabel(context: GlucoseContext, short = false): string {
  const found = CONTEXT_OPTIONS.find((opt) => opt.value === context);
  if (!found) return '측정';
  return short ? found.shortLabel : found.label;
}

export interface GlucoseStatusResult {
  level: 'low' | 'normal' | 'borderline' | 'high';
  label: string;
  description: string;
  textClass: string;
  dotColor: string;
  surfaceClass: string;
}

export function evaluateGlucoseStatus(
  value: number,
  context: GlucoseContext,
  targets: Omit<UserTargetSettings, 'userId'>
): GlucoseStatusResult {
  const isFastingContext = context === 'fasting' || context === 'before_meal';
  const upperNormal = isFastingContext ? targets.fastingMax : targets.postMealMax;
  const highThreshold = isFastingContext
    ? Math.max(targets.fastingMax + 26, 126)
    : Math.max(targets.postMealMax + 40, 180);

  if (value < targets.fastingMin) {
    return {
      level: 'low',
      label: '저혈당',
      description: `목표 하한(${targets.fastingMin} mg/dL) 미만`,
      textClass: 'text-sky-700',
      dotColor: '#0284C7',
      surfaceClass: 'bg-sky-50 border-sky-200',
    };
  }

  if (value <= upperNormal) {
    return {
      level: 'normal',
      label: '정상',
      description: `${isFastingContext ? '공복' : '식후'} 목표(${targets.fastingMin}~${upperNormal}) 이내`,
      textClass: 'text-emerald-700',
      dotColor: '#059669',
      surfaceClass: 'bg-emerald-50 border-emerald-200',
    };
  }

  if (value <= highThreshold) {
    return {
      level: 'borderline',
      label: '주의',
      description: `목표(${upperNormal} mg/dL)보다 다소 높음`,
      textClass: 'text-amber-700',
      dotColor: '#D97706',
      surfaceClass: 'bg-amber-50 border-amber-200',
    };
  }

  return {
    level: 'high',
    label: '높음',
    description: `관리 주의 수치 (${highThreshold} mg/dL 초과)`,
    textClass: 'text-rose-700',
    dotColor: '#E11D48',
    surfaceClass: 'bg-rose-50 border-rose-200',
  };
}

export function getTodayDateStr(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeStr(date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${mins}`;
}

export function parseLocalDateTimeMs(dateStr: string, timeStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0).getTime();
}

export function formatKoreanDate(dateStr: string): string {
  if (!GLUCOSE_CONSTRAINTS.DATE_PATTERN.test(dateStr)) return dateStr;
  const today = getTodayDateStr();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getTodayDateStr(yesterdayDate);

  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const wd = weekdays[dt.getDay()];

  if (dateStr === today) return `오늘 (${m}월 ${d}일 ${wd})`;
  if (dateStr === yesterday) return `어제 (${m}월 ${d}일 ${wd})`;
  return `${m}월 ${d}일 (${wd})`;
}

export function getRecentDays(count: number): {
  dateStr: string;
  dayNum: number;
  weekday: string;
  isToday: boolean;
}[] {
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const todayStr = getTodayDateStr();
  const result = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = getTodayDateStr(d);
    result.push({
      dateStr,
      dayNum: d.getDate(),
      weekday: weekdays[d.getDay()],
      isToday: dateStr === todayStr,
    });
  }
  return result;
}
