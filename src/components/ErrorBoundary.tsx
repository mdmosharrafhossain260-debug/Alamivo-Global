import React from 'react';
import { BrandMark } from './BrandMark';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidMount() {
    window.setTimeout(() => {
      try {
        if (!this.state.hasError) {
          sessionStorage.removeItem('alamivo_eb_reload');
        }
      } catch {
        // ignore
      }
    }, 4000);
  }

  componentDidCatch(error: Error) {
    const msg = error?.message || '';
    if (
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      msg.includes('error loading dynamically imported module')
    ) {
      try {
        if (!sessionStorage.getItem('alamivo_eb_reload')) {
          sessionStorage.setItem('alamivo_eb_reload', '1');
          window.location.reload();
        }
      } catch {
        // ignore
      }
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] dark:bg-[#0f1115] px-6 py-12">
          <div className="max-w-lg w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <BrandMark size={28} className="w-7 h-7 shrink-0" />
              <p className="text-xs font-mono uppercase tracking-widest text-rose-800 dark:text-rose-400">
                ALAMIVO Recovery
              </p>
            </div>
            <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
              Something interrupted this view
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400 break-words">
              {this.state.message}
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="px-4 py-2 text-xs font-semibold bg-rose-900 text-white rounded hover:bg-rose-800 transition-colors cursor-pointer"
              >
                Return to Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-xs font-semibold border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 rounded hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
