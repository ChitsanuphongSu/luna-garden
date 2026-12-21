import React, { useEffect, useState } from 'react';
import { Droplets, Heart } from 'lucide-react';
import { PETS } from '../../game/data';
import { GameState } from '../../game/types';
import { PetSprite } from '../StorybookArt';

interface ScenePetsProps {
  state: GameState;
  mochiWateringBurst: number[]; // Non-empty briefly upon waking up if Mochi watered plots
  onPetClick: (petId: 'mochi' | 'pangpond' | 'marmalade') => void;
}

type PetId = 'mochi' | 'pangpond' | 'marmalade';

interface PetMotion {
  x: number; // viewport % left (kept outside PlotBoard center!)
  y: number; // viewport % top
  facing: 'left' | 'right';
  walking: boolean;
  durationSec: number;
}

/**
 * Perimeter meadow waypoints that NEVER overlap the central PlotBoard
 * (PlotBoard occupies roughly x: 25%..75%, y: 33%..76%)
 */
const PERIMETER_WAYPOINTS: { x: number; y: number }[] = [
  { x: 9, y: 42 },
  { x: 13, y: 56 },
  { x: 11, y: 70 },
  { x: 17, y: 79 },
  { x: 34, y: 80 },
  { x: 64, y: 80 },
  { x: 84, y: 76 },
  { x: 88, y: 60 },
  { x: 86, y: 44 },
  { x: 24, y: 29 },
  { x: 74, y: 29 },
];

/** Cozy sleeping spots right beside Luna Cottage (back-left) at evening/night */
const COTTAGE_SLEEP_SPOTS: Record<PetId, { x: number; y: number }> = {
  mochi: { x: 16, y: 36 },
  pangpond: { x: 11, y: 40 },
  marmalade: { x: 21, y: 38 },
};

const INITIAL_MOTIONS: Record<PetId, PetMotion> = {
  mochi: { x: 14, y: 66, facing: 'right', walking: false, durationSec: 2.5 },
  pangpond: { x: 84, y: 64, facing: 'left', walking: false, durationSec: 2.8 },
  marmalade: { x: 75, y: 30, facing: 'left', walking: false, durationSec: 3.1 },
};

export const ScenePets: React.FC<ScenePetsProps> = ({
  state,
  mochiWateringBurst,
  onPetClick,
}) => {
  const [motions, setMotions] = useState<Record<PetId, PetMotion>>(INITIAL_MOTIONS);
  const [heartPop, setHeartPop] = useState<Record<PetId, number>>({
    mochi: 0,
    pangpond: 0,
    marmalade: 0,
  });

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isSleepTime =
    state.timePhase === 'EVENING' || state.timePhase === 'NIGHT';

  // Morning Mochi watering dash animation!
  const isMochiDashing = mochiWateringBurst.length > 0 && !isSleepTime && !reducedMotion;

  useEffect(() => {
    if (isMochiDashing) {
      setMotions((prev) => ({
        ...prev,
        mochi: {
          x: 24,
          y: 52,
          facing: 'right',
          walking: true,
          durationSec: 1.1,
        },
      }));
    }
  }, [isMochiDashing]);

  // Evening/Night: all pets stroll peacefully next to Luna Cottage to nap
  useEffect(() => {
    if (isSleepTime) {
      setMotions((prev) => ({
        mochi: {
          ...prev.mochi,
          x: COTTAGE_SLEEP_SPOTS.mochi.x,
          y: COTTAGE_SLEEP_SPOTS.mochi.y,
          facing: 'right',
          walking: false,
          durationSec: 2.4,
        },
        pangpond: {
          ...prev.pangpond,
          x: COTTAGE_SLEEP_SPOTS.pangpond.x,
          y: COTTAGE_SLEEP_SPOTS.pangpond.y,
          facing: 'right',
          walking: false,
          durationSec: 2.6,
        },
        marmalade: {
          ...prev.marmalade,
          x: COTTAGE_SLEEP_SPOTS.marmalade.x,
          y: COTTAGE_SLEEP_SPOTS.marmalade.y,
          facing: 'left',
          walking: false,
          durationSec: 2.8,
        },
      }));
      return;
    }

    if (reducedMotion) {
      return;
    }

    // Daytime autonomous wandering every 3.5-5.5 seconds using transform only
    const timers: number[] = [];
    const petIds: PetId[] = ['mochi', 'pangpond', 'marmalade'];

    petIds.forEach((petId, idx) => {
      if (!state.pets[petId].owned) return;

      const scheduleNext = () => {
        const delayMs = 3200 + Math.random() * 2600 + idx * 400;
        const t = window.setTimeout(() => {
          const target =
            PERIMETER_WAYPOINTS[
              Math.floor(Math.random() * PERIMETER_WAYPOINTS.length)
            ];
          const durationSec = 2.2 + Math.random() * 1.6;

          setMotions((prev) => {
            const cur = prev[petId];
            return {
              ...prev,
              [petId]: {
                x: target.x,
                y: target.y,
                facing: target.x >= cur.x ? 'right' : 'left',
                walking: true,
                durationSec,
              },
            };
          });

          // Stop hopping once arrived
          const stopTimer = window.setTimeout(() => {
            setMotions((prev) => ({
              ...prev,
              [petId]: { ...prev[petId], walking: false },
            }));
          }, durationSec * 1000);
          timers.push(stopTimer);

          scheduleNext();
        }, delayMs);
        timers.push(t);
      };

      scheduleNext();
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [
    isSleepTime,
    reducedMotion,
    state.pets.mochi.owned,
    state.pets.pangpond.owned,
    state.pets.marmalade.owned,
  ]);

  const handleClick = (petId: PetId) => {
    setHeartPop((prev) => ({ ...prev, [petId]: prev[petId] + 1 }));
    onPetClick(petId);
  };

  const ownedPets = PETS.filter((p) => state.pets[p.id].owned);

  return (
    <div className="pointer-events-none absolute inset-0 z-25 overflow-hidden">
      {ownedPets.map((petDef) => {
        const pState = state.pets[petDef.id];
        const m = motions[petDef.id];
        const popCount = heartPop[petDef.id];
        const mochiSplash = petDef.id === 'mochi' && isMochiDashing;

        return (
          <div
            key={petDef.id}
            className="pointer-events-none absolute left-0 top-0"
            style={{
              width: '100%',
              height: '100%',
              transform: `translate3d(${m.x}%, ${m.y}%, 0)`,
              transition: reducedMotion
                ? 'none'
                : `transform ${m.durationSec}s cubic-bezier(0.37, 0, 0.63, 1)`,
            }}
          >
            <button
              type="button"
              onClick={() => handleClick(petDef.id)}
              className="pointer-events-auto group relative -translate-x-1/2 -translate-y-1/2 flex min-h-[48px] min-w-[48px] flex-col items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#df7b4b] rounded-full"
              title={`${petDef.nameTh} (${
                pState.pettedToday
                  ? `สนิท Lv.${pState.affection}`
                  : 'คลิกลูบหัวรับโบนัส!'
              })`}
              aria-label={`ลูบหัว${petDef.nameTh}`}
            >
              {/* Unpetted gentle heart invitation */}
              {!pState.pettedToday && !isSleepTime && (
                <span className="pointer-events-none absolute -top-2 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-[#fdfbf4]/90 shadow-xs animate-float">
                  <Heart className="h-3.5 w-3.5 fill-[#e67c93] text-[#e67c93]" />
                </span>
              )}

              {/* Sleeping Zzz at evening/night */}
              {isSleepTime && (
                <span className="pointer-events-none absolute -top-4 right-0 font-story text-xs font-bold text-[#fdf7e2] hud-text-night animate-zzz">
                  Zzz
                </span>
              )}

              {/* Mochi Morning Watering Dash Splash */}
              {mochiSplash && (
                <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-xl bg-[#e8f5fc]/95 border border-[#8cc2e6] px-2.5 py-1 text-xs font-semibold text-[#2d6c9c] shadow-sm whitespace-nowrap">
                  <Droplets className="h-3.5 w-3.5 text-[#5a9ed1]" />
                  <span>โมจิช่วยรดน้ำ {mochiWateringBurst.length} แปลง!</span>
                </div>
              )}

              {/* Heart burst on click */}
              {popCount > 0 && (
                <span
                  key={popCount}
                  className="pointer-events-none absolute -top-3 left-1/2 z-30 animate-float-up"
                >
                  <Heart className="h-5 w-5 fill-[#e36b86] text-[#e36b86]" />
                </span>
              )}

              {/* Pet Sprite with horizontal flip and walking hop */}
              <div
                style={{
                  transform: m.facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)',
                  transition: 'transform 200ms ease',
                }}
              >
                <div className={m.walking && !isSleepTime ? 'animate-pet-hop' : ''}>
                  <PetSprite
                    petId={petDef.id}
                    size={54}
                    sleeping={isSleepTime}
                  />
                </div>
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
};
