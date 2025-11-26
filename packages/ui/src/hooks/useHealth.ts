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
    console.log('[useHealth] Checking connection...');
    setConnectionState('checking');

    try {
      const response = await api.checkHealth();
      console.log('[useHealth] Response:', response);

      if (response.success && response.data) {
        setHealth(response.data);
        if (response.data.status === 'loading') {
          setConnectionState('loading');
        } else {
          setConnectionState('connected');
        }
      } else {
        console.log('[useHealth] Failed:', response.error);
        setHealth(null);
        setConnectionState('disconnected');
      }
    } catch (err) {
      console.error('[useHealth] Error:', err);
      setHealth(null);
      setConnectionState('disconnected');
    }
  }, []);

  // Initial check on mount
  useEffect(() => {
    console.log('[useHealth] Mount - calling checkConnection');
    checkConnection();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Poll when disconnected or loading (every 30 seconds)
  useEffect(() => {
    if (connectionState === 'connected' || connectionState === 'checking') return;

    const interval = setInterval(checkConnection, 30000);
    return () => clearInterval(interval);
  }, [connectionState, checkConnection]);

  return { connectionState, health, checkConnection };
}
