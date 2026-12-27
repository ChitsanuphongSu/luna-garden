import { InstallApp } from './PwaControls';
import {Account} from './Account';
import type {Cloud} from '../game/useCloud';
import {CROPS,HYBRID_CROPS} from '../game/data';
import { SceneBoundary } from './SceneBoundary';
import { SavePanel } from './SavePanel';
import type { Saves } from '../game/storage';
import React, { useState } from 'react';
import { BookOpen, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {ModelView} from './ModelView';

import { SEASON_INFO } from '../game/data';
import { GameState } from '../game/types';

const Cover=React.lazy(()=>import('../world/Cover'));

interface TitleScreenProps {
  cloud: Cloud;
  library: Saves;
  onSceneError: () => void;
  restore: (state: GameState) => string | null;
  hasSave: boolean;
  savedState: GameState | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStartContinue: () => void;
  onStartNew: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  cloud,
  library, restore, hasSave, onSceneError,
  savedState,
  soundEnabled,
  onToggleSound,
  onStartContinue,
  onStartNew,
}) => {

  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="luna-cover relative h-dvh w-full overflow-y-auto flex flex-col justify-between bg-[#e9e3d3]">
      <div className="absolute inset-0 bg-gradient-to-b from-sky-200 to-lime-200">
        <SceneBoundary exit={onSceneError}><React.Suspense fallback={<div className="scene-loading"/>}><Cover avatar={savedState?.avatar??undefined}/></React.Suspense></SceneBoundary>
      </div>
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


      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-end sm:items-center justify-end px-5 py-6">
        <div className="storybook-panel w-full max-w-md rounded-3xl p-5 sm:p-7 text-center animate-modal">
          <div className="mx-auto mb-4 h-16 w-16 overflow-hidden rounded-full border-2 border-[#d7c1a3] bg-[#fdfbf4] shadow-sm">
            <ModelView kind="crest" label="ตราสัญลักษณ์สวนผักลูน่า" className="h-full w-full object-cover"/>
          </div>

          <p className="text-xs font-medium text-[#8a6d56] tracking-wide">
            Luna Garden · สวนสี่ฤดู
          </p>
          <h1
            className="font-story mt-1.5 text-4xl sm:text-5xl font-bold text-[#46362c]"
            style={{ textWrap: 'balance' }}
          >
            สวนผักลูน่า
          </h1>
          {/* Clean unboxed feature highlights */}
          <div className="cover-highlights mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#7c6656]">
            <span>ผัก {CROPS.length} พันธุ์ ({HYBRID_CROPS.length} ลูกผสม)</span>
            <span aria-hidden="true">·</span>
            <span>กลางวัน-กลางคืน &amp; 4 ฤดูกาล</span>
            <span aria-hidden="true">·</span>
            <span>สัตว์เลี้ยง &amp; ตกแต่งสวน</span>
          </div>

          {hasSave && savedState && (
            <div className="mt-5 rounded-2xl bg-[#f6efe0] px-4 py-3 text-xs text-[#5d4a3d] border border-[#e2d0b7]">
              {SEASON_INFO[savedState.season].nameTh} ·{' '}
              <span className="tabular-nums font-semibold">{savedState.coins}</span> เหรียญ
            </div>
          )}

          {(library.status === 'ok' || library.status === 'empty' || library.status === 'blocked') && (
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartContinue}
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[#549266] px-7 py-3.5 text-sm sm:text-base font-semibold text-white shadow-sm transition-transform duration-150 hover:bg-[#437c54] hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span><span>{hasSave ? 'เข้าสวนต่อจากเดิม' : 'เริ่มปลูกผักเลย'}</span>
                {hasSave&&savedState&&<small className="block leading-relaxed">วันที่ {savedState.day} · <bdi>{savedState.avatar?.name||'ชาวสวน'}</bdi></small>}
              </span>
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
          <InstallApp/>
          <Account cloud={cloud}/>
          <SavePanel library={library} restore={restore} />
        </div>
      </main>

      {/* Quiet storybook footer tip */}
      <footer className="relative z-10 flex items-center justify-center gap-2 px-6 py-4 text-xs text-[#453724] bg-white/55">
        <BookOpen className="h-3.5 w-3.5" />
        <span>บันทึกความคืบหน้าอัตโนมัติในเบราว์เซอร์ของคุณ</span>
      </footer>
    </div>
  );
};
