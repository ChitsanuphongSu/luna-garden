import {CROPS,HYBRID_CROPS} from '../game/data';
import { SavePanel } from './SavePanel';
import type { Saves } from '../game/storage';
import React, { useState } from 'react';
import { BookOpen, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GAME_ASSETS } from '../game/assets';
import { SEASON_INFO } from '../game/data';
import { GameState } from '../game/types';

interface TitleScreenProps {
  library: Saves;
  restore: (state: GameState) => string | null;
  hasSave: boolean;
  savedState: GameState | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStartContinue: () => void;
  onStartNew: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  library, restore, hasSave,
  savedState,
  soundEnabled,
  onToggleSound,
  onStartContinue,
  onStartNew,
}) => {
  const [imgError, setImgError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="relative h-dvh w-full overflow-y-auto flex flex-col justify-between bg-[#e9e3d3]">
      {/* Full-bleed Storybook Illustration Backdrop */}
      {!imgError ? (
        <img
          src={GAME_ASSETS.backdrop}
          alt="ทิวทัศน์สวนผักลูน่าสไตล์หนังสือนิทานสีพาสเทล"
          fetchPriority="high"
          decoding="async"
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover object-[34%_center] sm:object-center"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, #d7ecf5 0%, #f8efdb 55%, #d6e7cc 100%)',
          }}
        />
      )}

      {/* Measured contrast scrim so storybook paper card and text remain ultra-legible */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(60,44,34,0.18) 0%, rgba(253,251,244,0.12) 40%, rgba(56,42,33,0.48) 100%)',
        }}
      />

      {/* Minimal top utility bar */}
      <header className="relative z-10 flex items-center justify-end px-5 py-3">
        <button
          type="button"
          onClick={onToggleSound}
          className="storybook-panel flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium text-[#46362c] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={soundEnabled ? 'ปิดเสียงประกอบ' : 'เปิดเสียงประกอบ'}
        >
          {soundEnabled ? <Volume2 className="h-4 w-4 text-[#549266]" /> : <VolumeX className="h-4 w-4 text-[#9a8677]" />}
          <span>{soundEnabled ? 'เสียงเปิดอยู่' : 'ปิดเสียง'}</span>
        </button>
      </header>

      {/* Center Storybook Cover Card */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-5 py-6">
        <div className="storybook-panel w-full max-w-xl rounded-3xl p-7 sm:p-9 text-center animate-modal">
          <div className="mx-auto mb-4 h-24 w-24 overflow-hidden rounded-full border-2 border-[#d7c1a3] bg-[#fdfbf4] shadow-sm">
            <img
              src={GAME_ASSETS.almanacCrest}
              alt="ตราสัญลักษณ์สวนผักลูน่า"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>

          <p className="text-xs font-medium text-[#8a6d56] tracking-wide">
            Luna Garden · นิทานสวนผัก 4 ฤดูกาล
          </p>
          <h1
            className="font-story mt-1.5 text-4xl sm:text-5xl font-bold text-[#46362c]"
            style={{ textWrap: 'balance' }}
          >
            สวนผักลูน่า
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm sm:text-base leading-relaxed text-[#6b5749]">
            พรวนดิน รดน้ำ เก็บเกี่ยวผักสดตามจังหวะวันและฤดูกาล ส่งออเดอร์ให้ชาวบ้าน
            ทดลองผสมพันธุ์ผักหายากลงสมุดภาพ และใช้เวลาอบอุ่นกับน้องสัตว์เลี้ยงในสวนของคุณ
          </p>

          {/* Clean unboxed feature highlights */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#7c6656]">
            <span>ผัก {CROPS.length} พันธุ์ ({HYBRID_CROPS.length} ลูกผสม)</span>
            <span aria-hidden="true">·</span>
            <span>กลางวัน-กลางคืน &amp; 4 ฤดูกาล</span>
            <span aria-hidden="true">·</span>
            <span>สัตว์เลี้ยง &amp; ตกแต่งสวน</span>
          </div>

          {hasSave && savedState && (
            <div className="mt-5 rounded-2xl bg-[#f6efe0] px-4 py-3 text-xs text-[#5d4a3d] border border-[#e2d0b7]">
              <span className="font-semibold text-[#46362c]">{savedState.avatar?.name?<bdi>สวนของ {savedState.avatar.name}</bdi>:'บันทึกเดิมพร้อมเล่นต่อ'}</span> ·{' '}
              วันที่ <span className="tabular-nums font-semibold">{savedState.day}</span> ·{' '}
              {SEASON_INFO[savedState.season].nameTh} ·{' '}
              <span className="tabular-nums font-semibold">{savedState.coins}</span> เหรียญ
            </div>
          )}

          {(library.status === 'ok' || library.status === 'empty') && (
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartContinue}
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[#549266] px-7 py-3.5 text-sm sm:text-base font-semibold text-white shadow-sm transition-transform duration-150 hover:bg-[#437c54] hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{hasSave ? 'เข้าสวนต่อจากเดิม' : 'เริ่มปลูกผักเลย'}</span>
            </button>

            {hasSave && !confirmReset && (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-[#d7c1a3] bg-[#fdfbf4] px-5 py-3.5 text-sm font-medium text-[#6c5749] transition-colors duration-150 hover:bg-[#f5ecdc] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>เริ่มสวนใหม่</span>
              </button>
            )}

            {hasSave && confirmReset && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onStartNew}
                  className="min-h-[44px] rounded-2xl bg-[#df7b4b] px-4 py-3 text-xs font-semibold text-white hover:bg-[#cc693a] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ยืนยันเริ่มใหม่
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] rounded-2xl border border-[#d7c1a3] bg-[#fdfbf4] px-3.5 py-3 text-xs font-medium text-[#5e4a3d] hover:bg-[#f5ecdc] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ยกเลิก
                </button>
              </div>
            )}
          </div>)}
          <SavePanel library={library} restore={restore} />
        </div>
      </main>

      {/* Quiet storybook footer tip */}
      <footer className="relative z-10 flex items-center justify-center gap-2 px-6 py-4 text-xs text-[#fdfbf4]/95">
        <BookOpen className="h-3.5 w-3.5" />
        <span>บันทึกความคืบหน้าอัตโนมัติในเบราว์เซอร์ของคุณ</span>
      </footer>
    </div>
  );
};
