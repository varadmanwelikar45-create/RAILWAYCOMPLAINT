import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in VYOM RATH applet:', error, errorInfo);
  }

  private handleReset = () => {
    try {
      localStorage.removeItem('railcare_current_user');
      localStorage.removeItem('vyom_rath_current_user');
    } catch (e) {}
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleClearAll = () => {
    try {
      localStorage.clear();
    } catch (e) {}
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleGoHome = () => {
    try {
      window.location.hash = '#landing';
    } catch (e) {}
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-blue-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 max-w-md w-full text-center">
            <div className="w-14 h-14 bg-orange-50 text-orange-600 border border-orange-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7 text-orange-600" />
            </div>
            <h2 className="text-xl font-black text-slate-900 mb-2 tracking-tight">
              Interface Recovered
            </h2>
            <p className="text-xs text-slate-600 mb-6 leading-relaxed">
              VYOM RATH encountered an unexpected state. Reload below to return smoothly.
            </p>
            <div className="space-y-2.5">
              <button
                onClick={this.handleReset}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Portal</span>
              </button>
              <button
                onClick={this.handleGoHome}
                className="w-full py-2.5 px-4 bg-slate-50 hover:bg-blue-50 text-slate-900 text-xs font-bold rounded-xl transition cursor-pointer border border-slate-200 hover:border-blue-300 flex items-center justify-center gap-2"
              >
                <Home className="w-3.5 h-3.5 text-blue-600" />
                <span>Return Home</span>
              </button>
              <button
                onClick={this.handleClearAll}
                className="w-full py-2 px-4 bg-white hover:bg-slate-50 text-slate-500 text-[11px] font-semibold rounded-xl transition cursor-pointer border border-slate-200"
              >
                Clear Cache &amp; Reset
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
