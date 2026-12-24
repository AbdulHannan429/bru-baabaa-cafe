import React from 'react';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application boundary caught error:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bbw-bg)] px-6 py-16 text-center text-[var(--bbw-ink)] flex flex-col items-center justify-center">
          <p className="font-playfair m-0 text-[24px] font-bold">bru baabaa</p>
          <p className="font-playfair mt-1 mb-6 italic text-[18px] text-[var(--bbw-caramel)]">
            Specialty Café
          </p>
          <div className="max-w-md rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] px-6 py-7">
            <h1 className="font-playfair m-0 text-[22px] font-bold">
              Something went wrong
            </h1>
            <p className="mt-2.5 mb-5 text-[14.5px] leading-[1.55] text-[var(--bbw-cocoa)]">
              We ran into an issue loading this view. Please reload the page to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--bbw-ink)] px-6 text-[14px] font-bold text-white transition-opacity hover:opacity-90 cursor-pointer"
            >
              Reload menu
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
