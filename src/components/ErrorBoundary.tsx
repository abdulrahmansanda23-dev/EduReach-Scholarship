import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(): State {
    return {
      hasError: true,
      message: 'An unexpected error occurred. Please reload the page and try again.',
    };
  }

  public componentDidCatch(error: Error, _errorInfo: ErrorInfo) {
    console.error('EduReach UI ErrorBoundary caught an error:', error.name);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] dark:bg-[#0B1324] px-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center shadow-sm">
            <h1 className="text-xl font-semibold text-[#142B52] dark:text-white mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#7B8794] dark:text-slate-400 mb-5">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#142B52] text-white text-sm font-medium hover:bg-[#1c3b70] transition-colors"
            >
              Reload EduReach
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
