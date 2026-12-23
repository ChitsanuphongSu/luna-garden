import {gifts} from '../game/rewards';
import {Gift} from 'lucide-react';
import React from 'react';
import { Coins, Home, Moon, Settings, Volume2, VolumeX, Zap } from 'lucide-react';
import { SEASON_INFO, TIME_PHASE_INFO, WEATHER_INFO } from '../game/data';
import { GameState, TimePhase } from '../game/types';
import { WeatherIcon } from './StorybookArt';

interface TopHudProps {
  state: GameState;
  highlightSleep?: boolean;
  onRequestSleep: () => void;
  openGifts:()=>void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onBackToTitle: () => void;
}

const DAY_ARC_POS: Record<TimePhase, { x: number; y: number; isMoon: boolean }> = {
  MORNING: { x: 10, y: 15, isMoon: false },
  AFTERNOON: { x: 26, y: 6, isMoon: false },
  EVENING: { x: 42, y: 15, isMoon: false },
  NIGHT: { x: 38, y: 9, isMoon: true },
};

/**
 * A-1 & A-5: Translucent floating storybook TopHud (no solid boxes or pill chips)
 * - Soft top scrim + AA text-shadow adapting cleanly across Morning/Afternoon/Evening/Night
 * - Mini Day-Arc SVG with Sun/Moon sliding via transform
 * - Responsive 2-row layout on 390px mobile, all touch targets >= 44px, all text >= 12px
 */
export const TopHud: React.FC<TopHudProps> = ({
  state,
  highlightSleep = false,
  onRequestSleep,
  openGifts,onToggleSound,
  onOpenSettings,
  onBackToTitle,
}) => {
  const season = SEASON_INFO[state.season];
  const timeInfo = TIME_PHASE_INFO[state.timePhase];
  const weather = WEATHER_INFO[state.weather];
  const tomorrow = WEATHER_INFO[state.tomorrowWeather];
  const energyPct = Math.round((state.energy / Math.max(1, state.maxEnergy)) * 100);
  const lowEnergy = energyPct <= 20;
  const isNight = state.timePhase === 'NIGHT';
  const arc = DAY_ARC_POS[state.timePhase];

  const textTone = isNight
    ? 'text-[#fdfbf4] hud-text-night'
    : 'text-[#3f2f25] hud-text-day';
  const subTone = isNight
    ? 'text-[#e9e6f5] hud-text-night'
    : 'text-[#5b483b] hud-text-day';

  return (
    <header
      className="game-hud pointer-events-none absolute inset-x-0 top-0 z-30 w-full px-3 sm:px-5 pt-2 pb-4"
      style={{
        background: isNight
          ? 'linear-gradient(180deg, rgba(25, 31, 62, 0.72) 0%, rgba(25, 31, 62, 0.25) 70%, rgba(25, 31, 62, 0) 100%)'
          : 'linear-gradient(180deg, rgba(253, 251, 244, 0.78) 0%, rgba(253, 251, 244, 0.34) 70%, rgba(253, 251, 244, 0) 100%)',
      }}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-1 md:flex-row md:items-center md:justify-between md:gap-4">
        {/* Row 1 (Left on Desktop): Title · Season · Day · Day-Arc + Time · Weather */}
        <div
          className={`pointer-events-auto flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs sm:text-sm ${textTone}`}
        >
          <button
            type="button"
            onClick={onBackToTitle}
            className="font-story inline-flex min-h-[44px] items-center gap-1.5 text-base sm:text-lg font-bold hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            title="กลับหน้าปก"
          >
            <Home className="h-4 w-4 shrink-0" />
            <span className="max-w-[32vw] md:max-w-[12vw] truncate" dir="auto">{state.avatar?.name||'สวนผักลูน่า'}</span>
          </button>

          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="font-semibold whitespace-nowrap">{season.nameTh}</span>

          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="tabular-nums font-medium whitespace-nowrap">
            วันที่ {state.dayOfSeason}/7
          </span>

          <span aria-hidden="true" className="opacity-50">·</span>

          {/* Mini Day-Arc (Sun/Moon sliding on curve via transform) */}
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <svg
              width="52"
              height="22"
              viewBox="0 0 52 22"
              className="shrink-0 overflow-visible"
              aria-hidden="true"
            >
              <path
                d="M5 18 Q26 1 47 18"
                fill="none"
                stroke={isNight ? 'rgba(255,248,220,0.45)' : 'rgba(92,70,56,0.35)'}
                strokeWidth="1.5"
                strokeDasharray="2.5 2.5"
              />
              <g
                style={{
                  transform: `translate(${arc.x}px, ${arc.y}px)`,
                  transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {arc.isMoon ? (
                  <path
                    d="M3 -5 A5.5 5.5 0 1 0 5 4 A4.2 4.2 0 1 1 3 -5 Z"
                    fill="#FCE694"
                    stroke="#5c4538"
                    strokeWidth="0.9"
                  />
                ) : (
                  <circle
                    cx="0"
                    cy="0"
                    r="4.8"
                    fill={state.timePhase === 'EVENING' ? '#F29A63' : '#F8CE58'}
                    stroke="#5c4538"
                    strokeWidth="1"
                  />
                )}
              </g>
            </svg>
            <span className="font-medium">{timeInfo.nameTh}</span>
          </span>

          <span aria-hidden="true" className="opacity-50">·</span>

          {/* Current Weather + Tomorrow Forecast */}
          <span
            className="inline-flex items-center gap-1 font-medium whitespace-nowrap"
            title={`${weather.effectTh} | พยากรณ์พรุ่งนี้: ${tomorrow.nameTh}`}
          >
            <WeatherIcon weather={state.weather} size={18} />
            <span>{weather.nameTh}</span>
            <span className={`hidden lg:inline text-xs ${subTone}`}>
              (พรุ่งนี้: {tomorrow.nameTh})
            </span>
          </span>
        </div>

        {/* Row 2 (Right on Desktop): Energy · Coins · Audio · Settings · Sleep */}
        <div
          className={`pointer-events-auto flex items-center justify-between md:justify-end gap-2 sm:gap-3.5 shrink-0 ${textTone}`}
        >
          <div className="flex items-center gap-1 sm:gap-4">
            {/* Energy Meter with explicit label & tabular nums (>= 12px) */}
            <div
              className="flex items-center gap-1.5"
              title="พลังงานสำหรับการทำสวน (ฟื้นฟูเต็มเมื่อเข้านอน)"
            >
              <Zap
                className={`h-4 w-4 shrink-0 ${
                  lowEnergy ? 'text-[#e87c4b]' : 'text-[#549266]'
                }`}
              />
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 text-xs leading-none">
                  <span className="hidden lg:inline">พลังงาน</span>
                  <span className="tabular-nums font-bold">
                    {state.energy}/{state.maxEnergy}
                  </span>
                </div>
                <div className="mt-1 h-2 w-10 lg:w-22 overflow-hidden rounded-full bg-black/20">
                  <div
                    className="h-full rounded-full transition-transform duration-200 origin-left"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, energyPct / 100))})`,
                      backgroundColor: lowEnergy ? '#df7b4b' : '#58a36d',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Coins */}
            <div className="flex items-center gap-1 text-sm sm:text-base font-bold tabular-nums whitespace-nowrap">
              <Coins className="h-4 w-4 text-[#e0a63a] shrink-0" />
              <span>{state.coins.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff3d6] text-rose-700 shrink-0 cursor-pointer" aria-label="ของขวัญประจำวัน" onClick={openGifts}>
              <Gift size={20}/>{gifts(state).some(g=>g.ready&&!state.rewards.claimed.includes(g.id))&&<span className="absolute top-1 right-1 rounded-full bg-rose-500 h-2 w-2"/>}
            </button>
            {/* Audio Toggle >= 44x44px */}
            <button
              type="button"
              onClick={onToggleSound}
              className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors cursor-pointer shrink-0 ${
                isNight
                  ? 'bg-[#2b3561]/70 text-[#fdfbf4] hover:bg-[#3a477d]/85'
                  : 'bg-[#fdfbf4]/75 text-[#46362c] hover:bg-[#fdfbf4]'
              }`}
              aria-label={state.soundEnabled ? 'ปิดเสียงประกอบ' : 'เปิดเสียงประกอบ'}
              title={state.soundEnabled ? 'ปิดเสียงประกอบ' : 'เปิดเสียงประกอบ'}
            >
              {state.soundEnabled ? (
                <Volume2 className="h-5 w-5 text-[#549266]" />
              ) : (
                <VolumeX className="h-5 w-5 opacity-70" />
              )}
            </button>

            {/* Settings Toggle >= 44x44px */}
            <button
              type="button"
              onClick={onOpenSettings}
              className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors cursor-pointer shrink-0 ${
                isNight
                  ? 'bg-[#2b3561]/70 text-[#fdfbf4] hover:bg-[#3a477d]/85'
                  : 'bg-[#fdfbf4]/75 text-[#46362c] hover:bg-[#fdfbf4]'
              }`}
              aria-haspopup="dialog"
              aria-label="วิธีเล่นและตั้งค่า"
              title="วิธีเล่นและตั้งค่า"
            >
              <Settings className="h-5 w-5" />
            </button>

            {/* Primary Sleep Action >= 44px tall, compact on 390px mobile */}
            <button
              type="button"
              onClick={onRequestSleep}
              aria-haspopup="dialog"
              className={`relative flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer ${
                lowEnergy || highlightSleep
                  ? 'bg-[#df7b4b] hover:bg-[#cc693a]'
                  : 'bg-[#5d6d9e] hover:bg-[#4c5c8a]'
              }`}
            >
              {highlightSleep && (
                <span
                  className="pointer-events-none absolute -inset-1 rounded-2xl border-2 border-[#fce488] animate-tutorial-pulse"
                  aria-hidden="true"
                />
              )}
              <Moon className="h-4 w-4 shrink-0" />
              <span className="max-[420px]:sr-only lg:hidden">นอน</span>
              <span className="hidden lg:inline">เข้านอนข้ามวัน</span>
            </button>
          </div>
        </div>
      </div>

      {/* C-3: Gentle non-blocking night sleep hint */}
      {isNight && (
        <div className="mx-auto mt-1.5 hidden md:flex w-full max-w-[1440px] justify-end">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#f5d57e]/50 bg-[#1f264c]/85 px-3 py-1 text-xs font-medium text-[#fdf6e2] shadow-sm">
            <Moon className="h-3.5 w-3.5 text-[#fce488] shrink-0" />
            <span>ค่ำแล้ว ไปนอนพักผ่อนกันเถอะ</span>
          </div>
        </div>
      )}
    </header>
  );
};
