import {tip} from '../../game/lessons';
import React, { useMemo } from 'react';
import { Droplets, Sparkles } from 'lucide-react';
import { CROP_MAP, LAND_ZONES } from '../../game/data';
import { getAffectedIndices, getEffectiveGrowDays } from '../../game/engine';
import {
  FloatingFeedback,
  GameState,
  PlotActionEffect,
} from '../../game/types';
import { CropIllustration, GrowthStageArt } from '../StorybookArt';

interface PlotBoardProps {
  state: GameState;
  hoveredPlotIndex: number | null;
  feedbacks: FloatingFeedback[];
  actionEffects: PlotActionEffect[];
  onClickPlot: (plotIndex: number) => void;
  onClickExpandSign: () => void;
  onHoverPlot: (plotIndex: number | null) => void;
}

/**
 * A-4: Fixed 6-column storybook PlotBoard
 * - Always 6 columns (`grid-template-columns: repeat(6, var(--cell))`), never reflows to 3 cols
 * - Renders ONLY unlocked zones as real soil plots; locked zones are open grass meadow
 * - Optically centers the unlocked bounding box via CSS transform with smooth transition
 * - Displays ONE wooden signpost next to the next unlockable zone
 * - No 10px "เก็บได้!" badge or 10px fraction; uses floating sparkle + progress dots/ring
 */
export const PlotBoard: React.FC<PlotBoardProps> = ({
  state,
  hoveredPlotIndex,
  feedbacks,
  actionEffects,
  onClickPlot,
  onClickExpandSign,
  onHoverPlot,
}) => {
  const coach=state.lesson.status==='active'?tip(state).index:undefined;
  const hasWhiteFence = state.placedDecors.includes('white_fence');

  // Bounding box of unlocked plots (in 6x4 grid coordinates)
  // Zone 1: cols 0..2 (3), rows 0..2 (3)
  // Zone 2: cols 0..4 (5), rows 0..2 (3)
  // Zone 3: cols 0..4 (5), rows 0..3 (4)
  // Zone 4: cols 0..5 (6), rows 0..3 (4)
  const unlockedBounds = useMemo(() => {
    const unlocked = state.plots.filter((p) => p.zone <= state.unlockedZones);
    const maxCol = Math.max(...unlocked.map((p) => p.col));
    const maxRow = Math.max(...unlocked.map((p) => p.row));
    return {
      cols: maxCol + 1,
      rows: maxRow + 1,
    };
  }, [state.plots, state.unlockedZones]);

  // Optical centering shift for the 6x4 grid so the unlocked cluster sits dead-center
  const offsetXCells = (6 - unlockedBounds.cols) / 2;
  const offsetYCells = (4 - unlockedBounds.rows) / 2;

  // Next unlockable zone info for the single wooden signpost
  const nextZone = LAND_ZONES.find((z) => z.zone === state.unlockedZones + 1);
  // Position of signpost in grid col/row (1-indexed CSS grid area)
  const signGridPos = useMemo(() => {
    if (!nextZone) return null;
    if (nextZone.zone === 2) return { col: 4, row: 2 }; // East of 3x3
    if (nextZone.zone === 3) return { col: 3, row: 4 }; // South of 5x3
    return { col: 6, row: 2 }; // Far-east col 6
  }, [nextZone]);

  // Hover preview set for upgraded Hoe / Watering Can / Harvest Basket
  const previewIndices = useMemo(() => {
    if (hoveredPlotIndex === null) return new Set<number>();
    const plot = state.plots[hoveredPlotIndex];
    if (!plot || plot.zone > state.unlockedZones) return new Set<number>();

    let level: 1 | 2 | 3 = 1;
    if (state.activeTool === 'HOE') level = state.tools.hoe;
    else if (state.activeTool === 'WATER') level = state.tools.water;
    else if (state.activeTool === 'HARVEST') level = state.tools.basket;
    else return new Set<number>([hoveredPlotIndex]);

    return new Set(
      getAffectedIndices(hoveredPlotIndex, level, state.plots, state.unlockedZones)
    );
  }, [
    hoveredPlotIndex,
    state.activeTool,
    state.tools,
    state.plots,
    state.unlockedZones,
  ]);

  return (
    <div className="relative z-20 flex items-center justify-center pointer-events-none select-none">
      {/* Centering transform wrapper — animates smoothly when expanding land */}
      <div
        className="relative transition-transform duration-500 ease-out"
        style={{
          transform: `translate(calc(${offsetXCells} * (var(--cell) + 6px)), calc(${offsetYCells} * (var(--cell) + 6px)))`,
        }}
      >
        {/* Wooden / Pastel White Fence Frame wrapping strictly the unlocked rectangle */}
        <div
          className="pointer-events-none absolute -inset-2.5 rounded-3xl"
          style={{
            width: `calc(${unlockedBounds.cols} * var(--cell) + ${(unlockedBounds.cols - 1) * 6}px + 20px)`,
            height: `calc(${unlockedBounds.rows} * var(--cell) + ${(unlockedBounds.rows - 1) * 6}px + 20px)`,
            backgroundColor: hasWhiteFence
              ? 'rgba(255, 250, 240, 0.42)'
              : 'rgba(196, 164, 122, 0.28)',
            border: hasWhiteFence
              ? '3px solid #fdf8ee'
              : '3px solid #a87f56',
            boxShadow: hasWhiteFence
              ? '0 8px 20px -6px rgba(70,54,44,0.22), inset 0 0 0 2px #d9c8ae'
              : '0 8px 20px -6px rgba(70,54,44,0.24), inset 0 0 0 2px rgba(235,214,182,0.55)',
          }}
        >
          {/* Corner fence posts */}
          {[
            '-top-2 -left-2',
            '-top-2 -right-2',
            '-bottom-2 -left-2',
            '-bottom-2 -right-2',
          ].map((corner, i) => (
            <span
              key={i}
              className={`absolute ${corner} h-3.5 w-3.5 rounded-sm border`}
              style={{
                backgroundColor: hasWhiteFence ? '#fffaf0' : '#b7895c',
                borderColor: '#5b4437',
              }}
            />
          ))}
        </div>

        {/* Fixed 6-column grid (NEVER reflows to 3 columns) */}
        <div
          className="relative grid gap-[6px]"
          style={{
            gridTemplateColumns: 'repeat(6, var(--cell))',
            gridTemplateRows: 'repeat(4, var(--cell))',
          }}
        >
          {state.plots.map((plot) => {
            const isLocked = plot.zone > state.unlockedZones;

            if (isLocked) {
              // Locked cells remain open meadow (no individual padlocks)
              return (
                <div
                  key={plot.index}
                  className="pointer-events-none"
                  style={{ width: 'var(--cell)', height: 'var(--cell)' }}
                  aria-hidden="true"
                />
              );
            }

            const crop = plot.cropId ? CROP_MAP[plot.cropId] : null;
            const effectiveGrowDays = crop ? getEffectiveGrowDays(plot, crop) : 0;
            const isMature = Boolean(crop && plot.growthDays >= effectiveGrowDays);
            const isPreview = previewIndices.has(plot.index);

            const plotFeedbacks = feedbacks.filter(
              (f) => f.plotIndex === plot.index
            );
            const tileFx = actionEffects.filter(
              (fx) => fx.plotIndex === plot.index
            );
            const latestFx = tileFx[tileFx.length - 1];

            return (
              <button
                key={plot.index}
                type="button"
                data-coach={coach===plot.index} data-plot={plot.index}
                onClick={() => onClickPlot(plot.index)}
                onMouseEnter={() => onHoverPlot(plot.index)}
                onMouseLeave={() => onHoverPlot(null)}
                className={`pointer-events-auto group relative flex items-center justify-center rounded-xl border-2 transition-transform duration-150 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df7b4b] ${
                  isPreview ? 'scale-[1.04] z-10' : 'hover:-translate-y-0.5'
                } ${latestFx?.kind === 'hoe' ? 'animate-tile-squish' : ''}`}
                style={{
                  width: 'var(--cell)',
                  height: 'var(--cell)',
                  gridColumn:plot.col+1,gridRow:plot.row+1,
                  minWidth: '44px',
                  minHeight: '44px',
                  backgroundColor: plot.tilled ? '#c9a681' : '#cfe0be',
                  borderColor: isPreview
                    ? '#df7b4b'
                    : isMature
                    ? '#549266'
                    : plot.tilled
                    ? plot.watered
                      ? '#7a563b'
                      : '#ad8860'
                    : '#9eb887',
                  boxShadow: plot.tilled
                    ? 'inset 0 4px 7px rgba(70, 54, 44, 0.22), 0 2px 0 rgba(255,248,236,0.45)'
                    : 'inset 0 2px 4px rgba(255,255,255,0.45)',
                }}
                aria-label={(() => {
                  const plotNum = `แปลงที่ ${plot.index + 1}`;
                  const waterText = plot.watered ? 'รดน้ำแล้ว' : 'ยังไม่รดน้ำ';
                  const fertText = plot.fertilized ? ', ใส่ปุ๋ยวิเศษแล้ว' : '';
                  const offSeasonText = plot.seasonPenalty ? ', นอกฤดู (+1 วัน)' : '';
                  if (crop) {
                    const progress = plot.growthDays / Math.max(1, effectiveGrowDays);
                    const stageText = isMature
                      ? `พร้อมเก็บเกี่ยว${plot.quality === 'golden' ? ' เกรดดาว' : ''}`
                      : plot.growthDays === 0
                      ? `ระยะเมล็ด (0/${effectiveGrowDays} วัน)`
                      : progress < 0.5
                      ? `ระยะต้นอ่อน (${plot.growthDays}/${effectiveGrowDays} วัน)`
                      : `กำลังเติบโต (${plot.growthDays}/${effectiveGrowDays} วัน)`;
                    return `${plotNum}: ${crop.nameTh} ${stageText}, ${waterText}${fertText}${offSeasonText}`;
                  }
                  if (plot.tilled) {
                    return `${plotNum}: แปลงดินพรวนแล้ว ว่าง, ${waterText}${fertText}`;
                  }
                  return `${plotNum}: พื้นหญ้า ยังไม่ได้พรวนดิน`;
                })()}
              >
                {/* Moist soil crossfade overlay (compositor-only opacity transition!) */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-[10px] transition-opacity duration-300"
                  style={{
                    backgroundColor: '#9a7355',
                    boxShadow: 'inset 0 4px 8px rgba(48, 30, 18, 0.28)',
                    opacity: plot.tilled && plot.watered ? 1 : 0,
                  }}
                />

                {/* Tilled furrow texture */}
                {plot.tilled && (
                  <div className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-col gap-1.5 opacity-25">
                    <div className="h-[2px] rounded-full bg-[#4a3425]" />
                    <div className="h-[2px] rounded-full bg-[#4a3425]" />
                    <div className="h-[2px] rounded-full bg-[#4a3425]" />
                  </div>
                )}

                {/* Untilled soft meadow grass tuft */}
                {!plot.tilled && (
                  <svg
                    width="24"
                    height="18"
                    viewBox="0 0 28 22"
                    className="pointer-events-none opacity-60"
                    aria-hidden="true"
                  >
                    <path
                      d="M7 18 Q9 10 6 6 M14 18 Q14 8 15 4 M21 18 Q19 10 23 7"
                      stroke="#6d9663"
                      strokeWidth="2"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                )}

                {/* Fertilized rotating sparkle halo */}
                {plot.fertilized && (
                  <svg
                    viewBox="0 0 64 64"
                    className="pointer-events-none absolute inset-0.5 h-[calc(100%-4px)] w-[calc(100%-4px)] animate-fert-spin opacity-85"
                    aria-hidden="true"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r="27"
                      fill="none"
                      stroke="#f6cf65"
                      strokeWidth="1.6"
                      strokeDasharray="4 9"
                    />
                    <circle cx="32" cy="5" r="2.2" fill="#fce488" />
                    <circle cx="59" cy="32" r="2" fill="#fce488" />
                  </svg>
                )}

                {/* Golden star quality radial aura */}
                {isMature && plot.quality === 'golden' && (
                  <div
                    className="pointer-events-none absolute inset-1 rounded-full animate-sparkle"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(252,226,122,0.52) 0%, rgba(252,226,122,0) 70%)',
                    }}
                  />
                )}

                {/* Crop & Soft Ground Shadow */}
                {crop && (
                  <div
                    className={`relative z-10 flex flex-col items-center justify-center scale-[0.76] sm:scale-95 ${
                      latestFx?.kind === 'plant' ? 'animate-seed-pop' : ''
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute bottom-0.5 h-2.5 w-8 rounded-full"
                      style={{ backgroundColor: 'rgba(54, 38, 28, 0.24)' }}
                    />
                    {state.weather==='STARFALL'&&state.timePhase==='NIGHT'&&crop.isHybrid&&<i aria-hidden className="star-crop">✦</i>}
                    <GrowthStageArt
                      cropId={crop.id}
                      growthDays={plot.growthDays}
                      growDays={effectiveGrowDays}
                      quality={plot.quality}
                    />
                  </div>
                )}

                {/* Watered droplet indicator (--accent-water: #69A8D6) */}
                {plot.watered && (
                  <span
                    className="pointer-events-none absolute top-1 right-1 z-10 flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-[#e8f5fc]/95 shadow-xs"
                    style={{ color: '#69A8D6' }}
                    title="รดน้ำแล้ว"
                  >
                    <Droplets className="h-3 w-3" />
                  </span>
                )}

                {/* Ready-to-harvest floating sparkle icon (replaces tiny 10px "เก็บได้!" badge) */}
                {isMature && (
                  <span
                    className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 animate-float"
                    aria-hidden="true"
                  >
                    <Sparkles
                      className="h-4 w-4 drop-shadow-xs"
                      style={{
                        color: plot.quality === 'golden' ? '#e5a424' : '#f4cf58',
                        fill: plot.quality === 'golden' ? '#fce27d' : '#fff3b8',
                      }}
                    />
                  </span>
                )}

                {/* Growing crop progress dots (replaces tiny 10px fraction text) */}
                {crop && !isMature && (
                  <div
                    className="pointer-events-none absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2 items-center gap-[3px] rounded-full bg-[#46362c]/55 px-1.5 py-[2px]"
                    aria-hidden="true"
                  >
                    {Array.from({ length: effectiveGrowDays }, (_, d) => (
                      <span
                        key={d}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor:
                            d < plot.growthDays ? '#a8e49c' : 'rgba(255,255,255,0.42)',
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Action Burst Effects (Hoe dust / Water splash / Fertilizer stars / Harvest fly-arc) */}
                {tileFx.map((fx) => {
                  if (fx.kind === 'harvest' && fx.cropId) {
                    return (
                      <div
                        key={fx.id}
                        className="pointer-events-none absolute left-1/2 top-0 z-40 animate-harvest-arc"
                      >
                        <CropIllustration cropId={fx.cropId} size={38} />
                      </div>
                    );
                  }
                  if (fx.kind === 'hoe') {
                    return (
                      <svg
                        key={fx.id}
                        viewBox="0 0 64 64"
                        className="pointer-events-none absolute inset-0 z-30 h-full w-full animate-burst-out"
                      >
                        <circle cx="18" cy="22" r="4" fill="#c79e74" />
                        <circle cx="48" cy="20" r="3.5" fill="#b48a60" />
                        <circle cx="22" cy="48" r="3" fill="#d6b48b" />
                        <circle cx="46" cy="46" r="4" fill="#c79e74" />
                      </svg>
                    );
                  }
                  if (fx.kind === 'water') {
                    return (
                      <svg
                        key={fx.id}
                        viewBox="0 0 64 64"
                        className="pointer-events-none absolute inset-0 z-30 h-full w-full animate-burst-out"
                      >
                        <circle cx="20" cy="20" r="3.5" fill="#7fc2eb" />
                        <circle cx="44" cy="18" r="4" fill="#a8d8f5" />
                        <circle cx="32" cy="14" r="3" fill="#69A8D6" />
                        <circle cx="48" cy="40" r="3" fill="#7fc2eb" />
                      </svg>
                    );
                  }
                  if (fx.kind === 'fertilizer') {
                    return (
                      <svg
                        key={fx.id}
                        viewBox="0 0 64 64"
                        className="pointer-events-none absolute inset-0 z-30 h-full w-full animate-burst-out"
                      >
                        <path d="M18 18 L20 12 L22 18 L28 20 L22 22 L20 28 L18 22 L12 20 Z" fill="#fae078" />
                        <path d="M44 26 L46 21 L48 26 L53 28 L48 30 L46 35 L44 30 L39 28 Z" fill="#f7b7d2" />
                      </svg>
                    );
                  }
                  return null;
                })}

                {/* Floating action toast text (>= 12px) */}
                {plotFeedbacks.map((fb) => (
                  <span
                    key={fb.id}
                    role="status"
                    aria-live="polite"
                    className={`pointer-events-none absolute left-1/2 -top-2 z-40 whitespace-nowrap rounded-lg px-2 py-0.5 text-xs font-bold shadow-sm animate-float-up ${
                      fb.tone === 'coin'
                        ? 'bg-[#fef6dc] text-[#9c6610]'
                        : fb.tone === 'water'
                        ? 'bg-[#e6f4fc] text-[#2e6c9e]'
                        : fb.tone === 'magic'
                        ? 'bg-[#f4e8fb] text-[#6d3d91]'
                        : fb.tone === 'warn'
                        ? 'bg-[#fceae4] text-[#a34224]'
                        : 'bg-[#e8f5ea] text-[#2e6b3f]'
                    }`}
                  >
                    {fb.text}
                  </span>
                ))}
              </button>
            );
          })}

          {/* Single Wooden Expansion Signpost at the next unlockable zone */}
          {nextZone && signGridPos && (
            <button
              type="button"
              onClick={onClickExpandSign}
              className="pointer-events-auto group z-20 flex flex-col items-center justify-center transition-transform duration-150 hover:-translate-y-1 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#df7b4b]"
              style={{
                gridColumn: `${signGridPos.col} / span 1`,
                gridRow: `${signGridPos.row} / span 1`,
                minWidth: '44px',
                minHeight: '44px',
              }}
              aria-haspopup="dialog"
              aria-label={`ขยายพื้นที่: ${nextZone.nameTh} ราคา ${nextZone.price} เหรียญ`}
              title={`ขยายพื้นที่: ${nextZone.nameTh} (${nextZone.price} เหรียญ)`}
            >
              <div className="relative flex flex-col items-center">
                <div className="rounded-xl border-2 border-[#7c5838] bg-[#f7ead1] px-2.5 py-1.5 text-center shadow-sm group-hover:bg-[#fff5e2] whitespace-nowrap">
                  <div className="font-story text-xs font-bold text-[#46362c] leading-tight">
                    ขยายแปลง
                  </div>
                  <div className="text-xs font-semibold tabular-nums text-[#b56634] leading-tight">
                    {nextZone.price} เหรียญ
                  </div>
                </div>
                {/* Wooden stake post */}
                <div className="h-3.5 w-2 rounded-b-sm border-x-2 border-b-2 border-[#7c5838] bg-[#b6895b]" />
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
