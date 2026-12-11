import React, { useMemo, useState } from 'react';
import {
  Activity,
  CalendarDays,
  ListChecks,
  Plus,
  Settings,
} from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import { useGlucoseData, type GlucoseLogInput } from './hooks/useGlucoseData';
import {
  evaluateGlucoseStatus,
  getContextLabel,
  getTodayDateStr,
  type GlucoseLog,
} from './types/glucose';
import { DailyOverview } from './components/DailyOverview';
import { GlucoseInputModal } from './components/GlucoseInputModal';
import { GlucoseTrendChart } from './components/GlucoseTrendChart';
import { HistoryList } from './components/HistoryList';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallBanner';
import { SettingsView } from './components/SettingsView';
import { WelcomeScreen } from './components/WelcomeScreen';

type ActiveTab = 'today' | 'trends' | 'history' | 'settings';

export default function App() {
  const { user, authReady, signingIn, authError, signInWithGoogle, signOutUser } = useAuth();
  const {
    logs,
    targets,
    loading,
    saving,
    dataError,
    addLog,
    updateLog,
    deleteLog,
    updateTargets,
  } = useGlucoseData(user?.uid ?? null, authReady);

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateStr());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<GlucoseLog | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>(undefined);

  const summary = useMemo(() => {
    const latest = logs[0] ?? null;
    const todayStr = getTodayDateStr();
    const todayCount = logs.filter((l) => l.measuredDate === todayStr).length;

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent7 = logs.filter((l) => l.measuredAtMs >= sevenDaysAgo);
    const avg7 =
      recent7.length > 0
        ? Math.round(recent7.reduce((a, b) => a + b.value, 0) / recent7.length)
        : null;
    const inTarget7 =
      recent7.length > 0
        ? Math.round(
            (recent7.filter((l) => evaluateGlucoseStatus(l.value, l.context, targets).level === 'normal')
              .length /
              recent7.length) *
              100
          )
        : null;

    return { latest, todayCount, avg7, inTarget7, recent7Count: recent7.length };
  }, [logs, targets]);

  const openCreateModal = (dateStr?: string) => {
    setEditingLog(null);
    setModalDefaultDate(dateStr || selectedDate || getTodayDateStr());
    setModalOpen(true);
  };

  const openEditModal = (log: GlucoseLog) => {
    setEditingLog(log);
    setModalDefaultDate(log.measuredDate);
    setModalOpen(true);
  };

  const handleModalSubmit = async (input: GlucoseLogInput, editId?: string) => {
    if (editId) {
      await updateLog(editId, input);
    } else {
      await addLog(input);
      setSelectedDate(input.measuredDate);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 rounded-full border-2 border-teal-600 border-t-transparent animate-spin mx-auto" />
          <p className="mt-3 text-sm font-medium text-slate-600">불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <WelcomeScreen
          signingIn={signingIn}
          authError={authError}
          onSignIn={signInWithGoogle}
        />
        <OfflineIndicator />
      </>
    );
  }

  const latestStatus = summary.latest
    ? evaluateGlucoseStatus(summary.latest.value, summary.latest.context, targets)
    : null;

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-slate-900 pb-24 lg:pb-12">
      {/* Desktop 3-zone Top Bar / Mobile Compact Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F6F8F7]/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="text-lg lg:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            당케어
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'today'
                  ? 'border-teal-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              오늘 기록
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('trends')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'trends'
                  ? 'border-teal-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              추이 그래프
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'history'
                  ? 'border-teal-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              전체 내역
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'settings'
                  ? 'border-teal-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              목표 설정
            </button>
          </nav>

          {/* Zone 3: Single primary action (desktop) or compact install prompt (mobile) */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="lg:hidden">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="hidden lg:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              혈당 입력
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {dataError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
            {dataError}
          </div>
        )}

        {/* Desktop PWA Install Subtle Action Strip when installable */}
        <div className="hidden lg:flex items-center justify-between gap-4 rounded-2xl bg-white border border-slate-200 px-5 py-3">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <img
              src="/pwa-192x192.png"
              alt="당케어 아이콘"
              className="w-8 h-8 rounded-lg border border-slate-200"
            />
            <span>
              스마트폰이나 PC 홈 화면에 아이콘을 추가하면 앱처럼 바로 혈당을 입력하고 추이를 확인할 수 있습니다.
            </span>
          </div>
          <PWAInstallButton compact />
        </div>

        {/* Loading skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            <div className="lg:col-span-7 h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          </div>
        ) : (
          <>
            {/* Top 4-column KPI summary strip on Today & Trends */}
            {(activeTab === 'today' || activeTab === 'trends') && (
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-slate-500">최근 측정</p>
                  {summary.latest && latestStatus ? (
                    <>
                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
                          {summary.latest.value}
                        </span>
                        <span className="text-xs text-slate-400">mg/dL</span>
                        <span className={`text-xs font-semibold ml-1 ${latestStatus.textClass}`}>
                          {latestStatus.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 truncate">
                        {getContextLabel(summary.latest.context, true)} · {summary.latest.measuredDate.slice(5)} {summary.latest.measuredTime}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-sm font-medium text-slate-400">기록 없음</p>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-slate-500">최근 7일 평균</p>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
                      {summary.avg7 ?? '—'}
                    </span>
                    {summary.avg7 !== null && (
                      <span className="text-xs text-slate-400">mg/dL</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                    {summary.recent7Count}회 측정 기준
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-slate-500">7일 정상 비율</p>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-emerald-700">
                      {summary.inTarget7 !== null ? `${summary.inTarget7}%` : '—'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    목표 {targets.fastingMin}~{targets.postMealMax} mg/dL
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-slate-500">오늘 기록 횟수</p>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
                      {summary.todayCount}
                    </span>
                    <span className="text-xs text-slate-400 font-mono tabular-nums">
                      / {targets.dailyGoalCount}회
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {summary.todayCount >= targets.dailyGoalCount ? '오늘 목표 달성' : '매일 꾸준히 기록해 보세요'}
                  </p>
                </div>
              </section>
            )}

            {/* Main View Switcher */}
            {activeTab === 'today' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5">
                  <DailyOverview
                    logs={logs}
                    selectedDate={selectedDate}
                    targets={targets}
                    onSelectDate={setSelectedDate}
                    onAddLog={openCreateModal}
                    onEditLog={openEditModal}
                    onDeleteLog={deleteLog}
                  />
                </div>
                <div className="lg:col-span-7">
                  <GlucoseTrendChart
                    logs={logs}
                    targets={targets}
                    onAddClick={() => openCreateModal()}
                    onSelectLog={openEditModal}
                  />
                </div>
              </div>
            )}

            {activeTab === 'trends' && (
              <GlucoseTrendChart
                logs={logs}
                targets={targets}
                onAddClick={() => openCreateModal()}
                onSelectLog={openEditModal}
              />
            )}

            {activeTab === 'history' && (
              <HistoryList
                logs={logs}
                targets={targets}
                onAddLog={() => openCreateModal()}
                onEditLog={openEditModal}
                onDeleteLog={deleteLog}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                targets={targets}
                userEmail={user.email}
                saving={saving}
                onSaveTargets={updateTargets}
                onSignOut={signOutUser}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="하단 내비게이션"
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'today' ? 'text-teal-700' : 'text-slate-500'
            }`}
          >
            <CalendarDays className="w-5 h-5" />
            <span>오늘</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('trends')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'trends' ? 'text-teal-700' : 'text-slate-500'
            }`}
          >
            <Activity className="w-5 h-5" />
            <span>추이 그래프</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'history' ? 'text-teal-700' : 'text-slate-500'
            }`}
          >
            <ListChecks className="w-5 h-5" />
            <span>전체 기록</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'settings' ? 'text-teal-700' : 'text-slate-500'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span>설정</span>
          </button>
        </div>
      </nav>

      {/* Blood Sugar Input Modal / Bottom Sheet */}
      <GlucoseInputModal
        isOpen={modalOpen}
        editingLog={editingLog}
        defaultDate={modalDefaultDate}
        targets={targets}
        saving={saving}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
      />

      <OfflineIndicator />
    </div>
  );
}
