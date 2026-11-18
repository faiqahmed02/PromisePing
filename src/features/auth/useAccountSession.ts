import { useEffect, useState } from 'react';
import { accountConfigured } from './config';
import type { AccountIdentity } from './service';
type Session =
  { status: 'loading' | 'disabled' | 'error' } | { status: 'ready'; user: AccountIdentity | null };
export function useAccountSession() {
  const [session, setSession] = useState<Session>({
    status: accountConfigured ? 'loading' : 'disabled',
  });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!accountConfigured) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    const fail = () => {
      if (active) setSession({ status: 'error' });
    };
    void import('./service')
      .then((service) => {
        if (!active) return;
        unsubscribe = service.observeAccount((user) => {
          if (active) setSession({ status: 'ready', user });
        }, fail);
      })
      .catch(fail);
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [attempt]);
  return {
    session,
    refresh: (user: AccountIdentity | null) => setSession({ status: 'ready', user }),
    retry: () => {
      setSession({ status: 'loading' });
      setAttempt((n) => n + 1);
    },
  };
}
