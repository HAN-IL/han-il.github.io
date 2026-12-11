import React, { useEffect, useState } from 'react';
import { Check, LogOut, Smartphone } from 'lucide-react';
import {
  DEFAULT_TARGETS,
  GLUCOSE_CONSTRAINTS,
  type UserTargetSettings,
} from '../types/glucose';
import { PWAInstallButton } from './PWAInstallBanner';

interface SettingsViewProps {
  targets: Omit<UserTargetSettings, 'userId'>;
  userEmail: string | null;
  saving: boolean;
  onSaveTargets: (next: Omit<UserTargetSettings, 'userId'>) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  targets,
  userEmail,
  saving,
  onSaveTargets,
  onSignOut,
}) => {
  const [fastingMin, setFastingMin] = useState(targets.fastingMin);
  const [fastingMax, setFastingMax] = useState(targets.fastingMax);
  const [postMealMax, setPostMealMax] = useState(targets.postMealMax);
  const [dailyGoalCount, setDailyGoalCount] = useState(targets.dailyGoalCount);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setFastingMin(targets.fastingMin);
    setFastingMax(targets.fastingMax);
    setPostMealMax(targets.postMealMax);
    setDailyGoalCount(targets.dailyGoalCount);
  }, [targets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveTargets({
      fastingMin,
      fastingMax,
      postMealMax,
      dailyGoalCount,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleReset = () => {
    setFastingMin(DEFAULT_TARGETS.fastingMin);
    setFastingMax(DEFAULT_TARGETS.fastingMax);
    setPostMealMax(DEFAULT_TARGETS.postMealMax);
    setDailyGoalCount(DEFAULT_TARGETS.dailyGoalCount);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Target Ranges Form */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">목표 혈당 범위 설정</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          개인 건강 상태나 주치의 권고 기준에 맞춰 정상 범위 기준을 조정하세요
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fasting-min" className="block text-xs font-semibold text-slate-700 mb-1.5">
                공복 하한 (저혈당 기준, mg/dL)
              </label>
              <input
                id="fasting-min"
                type="number"
                min={GLUCOSE_CONSTRAINTS.FASTING_MIN_LOWER}
                max={GLUCOSE_CONSTRAINTS.FASTING_MIN_UPPER}
                value={fastingMin}
                onChange={(e) => setFastingMin(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-[#F6F8F7] font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label htmlFor="fasting-max" className="block text-xs font-semibold text-slate-700 mb-1.5">
                공복 · 식전 목표 상한 (mg/dL)
              </label>
              <input
                id="fasting-max"
                type="number"
                min={GLUCOSE_CONSTRAINTS.FASTING_MAX_LOWER}
                max={GLUCOSE_CONSTRAINTS.FASTING_MAX_UPPER}
                value={fastingMax}
                onChange={(e) => setFastingMax(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-[#F6F8F7] font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="postmeal-max" className="block text-xs font-semibold text-slate-700 mb-1.5">
                식후 목표 상한 (mg/dL)
              </label>
              <input
                id="postmeal-max"
                type="number"
                min={GLUCOSE_CONSTRAINTS.POST_MEAL_MAX_LOWER}
                max={GLUCOSE_CONSTRAINTS.POST_MEAL_MAX_UPPER}
                value={postMealMax}
                onChange={(e) => setPostMealMax(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-[#F6F8F7] font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label htmlFor="daily-goal" className="block text-xs font-semibold text-slate-700 mb-1.5">
                하루 목표 측정 횟수
              </label>
              <input
                id="daily-goal"
                type="number"
                min={GLUCOSE_CONSTRAINTS.DAILY_GOAL_MIN}
                max={GLUCOSE_CONSTRAINTS.DAILY_GOAL_MAX}
                value={dailyGoalCount}
                onChange={(e) => setDailyGoalCount(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-[#F6F8F7] font-mono tabular-nums text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 min-h-[44px]"
            >
              기본값 복원 (70~100 / 140)
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 min-h-[44px]"
            >
              {savedToast ? (
                <>
                  <Check className="w-4 h-4" />
                  저장되었습니다
                </>
              ) : saving ? (
                '저장 중...'
              ) : (
                '목표 기준 저장'
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Mobile Home Screen & Account */}
      <div className="lg:col-span-5 space-y-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <img
              src="/pwa-192x192.png"
              alt="당케어 앱 아이콘"
              className="w-12 h-12 rounded-2xl border border-slate-200 shrink-0"
            />
            <div>
              <h3 className="text-base font-bold text-slate-900">휴대폰 홈 화면 아이콘 설치</h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                스마트폰 바탕화면에 아이콘을 추가하면 브라우저 주소창 없이 일반 앱처럼 바로 열 수 있습니다.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <PWAInstallButton />
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Smartphone className="w-3.5 h-3.5" />
              iPhone · Android 모두 지원
            </span>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900">연결된 계정</h3>
          <p className="text-xs text-slate-500 mt-1">
            {userEmail ? `${userEmail} 계정으로 클라우드 동기화 중` : 'Google 계정으로 로그인됨'}
          </p>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 min-h-[44px]"
          >
            <LogOut className="w-4 h-4" />
            로그아웃
          </button>
        </section>
      </div>
    </div>
  );
};
