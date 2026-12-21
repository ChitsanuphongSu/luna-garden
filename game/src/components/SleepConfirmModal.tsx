import React from 'react';
import { Moon, X } from 'lucide-react';
import { ModalShell } from './ModalShell';

export interface SleepConfirmInfo {
  unwateredCount: number;
  energyPct: number;
}

interface SleepConfirmModalProps {
  info: SleepConfirmInfo;
  energy: number;
  maxEnergy: number;
  onCancel: () => void;
  onConfirmSleep: () => void;
}

export const SleepConfirmModal: React.FC<SleepConfirmModalProps> = ({
  info,
  energy,
  maxEnergy,
  onCancel,
  onConfirmSleep,
}) => {
  return (
    <ModalShell
      onClose={onCancel}
      ariaLabelledBy="sleep-confirm-title"
      maxWidthClass="max-w-md"
      panelClassName="rounded-3xl p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#d4cbe3] bg-[#eff0fa] text-[#5d6d9e]">
            <Moon className="h-6 w-6" />
          </div>
          <h2
            id="sleep-confirm-title"
            className="font-story text-xl font-bold text-[#46362c]"
          >
            เข้านอนข้ามวันเลยไหม?
          </h2>
        </div>
        <button
          type="button"
          data-modal-close
          onClick={onCancel}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] text-[#5e4a3d] hover:bg-[#efe3ce] cursor-pointer"
          aria-label="ปิดหน้าต่างยืนยันเข้านอน"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-4 space-y-2.5 rounded-2xl border border-[#e3d2ba] bg-[#faf4e8] p-4 text-sm text-[#4f3e33] leading-relaxed">
        {info.unwateredCount > 0 && (
          <p className="font-medium text-[#9e4725]">
            ยังมี{' '}
            <span className="tabular-nums font-bold">
              {info.unwateredCount}
            </span>{' '}
            แปลงที่ยังไม่ได้รดน้ำ ผักจะไม่โตคืนนี้ — เข้านอนเลยไหม?
          </p>
        )}
        {info.energyPct > 50 && (
          <p>
            พลังงานยังเหลืออีก{' '}
            <span className="tabular-nums font-bold">
              {energy}/{maxEnergy} ({info.energyPct}%)
            </span>{' '}
            ยังสามารถทำสวนต่อก่อนนอนได้นะ
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
        <button
          type="button"
          data-modal-initial-focus
          onClick={onCancel}
          className="min-h-[44px] rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] px-4 py-2.5 text-sm font-semibold text-[#46362c] hover:bg-[#f2e8d6] cursor-pointer"
        >
          {info.unwateredCount > 0 ? 'กลับไปรดน้ำ' : 'ทำสวนต่อ'}
        </button>
        <button
          type="button"
          onClick={onConfirmSleep}
          className="min-h-[44px] rounded-xl bg-[#5d6d9e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4c5c8a] cursor-pointer"
        >
          เข้านอนเลย
        </button>
      </div>
    </ModalShell>
  );
};
