import React from "react";

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#080F1E] p-6 text-slate-200">
          <div className="glass-card max-w-md rounded-xl p-6 space-y-3">
            <h1 className="text-lg font-bold text-red-400">RescueAI Interface Error</h1>
            <p className="text-sm text-slate-300">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Reload Command Center
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
