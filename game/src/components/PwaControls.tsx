import { Download } from 'lucide-react';
import { useState } from 'react';
import { applyUpdate, install, useInstall, useUpdateReady } from '../game/pwa';
import type { SaveSession } from '../game/storage';

export function InstallApp() {
  const mode = useInstall();
  if (!mode) return null;
  if (mode === 'ios') return (
    <p className="mt-3 text-center text-xs leading-relaxed text-[#5a473b]">
      <strong className="block">แชร์ → เพิ่มไปยังหน้าจอโฮม</strong>
      เซฟในแอปแยกจาก Safari แนะนำให้เข้าสู่ระบบด้วย Google เพื่อซิงก์เซฟข้ามเครื่อง
    </p>
  );
  return <button type="button" onClick={install}
    className="mx-auto mt-3 flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#549266] bg-[#fdfbf4] px-4 text-sm font-semibold text-[#365e42] hover:bg-green-50">
    <Download size={16} aria-hidden/>ติดตั้งแอป
  </button>;
}

export function UpdateBanner({ session }: { session: SaveSession }) {
  const ready = useUpdateReady();
  const [error, setError] = useState('');
  if (!ready) return null;
  return <aside className="fixed inset-x-0 top-[env(safe-area-inset-top)] z-[9999] mx-auto w-fit max-w-full rounded-b-xl bg-[#365e42] px-4 text-center text-sm text-white shadow-lg">
    <button type="button" className="min-h-11 cursor-pointer font-semibold" onClick={() => setError(applyUpdate(session))}>
      มีอัปเดตใหม่ — กดรีโหลด
    </button>
    {error && <p role="alert" className="pb-2">{error}</p>}
  </aside>;
}
