import {Component, type ErrorInfo, type ReactNode} from 'react';
import {Button, Card} from './ui';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-3">
        <Card tone="surface" className="max-w-prose flex flex-col gap-3">
          <h1 className="text-h2 text-ink">This screen could not render</h1>
          <p className="text-body-sm text-ink-muted">
            {this.state.message} Reload the page to retry, or return to the home
            screen.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => window.location.reload()}
            >
              Reload page
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.location.assign('/')}
            >
              Return to home
            </Button>
          </div>
        </Card>
      </div>
    );
  }
}
