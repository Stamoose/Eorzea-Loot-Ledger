import React, { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in Eorzea Loot Ledger:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0C0C0E] text-[#E0E0E6] p-6">
          <div className="max-w-md w-full bg-[#16161D] border border-[#272734] rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-[#E5C358]">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold">Eorzea Loot Ledger Recovered</h2>
            <p className="text-xs text-[#9494A6] leading-relaxed">
              An unexpected display issue occurred in the interface. Your tracked inventory data is preserved safely.
            </p>
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A227] to-[#E5C358] text-[#0C0C0E] font-bold text-sm hover:brightness-110 active:scale-95 transition-all shadow-md cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Ledger
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
