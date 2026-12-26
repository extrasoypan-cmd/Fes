import { Component, type ErrorInfo, type ReactNode } from 'react';
import { FestiveFallback } from './FestiveFallback';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('F.E.S Navidad React ErrorBoundary caught an error:', error, info);
  }

  private handleRetry = (): void => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return <FestiveFallback reason="error" onRetry={this.handleRetry} />;
    }
    return this.props.children;
  }
}
