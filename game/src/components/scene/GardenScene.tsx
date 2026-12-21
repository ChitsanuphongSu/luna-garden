import React from 'react';
import {
  getCompletableOrderCount,
  getUnclaimedMilestoneCount,
} from '../../game/engine';
import {
  FloatingFeedback,
  GameState,
  ModalTab,
  PlotActionEffect,
} from '../../game/types';
import { PlotBoard } from './PlotBoard';
import { SceneDecorations } from './SceneDecorations';
import { ScenePets } from './ScenePets';
import {
  CELESTIAL_ARC,
  HILL_PALETTES,
  SKY_PALETTES,
  TIME_PHASES,
} from './scenePalettes';
import { WeatherParticles } from './WeatherParticles';

interface GardenSceneProps {
  state: GameState;
  hoveredPlotIndex: number | null;
  feedbacks: FloatingFeedback[];
  actionEffects: PlotActionEffect[];
  mochiWateringBurst: number[];
  onClickPlot: (plotIndex: number) => void;
  onClickExpandSign: () => void;
  onHoverPlot: (plotIndex: number | null) => void;
  onPetClick: (petId: 'mochi' | 'pangpond' | 'marmalade') => void;
  onAssignDecorToSlot: (slotId: string, decorId: string | null) => void;
  onOpenDecorShop: () => void;
  onOpenModal: (tab: ModalTab) => void;
  onRequestSleep: () => void;
}

const INK = '#5c4538';

const STARS = [
  { x: 180, y: 78, r: 2.2, d: '0s' },
  { x: 340, y: 120, r: 1.8, d: '0.6s' },
  { x: 520, y: 64, r: 2.5, d: '1.1s' },
  { x: 690, y: 112, r: 1.9, d: '0.3s' },
  { x: 860, y: 72, r: 2.4, d: '1.5s' },
  { x: 1030, y: 118, r: 1.8, d: '0.8s' },
  { x: 1320, y: 82, r: 2.3, d: '1.2s' },
  { x: 1450, y: 134, r: 1.7, d: '0.4s' },
];

/**
 * A-2: 14-Layer Living Storybook GardenScene
 * Full-bleed SVG (viewBox 0 0 1600 900, preserveAspectRatio="xMidYMax slice") + HTML interactive layers
 */
export const GardenScene: React.FC<GardenSceneProps> = ({
  state,
  hoveredPlotIndex,
  feedbacks,
  actionEffects,
  mochiWateringBurst,
  onClickPlot,
  onClickExpandSign,
  onHoverPlot,
  onPetClick,
  onAssignDecorToSlot,
  onOpenDecorShop,
  onOpenModal,
  onRequestSleep,
}) => {
  const hills = HILL_PALETTES[state.season];
  const skySeason = SKY_PALETTES[state.season];
  const celestial = CELESTIAL_ARC[state.timePhase];
  const isEvening = state.timePhase === 'EVENING';
  const isNight = state.timePhase === 'NIGHT';
  const isNightOrEvening = isEvening || isNight;
  const isRainy = state.weather === 'RAINY';
  const isStarfall = state.weather === 'STARFALL';

  const readyOrders = getCompletableOrderCount(state);
  const unclaimedMilestones = getUnclaimedMilestoneCount(state);

  return (
    <main className="relative h-full w-full overflow-hidden">
      {/* ===================================================================== */}
      {/* LAYERS 1..9 & 12: Multi-Layer Illustrated Storybook SVG World         */}
      {/* ===================================================================== */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMax slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="false"
        role="img"
        aria-label="ฉากสวนผักลูน่าสไตล์หนังสือนิทานสีพาสเทล"
      >
        <defs>
          {/* Layer 1: 4 Sky Gradients for compositor-only opacity crossfade */}
          {TIME_PHASES.map((phase) => (
            <linearGradient
              key={phase}
              id={`sky-${phase}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={skySeason[phase].top} />
              <stop offset="65%" stopColor={skySeason[phase].bottom} />
              <stop offset="100%" stopColor={skySeason[phase].bottom} />
            </linearGradient>
          ))}

          {/* Warm cottage window glow radial */}
          <radialGradient id="windowGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE99E" stopOpacity="0.85" />
            <stop offset="65%" stopColor="#F9C972" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F9C972" stopOpacity="0" />
          </radialGradient>

          {/* Almanac milestone golden glow */}
          <radialGradient id="almanacGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FCE17E" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#FCE17E" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* LAYER 1: 4 Stacked Sky Layers crossfading smoothly by opacity (1.2s) */}
        <g>
          {TIME_PHASES.map((phase) => (
            <rect
              key={phase}
              x="0"
              y="0"
              width="1600"
              height="520"
              fill={`url(#sky-${phase})`}
              style={{
                opacity: state.timePhase === phase ? 1 : 0,
                transition: 'opacity 1200ms ease-in-out',
              }}
            />
          ))}
        </g>

        {/* LAYER 2: Celestial Arc (Sun / Crescent Moon / Twinkling Stars / Starfall Meteors) */}
        <g>
          {/* Night & Starfall twinkling stars */}
          <g
            style={{
              opacity: isNight || isStarfall ? 1 : 0,
              transition: 'opacity 1000ms ease-in-out',
            }}
          >
            {STARS.map((s, idx) => (
              <circle
                key={idx}
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill="#FFF8D6"
                className="animate-sparkle"
                style={{ animationDelay: s.d, transformOrigin: `${s.x}px ${s.y}px` }}
              />
            ))}
          </g>

          {/* Starfall Shooting Meteors */}
          {isStarfall && (
            <g>
              <line
                x1="1260"
                y1="70"
                x2="1345"
                y2="24"
                stroke="#FFF5BE"
                strokeWidth="3"
                strokeLinecap="round"
                className="animate-meteor"
              />
              <line
                x1="680"
                y1="95"
                x2="755"
                y2="54"
                stroke="#F9D5EA"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="animate-meteor"
                style={{ animationDelay: '3.1s' }}
              />
            </g>
          )}

          {/* Sun / Crescent Moon moving smoothly along the sky curve via transform */}
          <g
            style={{
              transform: `translate(${celestial.x}px, ${celestial.y}px)`,
              transition: 'transform 1200ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {celestial.isMoon ? (
              <g>
                <circle cx="0" cy="0" r="46" fill="#FDF2C4" opacity="0.2" />
                <path
                  d="M12 -24 A26 26 0 1 0 24 18 A20 20 0 1 1 12 -24 Z"
                  fill="#FDF4CE"
                  stroke="#D9C386"
                  strokeWidth="1.5"
                />
              </g>
            ) : (
              <g>
                <circle
                  cx="0"
                  cy="0"
                  r="56"
                  fill={isEvening ? '#F8B982' : '#FCE89B'}
                  opacity="0.3"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="31"
                  fill={isEvening ? '#F6AF74' : '#FCE288'}
                  stroke="#E5B257"
                  strokeWidth="1.8"
                />
              </g>
            )}
          </g>
        </g>

        {/* LAYER 3: Drifting Pastel Clouds (darker & fuller on rainy days) */}
        <g opacity={isNight ? 0.35 : isRainy ? 0.88 : 0.78}>
          {[
            { y: 92, scale: 1.0, dur: '78s', delay: '-14s' },
            { y: 152, scale: 0.78, dur: '64s', delay: '-42s' },
            { y: 118, scale: 0.9, dur: '88s', delay: '-62s' },
            ...(isRainy
              ? [{ y: 138, scale: 1.15, dur: '58s', delay: '-26s' }]
              : []),
          ].map((c, idx) => (
            <g
              key={idx}
              className="animate-cloud"
              style={{
                animationDuration: c.dur,
                animationDelay: c.delay,
              }}
            >
              <g transform={`translate(0, ${c.y}) scale(${c.scale})`}>
                <path
                  d="M25 46 H155 C172 46 178 30 165 22 C164 6 142 0 128 12 C118 -6 84 -6 74 14 C56 6 36 16 36 30 C20 30 14 46 25 46 Z"
                  fill={isRainy ? '#B7C6D4' : '#FFFDF7'}
                  stroke={isRainy ? '#8EA0B0' : '#E4D8C5'}
                  strokeWidth="1.8"
                />
              </g>
            </g>
          ))}
        </g>

        {/* LAYER 4: 2 Far Rolling Hills with Faint Field Patchwork & Distant Fence */}
        <g>
          {/* Far Hill */}
          <path
            d="M0 390 Q280 285 620 335 T1260 315 Q1460 305 1600 350 L1600 540 L0 540 Z"
            fill={hills.far}
            stroke={INK}
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          {/* Faint field patchwork lines on far hill */}
          <path
            d="M150 365 Q300 345 450 360 M210 385 Q340 370 480 382 M1040 345 Q1220 335 1380 352 M1090 368 Q1250 358 1420 375"
            stroke="#FFFFFF"
            strokeOpacity="0.26"
            strokeWidth="2"
            fill="none"
          />

          {/* Mid Hill */}
          <path
            d="M0 440 Q360 365 780 415 T1600 390 L1600 620 L0 620 Z"
            fill={hills.mid}
            stroke={INK}
            strokeOpacity="0.24"
            strokeWidth="2"
          />

          {/* Distant Wooden Pasture Fence (left & right horizon) */}
          <g stroke="#9D7D5C" strokeWidth="2.2" opacity="0.65">
            <path d="M55 415 L255 398 M55 426 L255 409" />
            {[75, 115, 155, 195, 235].map((x) => (
              <line key={x} x1={x} y1={402 - (x - 75) * 0.06} x2={x} y2={434 - (x - 75) * 0.06} />
            ))}
            <path d="M1340 392 L1545 406 M1340 403 L1545 417" />
            {[1360, 1405, 1450, 1495, 1535].map((x) => (
              <line key={x} x1={x} y1={386 + (x - 1360) * 0.06} x2={x} y2={418 + (x - 1360) * 0.06} />
            ))}
          </g>
        </g>

        {/* LAYER 5: Distant Barn, Seasonal Trees & Peaceful Pasture Sheep/Chickens */}
        <g>
          {/* Distant Cozy Red-Brown Barn (far left) */}
          <g transform="translate(110, 322)">
            <path
              d="M8 46 V18 L34 2 L60 18 V46 Z"
              fill="#C78A71"
              stroke={INK}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M2 20 L34 0 L66 20"
              fill="none"
              stroke="#8C5943"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <rect x="24" y="25" width="20" height="21" fill="#8C5943" stroke={INK} strokeWidth="1.5" />
            <path d="M24 25 L44 46 M44 25 L24 46" stroke="#E8D2B5" strokeWidth="1.2" />
          </g>

          {/* Distant Stationary Pasture Sheep & Chickens */}
          <g transform="translate(132, 438)">
            {/* Fluffy sheep */}
            <ellipse cx="16" cy="14" rx="11" ry="8" fill="#FAF6EE" stroke={INK} strokeWidth="1.5" />
            <circle cx="7" cy="13" r="4.5" fill="#7D695B" stroke={INK} strokeWidth="1.3" />
            <line x1="12" y1="21" x2="12" y2="26" stroke={INK} strokeWidth="1.6" />
            <line x1="21" y1="21" x2="21" y2="26" stroke={INK} strokeWidth="1.6" />
            {/* Tiny white chicken */}
            <ellipse cx="52" cy="19" rx="5.5" ry="4" fill="#FFFDF7" stroke={INK} strokeWidth="1.3" />
            <circle cx="57" cy="15" r="3" fill="#FFFDF7" stroke={INK} strokeWidth="1.3" />
            <path d="M60 15 L63 16 L60 17 Z" fill="#E3904B" />
          </g>

          {/* Seasonal Storybook Trees (back-left & back-right clusters) */}
          {[
            { x: 248, y: 312, s: 1.05 },
            { x: 472, y: 328, s: 0.9 },
            { x: 1122, y: 318, s: 0.95 },
            { x: 1365, y: 310, s: 1.1 },
          ].map((tree, idx) => (
            <g key={idx} transform={`translate(${tree.x}, ${tree.y}) scale(${tree.s})`}>
              {/* Trunk */}
              <path
                d="M-7 86 L-4 42 M7 86 L4 42"
                stroke={INK}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <rect x="-5" y="42" width="10" height="44" fill="#9D7656" />
              {state.season === 'WINTER' ? (
                /* Bare snow-covered winter branches */
                <g>
                  <path
                    d="M0 48 L-24 22 M0 42 L22 18 M-12 35 L-28 36 M11 30 L28 32"
                    stroke="#8A684D"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <ellipse cx="-18" cy="20" rx="18" ry="8" fill="#FFFFFF" stroke="#B6C8D6" strokeWidth="1.5" />
                  <ellipse cx="16" cy="18" rx="19" ry="8" fill="#FFFFFF" stroke="#B6C8D6" strokeWidth="1.5" />
                  <ellipse cx="0" cy="8" rx="16" ry="7" fill="#FFFFFF" stroke="#B6C8D6" strokeWidth="1.5" />
                </g>
              ) : (
                <g>
                  <circle cx="-22" cy="30" r="24" fill={hills.treeAccent} stroke={INK} strokeWidth="1.8" />
                  <circle cx="22" cy="30" r="24" fill={hills.treeCanopy} stroke={INK} strokeWidth="1.8" />
                  <circle cx="0" cy="14" r="28" fill={hills.treeCanopy} stroke={INK} strokeWidth="1.8" />
                  <circle cx="-8" cy="8" r="14" fill={hills.treeHighlight} opacity="0.65" />
                </g>
              )}
            </g>
          ))}
        </g>

        {/* LAYER 9 (Base Meadow): Foreground Meadow & Winding Dirt Garden Path */}
        <g>
          {/* Main foreground meadow */}
          <path
            d="M0 470 Q420 432 820 455 T1600 448 L1600 900 L0 900 Z"
            fill={hills.near}
            stroke={INK}
            strokeOpacity="0.22"
            strokeWidth="2"
          />

          {/* Winding dirt path from Luna Cottage down to bottom entrance */}
          <path
            d="M360 448 C345 510, 460 545, 650 610 C780 655, 810 755, 775 900 L865 900 C895 755, 855 640, 710 582 C540 515, 425 495, 422 448 Z"
            fill={hills.path}
            stroke={hills.pathEdge}
            strokeWidth="3"
          />
          {/* Stepping stones along path */}
          {[
            { cx: 392, cy: 482, rx: 14, ry: 6 },
            { cx: 432, cy: 512, rx: 15, ry: 6 },
            { cx: 814, cy: 765, rx: 18, ry: 7 },
            { cx: 804, cy: 812, rx: 20, ry: 8 },
          ].map((st, i) => (
            <ellipse
              key={i}
              cx={st.cx}
              cy={st.cy}
              rx={st.rx}
              ry={st.ry}
              fill="#EFE4D1"
              stroke={hills.pathEdge}
              strokeWidth="1.5"
            />
          ))}

          {/* Seasonal Wildflowers / Mushrooms / Holly scattered in meadow */}
          {[
            { x: 185, y: 580 },
            { x: 245, y: 690 },
            { x: 1380, y: 560 },
            { x: 1430, y: 680 },
            { x: 1270, y: 495 },
            { x: 280, y: 505 },
          ].map((fl, i) => (
            <g key={i} transform={`translate(${fl.x}, ${fl.y})`}>
              {state.season === 'AUTUMN' ? (
                /* Cute autumn mushroom */
                <g>
                  <rect x="-3" y="0" width="6" height="9" rx="2" fill="#F8EFE0" stroke={INK} strokeWidth="1.4" />
                  <path d="M-10 2 C-10 -8, 10 -8, 10 2 Z" fill={hills.flowerA} stroke={INK} strokeWidth="1.5" />
                  <circle cx="-3" cy="-2" r="1.5" fill="#FFF8EB" />
                  <circle cx="4" cy="-3" r="1.3" fill="#FFF8EB" />
                </g>
              ) : (
                <g>
                  <circle cx="0" cy="0" r="6" fill={i % 2 === 0 ? hills.flowerA : hills.flowerB} stroke={INK} strokeWidth="1.3" />
                  <circle cx="0" cy="0" r="2.2" fill="#F7D25C" />
                  <circle cx="14" cy="7" r="4.8" fill={i % 2 === 0 ? hills.flowerB : hills.flowerA} stroke={INK} strokeWidth="1.2" />
                  <circle cx="14" cy="7" r="1.8" fill="#F7D25C" />
                </g>
              )}
            </g>
          ))}
        </g>

        {/* LAYER 6: Luna Cottage (Back-Left) — Clickable to Sleep! */}
        <g
          transform="translate(278, 250)"
          className="pointer-events-auto cursor-pointer group"
          onClick={onRequestSleep}
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          aria-label="กระท่อมลูน่า คลิกเพื่อเข้านอนข้ามวัน"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onRequestSleep();
          }}
        >
          <title>กระท่อมลูน่า · คลิกเพื่อเข้านอนข้ามวัน</title>
          {/* Chimney Smoke Puffs (compositor-only opacity + transform) */}
          <g transform="translate(148, 22)">
            <circle cx="0" cy="0" r="9" fill="#FAF6EE" className="animate-smoke" />
            <circle
              cx="4"
              cy="4"
              r="7"
              fill="#FAF6EE"
              className="animate-smoke"
              style={{ animationDelay: '1.6s' }}
            />
            <circle
              cx="-2"
              cy="2"
              r="8"
              fill="#FAF6EE"
              className="animate-smoke"
              style={{ animationDelay: '3.2s' }}
            />
          </g>

          {/* Chimney */}
          <rect x="136" y="26" width="24" height="44" rx="2" fill="#C98A68" stroke={INK} strokeWidth="2.2" />
          <rect x="132" y="22" width="32" height="8" rx="2" fill="#B57452" stroke={INK} strokeWidth="2" />

          {/* Crescent Moon Weathervane */}
          <line x1="92" y1="6" x2="92" y2="34" stroke={INK} strokeWidth="2.5" />
          <line x1="78" y1="22" x2="106" y2="22" stroke={INK} strokeWidth="2" />
          <path
            d="M95 -4 A10 10 0 1 0 101 12 A7.5 7.5 0 1 1 95 -4 Z"
            fill="#F4C762"
            stroke={INK}
            strokeWidth="1.6"
          />

          {/* Cream Cottage Walls */}
          <path
            d="M22 108 L92 48 L162 108 V196 H22 Z"
            fill="#FCF4E3"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Side porch wing */}
          <rect x="162" y="114" width="52" height="82" fill="#F5E9D2" stroke={INK} strokeWidth="2.4" />

          {/* Honey-Wood Roof */}
          <path
            d="M8 114 L92 40 L176 114 L164 122 L92 58 L20 122 Z"
            fill="#D49B63"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M160 112 L222 112 L214 82 L134 82 Z"
            fill="#C78C54"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Winter Snow on Roof */}
          {state.season === 'WINTER' && (
            <path
              d="M14 108 L92 40 L170 108 Q154 114 142 104 Q118 82 92 60 Q66 82 42 104 Q28 114 14 108 Z"
              fill="#FFFFFF"
              stroke="#B8CAD6"
              strokeWidth="1.5"
            />
          )}

          {/* Wooden Door */}
          <path
            d="M76 196 V142 C76 132, 108 132, 108 142 V196 Z"
            fill="#B78458"
            stroke={INK}
            strokeWidth="2.2"
          />
          <circle cx="101" cy="168" r="2.8" fill="#F5D37A" />

          {/* Warm Window Glow Halo at Evening/Night (opacity transition) */}
          <g
            style={{
              opacity: isNightOrEvening ? 1 : 0,
              transition: 'opacity 900ms ease-in-out',
            }}
          >
            <circle cx="50" cy="150" r="34" fill="url(#windowGlow)" />
            <circle cx="134" cy="150" r="34" fill="url(#windowGlow)" />
            <circle cx="92" cy="96" r="26" fill="url(#windowGlow)" />
          </g>

          {/* Windows */}
          {[
            { x: 36, y: 136, w: 28, h: 28 },
            { x: 120, y: 136, w: 28, h: 28 },
            { x: 80, y: 84, w: 24, h: 24 },
          ].map((win, idx) => (
            <g key={idx}>
              <rect
                x={win.x}
                y={win.y}
                width={win.w}
                height={win.h}
                rx="4"
                fill={isNightOrEvening ? '#FFE792' : '#CFE6F2'}
                stroke={INK}
                strokeWidth="2.2"
              />
              <line
                x1={win.x + win.w / 2}
                y1={win.y}
                x2={win.x + win.w / 2}
                y2={win.y + win.h}
                stroke={INK}
                strokeWidth="1.6"
              />
              <line
                x1={win.x}
                y1={win.y + win.h / 2}
                x2={win.x + win.w}
                y2={win.y + win.h / 2}
                stroke={INK}
                strokeWidth="1.6"
              />
            </g>
          ))}
        </g>

        {/* LAYER 7: Glass Greenhouse (Back-Right) — Clickable to Open Hybrid Lab! */}
        <g
          transform="translate(1150, 272)"
          className="pointer-events-auto cursor-pointer"
          onClick={() => onOpenModal('HYBRID')}
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          aria-label="เรือนกระจกผสมพันธุ์ คลิกเพื่อผสมพันธุ์ผักหายาก"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onOpenModal('HYBRID');
          }}
        >
          <title>เรือนกระจกผสมพันธุ์ · คลิกเพื่อผสมพันธุ์ผักหายาก</title>
          {/* Glass walls */}
          <path
            d="M16 74 L86 24 L156 74 V172 H16 Z"
            fill={isNightOrEvening ? '#DCEEE8' : '#E5F5F0'}
            fillOpacity="0.86"
            stroke="#876A4E"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Inside potted pastel sprouts */}
          <rect x="34" y="138" width="22" height="20" rx="3" fill="#D98B62" stroke={INK} strokeWidth="1.6" />
          <circle cx="45" cy="126" r="11" fill="#7BC17E" stroke={INK} strokeWidth="1.6" />
          <rect x="74" y="132" width="24" height="26" rx="3" fill="#D98B62" stroke={INK} strokeWidth="1.6" />
          <circle cx="86" cy="118" r="13" fill="#B590DF" stroke={INK} strokeWidth="1.6" />
          <rect x="114" y="138" width="22" height="20" rx="3" fill="#D98B62" stroke={INK} strokeWidth="1.6" />
          <circle cx="125" cy="126" r="11" fill="#F295AA" stroke={INK} strokeWidth="1.6" />

          {/* Wooden Glass Mullions & Shimmer */}
          <path
            d="M52 50 V172 M86 24 V172 M120 50 V172 M16 106 H156 M16 140 H156"
            stroke="#876A4E"
            strokeWidth="2.2"
          />
          <path d="M36 78 L64 56" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          <path d="M104 94 L132 72" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
          {/* Wooden base */}
          <rect x="14" y="156" width="144" height="18" rx="3" fill="#C49A6E" stroke={INK} strokeWidth="2" />
        </g>

        {/* LAYER 8: Interactive Scene Landmarks (Shop Stand / Order Board / Almanac Stump) */}
        {/* 8A: Striped-Awning Farm Stand -> SHOP */}
        <g
          transform="translate(100, 470)"
          className="pointer-events-auto cursor-pointer"
          onClick={() => onOpenModal('SHOP')}
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          aria-label="แผงร้านค้าสวนลูน่า คลิกเพื่อเปิดร้านค้าและยุ้งฉาง"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onOpenModal('SHOP');
          }}
        >
          <title>ร้านค้าและยุ้งฉาง · คลิกเพื่อซื้อเมล็ดและขายผัก</title>
          <ellipse cx="62" cy="112" rx="58" ry="12" fill="rgba(70,54,44,0.16)" />
          {/* Posts */}
          <rect x="16" y="34" width="8" height="74" fill="#9E734E" stroke={INK} strokeWidth="1.8" />
          <rect x="100" y="34" width="8" height="74" fill="#9E734E" stroke={INK} strokeWidth="1.8" />
          {/* Counter */}
          <rect x="10" y="72" width="104" height="36" rx="5" fill="#D5A673" stroke={INK} strokeWidth="2.2" />
          {/* Veggie crates on counter */}
          <circle cx="38" cy="68" r="8" fill="#EE8F50" stroke={INK} strokeWidth="1.5" />
          <circle cx="52" cy="68" r="8" fill="#8CC483" stroke={INK} strokeWidth="1.5" />
          <circle cx="80" cy="68" r="8" fill="#E66C7C" stroke={INK} strokeWidth="1.5" />
          {/* Striped pastel awning */}
          <path d="M4 38 L16 14 H108 L120 38 Z" fill="#FDF7EB" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M24 14 L18 38 H38 L42 14 Z M60 14 L58 38 H78 L78 14 Z M96 14 L98 38 H118 L108 14 Z" fill="#E68B6B" />
          <path d="M4 38 Q14 48 24 38 Q34 48 44 38 Q54 48 64 38 Q74 48 84 38 Q94 48 104 38 Q112 48 120 38" fill="none" stroke={INK} strokeWidth="2" />
        </g>

        {/* 8B: Wooden Order Notice Board -> ORDERS (with red dot when ready!) */}
        <g
          transform="translate(555, 360)"
          className="pointer-events-auto cursor-pointer"
          onClick={() => onOpenModal('ORDERS')}
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          aria-label="ป้ายออเดอร์ลูกค้า คลิกเพื่อดูคำขอจากชาวบ้าน"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onOpenModal('ORDERS');
          }}
        >
          <title>กระดานออเดอร์ชาวบ้าน · คลิกเพื่อส่งออเดอร์</title>
          <rect x="18" y="64" width="8" height="30" fill="#8E6747" stroke={INK} strokeWidth="1.8" />
          <rect x="64" y="64" width="8" height="30" fill="#8E6747" stroke={INK} strokeWidth="1.8" />
          <rect x="8" y="14" width="74" height="54" rx="6" fill="#C99B6B" stroke={INK} strokeWidth="2.2" />
          {/* Pinned paper notes */}
          <rect x="16" y="22" width="24" height="28" rx="2" fill="#FFFDF5" stroke={INK} strokeWidth="1.3" />
          <rect x="46" y="26" width="26" height="30" rx="2" fill="#FDF3DC" stroke={INK} strokeWidth="1.3" />
          <circle cx="28" cy="24" r="2.2" fill="#DF7B4B" />
          <circle cx="59" cy="28" r="2.2" fill="#549266" />
          {/* Red notification dot when at least 1 order is ready to deliver */}
          {readyOrders > 0 && (
            <g className="animate-float">
              <circle cx="80" cy="14" r="10" fill="#E05A47" stroke="#FFFFFF" strokeWidth="2.5" />
            </g>
          )}
        </g>

        {/* 8C: Storybook Almanac on Tree Stump -> ALMANAC (golden glow when milestone ready!) */}
        <g
          transform="translate(1360, 476)"
          className="pointer-events-auto cursor-pointer"
          onClick={() => onOpenModal('ALMANAC')}
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          aria-label="สมุดภาพพันธุ์ผักบนตอไม้ คลิกเพื่อเปิดสมุดภาพ"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onOpenModal('ALMANAC');
          }}
        >
          <title>สมุดภาพพันธุ์ผักลูน่า · คลิกเพื่อดูสมุดสะสมและรับรางวัล</title>
          {unclaimedMilestones > 0 && (
            <circle cx="44" cy="34" r="46" fill="url(#almanacGlow)" className="animate-sparkle" />
          )}
          {/* Tree Stump */}
          <path d="M18 86 L24 44 H64 L70 86 Z" fill="#A67C58" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="44" cy="44" rx="21" ry="7" fill="#E3C7A1" stroke={INK} strokeWidth="2" />
          {/* Open Storybook */}
          <path d="M22 38 Q33 32 44 38 Q55 32 66 38 L64 52 Q54 46 44 52 Q34 46 24 52 Z" fill="#FFFDF6" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <line x1="44" y1="38" x2="44" y2="52" stroke={INK} strokeWidth="1.6" />
        </g>

        {/* LAYER 12: Foreground Framing Grass & Swaying Large Wildflowers (Bottom Edges) */}
        <g className="pointer-events-none">
          {/* Bottom-left framing grass & daisies */}
          <g transform="translate(36, 815)" className="animate-sway" style={{ transformOrigin: '36px 895px' }}>
            <path d="M0 85 Q12 35 28 18 M18 85 Q24 42 46 26 M38 85 Q42 50 62 38" stroke="#62945B" strokeWidth="6" fill="none" strokeLinecap="round" />
            <circle cx="28" cy="18" r="11" fill={hills.flowerA} stroke={INK} strokeWidth="1.8" />
            <circle cx="28" cy="18" r="4" fill="#F6CE5B" />
            <circle cx="58" cy="36" r="9" fill={hills.flowerB} stroke={INK} strokeWidth="1.8" />
            <circle cx="58" cy="36" r="3.2" fill="#F6CE5B" />
          </g>
          {/* Bottom-right framing grass & wildflowers */}
          <g transform="translate(1485, 815)" className="animate-sway" style={{ transformOrigin: '1535px 895px', animationDelay: '0.8s' }}>
            <path d="M80 85 Q65 36 48 16 M60 85 Q52 44 28 28 M36 85 Q30 52 12 40" stroke="#62945B" strokeWidth="6" fill="none" strokeLinecap="round" />
            <circle cx="48" cy="16" r="11" fill={hills.flowerB} stroke={INK} strokeWidth="1.8" />
            <circle cx="48" cy="16" r="4" fill="#F6CE5B" />
            <circle cx="22" cy="34" r="9" fill={hills.flowerA} stroke={INK} strokeWidth="1.8" />
            <circle cx="22" cy="34" r="3.2" fill="#F6CE5B" />
          </g>
        </g>
      </svg>

      {/* ===================================================================== */}
      {/* LAYER 10: Central Interactive PlotBoard (Fixed 6-col HTML Layer)      */}
      {/* ===================================================================== */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center pt-10 pb-16 sm:pt-12 sm:pb-20">
        <PlotBoard
          state={state}
          hoveredPlotIndex={hoveredPlotIndex}
          feedbacks={feedbacks}
          actionEffects={actionEffects}
          onClickPlot={onClickPlot}
          onClickExpandSign={onClickExpandSign}
          onHoverPlot={onHoverPlot}
        />
      </div>

      {/* ===================================================================== */}
      {/* LAYER 11: Real-World Scene Decorations & Autonomous Wandering Pets    */}
      {/* ===================================================================== */}
      <SceneDecorations
        state={state}
        isNightOrEvening={isNightOrEvening}
        onAssignDecorToSlot={onAssignDecorToSlot}
        onOpenDecorShop={onOpenDecorShop}
      />

      <ScenePets
        state={state}
        mochiWateringBurst={mochiWateringBurst}
        onPetClick={onPetClick}
      />

      {/* Global meadow floating feedback banners (pet gifts, almanac discovery) */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none"
      >
        {feedbacks
          .filter((f) => f.plotIndex === undefined)
          .map((fb) => (
            <div
              key={fb.id}
              className="pointer-events-none absolute left-1/2 top-20 z-40 rounded-2xl border border-[#d7c1a3] bg-[#fdfbf4]/95 px-4 py-2 text-xs sm:text-sm font-semibold text-[#46362c] shadow-md animate-float-up whitespace-nowrap"
            >
              {fb.text}
            </div>
          ))}
      </div>

      {/* ===================================================================== */}
      {/* LAYER 13: Atmospheric Lighting (mix-blend-mode: multiply via opacity) */}
      {/* ===================================================================== */}
      <div
        className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-1000"
        style={{
          background:
            'linear-gradient(180deg, rgba(244, 178, 134, 0.34) 0%, rgba(235, 145, 108, 0.24) 100%)',
          mixBlendMode: 'multiply',
          opacity: isEvening ? 1 : 0,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-1000"
        style={{
          background:
            'linear-gradient(180deg, rgba(64, 74, 132, 0.44) 0%, rgba(48, 56, 108, 0.48) 100%)',
          mixBlendMode: 'multiply',
          opacity: isNight ? 1 : 0,
        }}
      />

      {/* ===================================================================== */}
      {/* LAYER 14: Weather & Seasonal SVG Particles (<= 12 items)              */}
      {/* ===================================================================== */}
      <WeatherParticles season={state.season} weather={state.weather} />
    </main>
  );
};
