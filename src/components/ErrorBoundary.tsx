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
        <div className="min-h-screen bg-[#070709] flex items-center justify-center p-4">
          <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-6 sm:p-8 max-w-md w-full text-center">
            <div className="w-14 h-14 bg-red-950/60 text-red-400 border border-red-800/60 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7 text-red-500" />
            </div>
            <h2 className="text-xl font-black text-white mb-2 tracking-tight">
              Application State Recovered
            </h2>
            <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
              VYOM RATH encountered an unexpected interface state. Click below to continue smoothly or return to the role selection portal.
            </p>
            <div className="space-y-2.5">
              <button
                onClick={this.handleReset}
                className="w-full py-3 px-4 bg-red-600 hover:bg-red-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Application</span>
              </button>
              <button
                onClick={this.handleGoHome}
                className="w-full py-2.5 px-4 bg-[#18181D] hover:bg-[#141A29] text-zinc-100 text-xs font-bold rounded-xl transition cursor-pointer border border-zinc-800 hover:border-blue-500/60 flex items-center justify-center gap-2"
              >
                <Home className="w-3.5 h-3.5 text-blue-400" />
                <span>Return to Role Selection</span>
              </button>
              <button
                onClick={this.handleClearAll}
                className="w-full py-2 px-4 bg-transparent hover:bg-[#18181D] text-zinc-400 text-[11px] font-semibold rounded-xl transition cursor-pointer border border-zinc-800"
              >
                Clear Local Cache &amp; Reset
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
