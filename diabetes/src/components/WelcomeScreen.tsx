import React from 'react';
import { Activity, CalendarCheck, Smartphone } from 'lucide-react';
import { DEFAULT_TARGETS, type GlucoseLog } from '../types/glucose';
import { GlucoseTrendChart } from './GlucoseTrendChart';
import { PWAInstallButton } from './PWAInstallBanner';

interface WelcomeScreenProps {
  signingIn: boolean;
  authError: string | null;
  onSignIn: () => Promise<void>;
}

function buildPreviewLogs(): GlucoseLog[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const samples: { dayOffset: number; hour: number; value: number; context: GlucoseLog['context']; note: string }[] = [
    { dayOffset: 6, hour: 7, value: 96, context: 'fasting', note: '아침 공복' },
    { dayOffset: 6, hour: 13, value: 134, context: 'after_meal_2h', note: '현미밥, 된장찌개' },
    { dayOffset: 5, hour: 7, value: 99, context: 'fasting', note: '' },
    { dayOffset: 5, hour: 19, value: 146, context: 'after_meal_2h', note: '외식 후 산책 20분' },
    { dayOffset: 4, hour: 7, value: 94, context: 'fasting', note: '컨디션 좋음' },
    { dayOffset: 4, hour: 13, value: 128, context: 'after_meal_2h', note: '샐러드, 닭가슴살' },
    { dayOffset: 3, hour: 7, value: 92, context: 'fasting', note: '' },
    { dayOffset: 2, hour: 7, value: 95, context: 'fasting', note: '' },
    { dayOffset: 2, hour: 20, value: 132, context: 'after_meal_2h', note: '가벼운 저녁' },
    { dayOffset: 1, hour: 7, value: 91, context: 'fasting', note: '아침 공복' },
    { dayOffset: 1, hour: 13, value: 124, context: 'after_meal_2h', note: '식후 걷기' },
    { dayOffset: 0, hour: 7, value: 90, context: 'fasting', note: '오늘 아침 공복' },
  ];

  return samples.map((s, idx) => {
    const dt = new Date(now - s.dayOffset * dayMs);
    dt.setHours(s.hour, 30, 0, 0);
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    const hh = String(dt.getHours()).padStart(2, '0');
    return {
      id: `preview-${idx}`,
      userId: 'preview',
      value: s.value,
      context: s.context,
      measuredDate: `${yyyy}-${mm}-${dd}`,
      measuredTime: `${hh}:30`,
      measuredAtMs: dt.getTime(),
      note: s.note,
    };
  });
}

const PREVIEW_LOGS = buildPreviewLogs();

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  signingIn,
  authError,
  onSignIn,
}) => {
  return (
    <div className="min-h-screen bg-[#F6F8F7] text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F6F8F7]/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            당케어
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#preview" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              추이 그래프
            </a>
            <a href="#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              주요 기능
            </a>
            <a href="#install" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              홈 화면 설치
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => void onSignIn()}
              disabled={signingIn}
              className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs sm:text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
            >
              {signingIn ? '로그인 중...' : 'Google로 시작하기'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-xs font-semibold text-teal-700">
              매일 기록 · 변화 추이 · 모바일 홈 화면 앱
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-[1.2] text-balance">
              매일의 혈당 수치를 간편하게 기록하고, 흐름을 한눈에 확인하세요
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              공복부터 식후 2시간까지 몇 번의 터치만으로 빠르게 입력할 수 있습니다.
              기간별 추이 그래프와 목표 범위 달성률을 확인하고, 휴대폰 홈 화면에 아이콘을 추가해 언제든 열어보세요.
            </p>

            {authError && (
              <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
                {authError}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void onSignIn()}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 transition-colors shadow-xs min-h-[48px]"
              >
                {signingIn ? '로그인 중...' : 'Google 계정으로 시작하기'}
              </button>
              <PWAInstallButton />
            </div>

            <p className="mt-3 text-xs text-slate-500">
              기록은 내 계정에 안전하게 보관되어 PC와 스마트폰 어디서나 이어볼 수 있습니다.
            </p>
          </div>

          <div id="preview" className="lg:col-span-7 flex flex-col justify-center">
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500 px-1">
              <span>예시 데이터 미리보기</span>
              <span>그래프 점을 터치하면 상세 수치를 볼 수 있습니다</span>
            </div>
            <GlucoseTrendChart logs={PREVIEW_LOGS} targets={DEFAULT_TARGETS} compact />
          </div>
        </section>

        {/* Feature Highlights */}
        <section id="features" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">1. 매일 빠른 혈당 입력</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              공복·식전·식후·취침 전 시점 선택과 +/- 조절 버튼으로 스마트폰에서도 10초 만에 일일 혈당을 기록합니다.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">2. 한눈에 보는 추이 그래프</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              7일, 14일, 30일, 90일 단위로 변화 흐름과 정상 목표 범위 달성률, 공복/식후 평균을 즉시 비교할 수 있습니다.
            </p>
          </div>

          <div id="install" className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">3. 휴대폰 아이콘으로 바로 실행</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              홈 화면에 앱 아이콘을 설치하면 브라우저를 열지 않고도 아이콘을 눌러 바로 혈당을 입력하고 확인할 수 있습니다.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};
