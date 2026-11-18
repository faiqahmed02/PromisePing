import { useEffect } from 'react';
import { accountConfigured } from '@/features/auth/config';
import { useAppStore } from '@/store/useAppStore';
export function useCloudSync(ready: boolean) {
  const uid = useAppStore((state) => state.settings.syncAccountId);
  const retry = useAppStore((state) => state.syncAttempt);
  useEffect(() => {
    if (!ready || !uid || !accountConfigured) return;
    let active = true;
    let generation = 0;
    let unobserve: (() => void) | undefined;
    let stopSync: (() => void) | undefined;
    const fail = () => {
      if (!active) return;
      const restoring = useAppStore.getState().restoringWorkspace;
      useAppStore.setState({ syncStatus: 'error', restoringWorkspace: false });
      if (restoring)
        void useAppStore
          .getState()
          .refresh()
          .catch(() => {});
    };
    void import('@/features/auth/service')
      .then((service) => {
        if (!active) return;
        useAppStore.setState({ syncStatus: 'connecting' });
        unobserve = service.observeAccount((user) => {
          stopSync?.();
          const cycle = ++generation;
          if (user?.uid !== uid) {
            void useAppStore.getState().setSyncAccount(undefined).catch(fail);
            return;
          }
          void useAppStore
            .getState()
            .selectWorkspace(uid)
            .then(async () => {
              const { startWorkspaceSync } = await import('./runtime');
              if (active && generation === cycle && useAppStore.getState().scope === uid)
                stopSync = startWorkspaceSync(uid);
            })
            .catch(fail);
        }, fail);
      })
      .catch(fail);
    return () => {
      active = false;
      unobserve?.();
      stopSync?.();
    };
  }, [ready, uid, retry]);
}
