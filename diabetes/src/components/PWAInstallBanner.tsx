import React, { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleAction}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0 min-h-[40px]'
            : 'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]'
        }
      >
        {isInstallable ? (
          <Download className="w-4 h-4 shrink-0" />
        ) : (
          <Smartphone className="w-4 h-4 shrink-0" />
        )}
        <span>{isInstallable ? '앱 설치하기' : '홈 화면에 아이콘 추가'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-6 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="당케어 앱 아이콘"
                  className="w-12 h-12 rounded-2xl border border-slate-200 shrink-0"
                />
                <div>
                  <h3 className="text-lg font-bold text-slate-900">휴대폰 홈 화면에 추가</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    아이콘을 누르면 앱처럼 바로 실행됩니다
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="닫기"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {isIOS ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3 text-sm text-slate-700">
                  <p className="font-semibold text-slate-900">iPhone / iPad (Safari)</p>
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono font-semibold text-teal-700">1.</span>
                    <span>
                      Safari 하단 메뉴에서{' '}
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                        <Share className="w-4 h-4 text-teal-600" /> 공유
                      </span>{' '}
                      버튼을 누릅니다.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono font-semibold text-teal-700">2.</span>
                    <span>
                      아래로 내려{' '}
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                        <PlusSquare className="w-4 h-4 text-teal-600" /> 홈 화면에 추가
                      </span>
                      를 선택합니다.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono font-semibold text-teal-700">3.</span>
                    <span>오른쪽 상단 &ldquo;추가&rdquo;를 누르면 바탕화면에 아이콘이 생성됩니다.</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm text-slate-700">
                    <p className="font-semibold text-slate-900">Android (Chrome / 삼성 인터넷)</p>
                    <p>
                      브라우저 오른쪽 상단 메뉴(⋮)에서 <strong>&ldquo;홈 화면에 추가&rdquo;</strong>{' '}
                      또는 <strong>&ldquo;앱 설치&rdquo;</strong>를 누르세요.
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm text-slate-700">
                    <p className="font-semibold text-slate-900">iPhone / iPad (Safari)</p>
                    <p>
                      Safari 하단 <strong>공유</strong> 버튼을 누른 뒤{' '}
                      <strong>&ldquo;홈 화면에 추가&rdquo;</strong>를 선택하세요.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[48px] rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>오프라인 상태 · 연결 복구 시 자동 동기화됩니다</span>
    </div>
  );
};
