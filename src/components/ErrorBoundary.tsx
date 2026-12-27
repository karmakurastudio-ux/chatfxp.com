import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { auth } from '../firebase';
import { reportPortalFriction } from '../utils/triageReporter';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  compact?: boolean;
  fallbackTitle?: string;
  onRetry?: () => void;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'אירעה שגיאה בלתי צפויה בפורטל.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Portal ErrorBoundary caught:', error);
    void reportPortalFriction({
      kind: 'error',
      title: `שגיאת רינדור: ${(error?.message || 'React Error').slice(0, 120)}`,
      details: (error?.stack || error?.message || '').slice(0, 800),
      subsite: 'forum',
      reporterUid: auth.currentUser?.uid,
    });
  }

  render() {
    if (this.state.hasError) {
      if (this.props.compact) {
        return (
          <div
            dir="rtl"
            className="milk-glass-drawer rounded-2xl border border-amber-500/30 p-3.5 flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white truncate">
                  {this.props.fallbackTitle || 'הרכיב נתקל בתקלה זמנית'}
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                  {this.state.message.slice(0, 90)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onRetry?.();
              }}
              className="h-7 px-2.5 rounded-lg bg-[#0f5e43] text-white font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>נסה שוב</span>
            </button>
          </div>
        );
      }
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center p-6 bg-[#edf3eb] dark:bg-[#061410] text-slate-900 dark:text-slate-100"
        >
          <div className="max-w-md w-full bg-white/95 dark:bg-[#0b1f19]/95 border border-[#d5e2d2] dark:border-emerald-800/55 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-lg font-semibold">
                {this.props.fallbackTitle || 'שגיאת טעינה ב-chatfxp.com'}
              </h1>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              חלק מהנתונים לא נטענו כראוי. ניתן לרענן את העמוד כדי להמשיך לגלוש.
            </p>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 bg-[#f4f7f2] dark:bg-[#0f261e] border border-[#dce6d8] dark:border-emerald-900/50 rounded-lg p-3 break-words">
              {this.state.message.slice(0, 220)}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              טען מחדש
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
