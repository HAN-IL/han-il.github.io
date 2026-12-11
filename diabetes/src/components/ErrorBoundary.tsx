import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || '예기치 않은 오류가 발생했습니다.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = '일시적인 오류가 발생했습니다. 페이지를 새로고침해 주세요.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error?.includes('permission') || parsed?.error?.includes('insufficient')) {
          friendlyMessage =
            '데이터 접근 권한을 확인하는 중 문제가 발생했습니다. 다시 로그인하거나 새로고침해 주세요.';
        } else if (parsed?.error?.includes('Quota exceeded')) {
          friendlyMessage =
            '오늘의 무료 데이터베이스 사용량을 초과했습니다. 내일 다시 이용해 주세요.';
        }
      } catch {
        // non-JSON message
      }

      return (
        <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-center">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">화면 표시 중 문제가 발생했습니다</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              새로고침
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
