/// <reference types="vite-plugin-pwa/client" />
import { registerSW } from 'virtual:pwa-register';
import { useSyncExternalStore } from 'react';
import type { SaveSession } from './storage';

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

const standalone = matchMedia('(display-mode: standalone)');
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let installed = !!(navigator as Navigator & { standalone?: boolean }).standalone;
let prompt: InstallPrompt | undefined;
let waiting = false;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function notify() {
  listeners.forEach(listener => listener());
}

standalone.addEventListener?.('change', notify);
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  prompt = event as InstallPrompt;
  notify();
});
window.addEventListener('appinstalled', () => {
  installed = true;
  prompt = undefined;
  notify();
});

export function useInstall() {
  return useSyncExternalStore(subscribe, () =>
    installed || standalone.matches ? null : ios ? 'ios' : prompt ? 'prompt' : null);
}

export async function install() {
  const event = prompt;
  prompt = undefined;
  notify();
  await event?.prompt().catch(() => {});
}

let lastUpdateCheck = 0;
const activate = registerSW({
  onNeedRefresh() {
    waiting = true;
    notify();
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastUpdateCheck < 60_000) return;
      lastUpdateCheck = now;
      void registration.update().catch(() => {});
    });
  },
});

export function useUpdateReady() {
  return useSyncExternalStore(subscribe, () => waiting);
}

export function applyUpdate(session: SaveSession) {
  if (session.latest) {
    const error = session.save(session.latest);
    if (error) return error;
    if (session.temporary) return 'เซฟชั่วคราว กรุณาส่งออกเซฟก่อนปิดเกม';
  }
  void activate();
  return '';
}
