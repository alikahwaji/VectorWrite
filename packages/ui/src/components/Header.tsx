import { Wifi, WifiOff, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ConnectionState } from '@/hooks/useHealth';

interface HeaderProps {
  connectionState: ConnectionState;
  onRetryConnection?: () => void;
}

export function Header({ connectionState, onRetryConnection }: HeaderProps) {
  return (
    <header className="border-b border-surface-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold text-sm">
              V
            </div>
            <div>
              <h1 className="text-lg font-semibold text-surface-900">
                VectorWrite
              </h1>
              <p className="text-xs text-surface-500 -mt-0.5">
                AI Writing Assistant
              </p>
            </div>
          </div>

          {/* Connection status */}
          <div className="flex items-center gap-2">
            <ConnectionIndicator
              state={connectionState}
              onRetry={onRetryConnection}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

function ConnectionIndicator({
  state,
  onRetry,
}: {
  state: ConnectionState;
  onRetry?: () => void;
}) {
  const configs = {
    checking: {
      icon: <Loader2 className="h-4 w-4 animate-spin" />,
      text: 'Connecting...',
      className: 'text-surface-500',
    },
    connected: {
      icon: <Wifi className="h-4 w-4" />,
      text: 'Connected',
      className: 'text-green-600',
    },
    loading: {
      icon: <Loader2 className="h-4 w-4 animate-spin" />,
      text: 'Models loading...',
      className: 'text-amber-600',
    },
    disconnected: {
      icon: <WifiOff className="h-4 w-4" />,
      text: 'Offline',
      className: 'text-red-600',
    },
  };

  const config = configs[state];

  return (
    <button
      onClick={onRetry}
      className={cn(
        'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors',
        'hover:bg-surface-100',
        config.className
      )}
      title={state === 'disconnected' ? 'Click to retry connection' : undefined}
    >
      {config.icon}
      <span className="hidden sm:inline">{config.text}</span>
    </button>
  );
}
