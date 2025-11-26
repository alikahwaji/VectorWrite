import { useState, useEffect, useCallback } from 'react';
import { api, type HealthStatus } from '@/lib/api';

export type ConnectionState = 'checking' | 'connected' | 'disconnected' | 'loading';

interface UseHealthReturn {
  connectionState: ConnectionState;
  health: HealthStatus | null;
  checkConnection: () => Promise<void>;
}

export function useHealth(): UseHealthReturn {
  const [connectionState, setConnectionState] = useState<ConnectionState>('checking');
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const checkConnection = useCallback(async () => {
    setConnectionState('checking');

    const response = await api.checkHealth();

    if (response.success && response.data) {
      setHealth(response.data);
      if (response.data.status === 'loading') {
        setConnectionState('loading');
      } else {
        setConnectionState('connected');
      }
    } else {
      setHealth(null);
      setConnectionState('disconnected');
    }
  }, []);

  useEffect(() => {
    checkConnection();

    // Poll every 10 seconds when disconnected or loading
    const interval = setInterval(() => {
      if (connectionState === 'disconnected' || connectionState === 'loading') {
        checkConnection();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [checkConnection, connectionState]);

  return { connectionState, health, checkConnection };
}
