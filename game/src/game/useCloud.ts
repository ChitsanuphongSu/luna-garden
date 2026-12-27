import { useEffect, useRef, useState } from 'react';
import { CloudSync, firebaseConfig, type SyncView } from './cloud';
import { serialize, type SaveSession } from './storage';
import type { GameState } from './types';

const config = firebaseConfig(import.meta.env);
type Client = ReturnType<typeof import('./firebase').connect>;

function deviceId() {
  const key = 'luna-cloud-device';
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  try {
    const saved = localStorage.getItem(key);
    if (saved) return saved;
    localStorage.setItem(key, id);
  } catch { /* Temporary storage */ }
  return id;
}

export function useCloud(session: SaveSession, replace: (state: GameState) => string | null,
  saved: GameState | null, screen: GameState['screen']) {
  const [client, setClient] = useState<Client>();
  const [account, setAccount] = useState('');
  const [error, setError] = useState('');
  const [view, show] = useState<SyncView>({message: ''});
  const sync = useRef<CloudSync | undefined>(undefined);
  const previous = useRef({day: saved?.day, screen});

  useEffect(() => {
    if (!config) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    const network = () => sync.current?.network(navigator.onLine);
    window.addEventListener('online', network);
    window.addEventListener('offline', network);
    import('./firebase').then(async ({connect}) => {
      if (!active) return;
      const api = connect(config);
      try { await api.redirect(); }
      catch { if (active) setError('เข้าสู่ระบบไม่สำเร็จ โปรดลองอีกครั้ง'); }
      if (!active) return;
      unsubscribe = api.observe(user => {
        if (!active) return;
        sync.current?.dispose();
        sync.current = undefined;
        setClient(api);
        setAccount(user?.email || user?.displayName || (user ? 'บัญชี Google' : ''));
        show({message: ''});
        if (!user) return;
        setError('');
        sync.current = new CloudSync(api.adapter(user.uid), deviceId(), () => {
          if (session.latest) return serialize(session.latest);
          const {state, status} = session.library;
          return state ? serialize(state) : status === 'empty' ? undefined : '';
        }, replace, show);
        network();
      });
    }).catch(() => { if (active) setError('เชื่อมต่อคลาวด์ไม่ได้ · เล่นในเครื่องได้'); });
    return () => {
      active = false;
      unsubscribe?.();
      sync.current?.dispose();
      window.removeEventListener('online', network);
      window.removeEventListener('offline', network);
    };
  }, [session, replace]);

  useEffect(() => {
    const prev = previous.current;
    previous.current = {day: saved?.day, screen};
    if (saved) sync.current?.changed((screen === 'TITLE_MENU' && screen !== prev.screen) ||
      (prev.day !== undefined && saved.day !== prev.day));
  }, [saved, screen]);

  return {
    enabled: !!config, ready: !!client, account, error, view,
    sync: () => sync.current?.sync(),
    choose: (side: 'local' | 'cloud') => sync.current?.choose(side),
    async authenticate() {
      setError('');
      try {
        if (account) {
          if (navigator.onLine) {
            try { await sync.current?.sync(); } catch { /* Proceed with logout even if sync fails */ }
          }
          await client?.logout();
          show({message: 'ออกจากระบบแล้ว · เข้าสู่ระบบใหม่ได้ทุกเมื่อ'});
        } else {
          await client?.login();
        }
      } catch { setError('ดำเนินการไม่สำเร็จ โปรดลองอีกครั้ง'); }
    },
  };
}

export type Cloud = ReturnType<typeof useCloud>;
