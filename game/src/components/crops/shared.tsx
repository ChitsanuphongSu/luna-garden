import React from 'react';

export interface ArtProps {
  size?: number;
  silhouette?: boolean;
  className?: string;
  label?: string;
}

export interface CropArtSet {
  Mature: React.FC<ArtProps>;
  Seed: React.FC<ArtProps>;
  Sprout: React.FC<ArtProps>;
  Growing: React.FC<ArtProps>;
}

/** Unified storybook warm cocoa outline — never black or harsh dark brown */
export const CROP_STROKE = '#8A6A55';
export const CROP_DETAIL = '#7B5E4B';
export const SILHOUETTE_FILL = '#cbbba9';
export const SILHOUETTE_STROKE = '#b5a28e';

export const STROKE_PROPS = {
  stroke: CROP_STROKE,
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const THIN_STROKE_PROPS = {
  stroke: CROP_STROKE,
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const SILHOUETTE_PROPS = {
  fill: SILHOUETTE_FILL,
  stroke: SILHOUETTE_STROKE,
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

interface CropSvgShellProps {
  size?: number;
  className?: string;
  label?: string;
  children: React.ReactNode;
}

export function CropSvgShell({
  size = 44,
  className = '',
  label,
  children,
}: CropSvgShellProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      {children}
    </svg>
  );
}

/** Soft pastel soil mound shared across Seed / Sprout / Growing stages */
export function SoilMound({
  y = 51,
  rx = 18,
  ry = 6.5,
  frosty = false,
}: {
  y?: number;
  rx?: number;
  ry?: number;
  frosty?: boolean;
}) {
  const fill = frosty ? '#d9dde6' : '#c8a88b';
  const shade = frosty ? '#c5cde0' : '#b79374';
  const dot = frosty ? '#eef4fb' : '#a88365';
  return (
    <g>
      <ellipse
        cx="32"
        cy={y}
        rx={rx}
        ry={ry}
        fill={fill}
        stroke={CROP_STROKE}
        strokeWidth={1.4}
      />
      <path
        d={`M${32 - rx + 4} ${y + 1.5} Q32 ${y + ry - 0.5} ${32 + rx - 4} ${y + 1.5}`}
        fill="none"
        stroke={shade}
        strokeWidth={2}
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx={32 - rx * 0.42} cy={y + 0.5} r="1.2" fill={dot} opacity="0.75" />
      <circle cx={32 + rx * 0.36} cy={y + 1.2} r="1" fill={dot} opacity="0.75" />
    </g>
  );
}

/** 4-point storybook sparkle star */
export function SparkleStar({
  x,
  y,
  r = 4,
  fill = '#fff3b0',
  stroke = '#d6a444',
  animated = true,
  delay,
}: {
  x: number;
  y: number;
  r?: number;
  fill?: string;
  stroke?: string;
  animated?: boolean;
  delay?: string;
}) {
  const inner = r * 0.32;
  const d = `M${x} ${y - r} L${x + inner} ${y - inner} L${x + r} ${y} L${x + inner} ${y + inner} L${x} ${y + r} L${x - inner} ${y + inner} L${x - r} ${y} L${x - inner} ${y - inner} Z`;
  return (
    <path
      d={d}
      fill={fill}
      stroke={stroke}
      strokeWidth={0.9}
      strokeLinejoin="round"
      className={animated ? 'animate-sparkle' : undefined}
      style={delay ? { animationDelay: delay } : undefined}
    />
  );
}

/** Subtle glowing aura & sparkles behind/around mature hybrid crops */
export function HybridAura({
  tint = '#fff0b8',
  ringColor = '#e9c36a',
  starColor = '#fff4ba',
  starStroke = '#d4a34a',
  radius = 25,
  cy = 34,
}: {
  tint?: string;
  ringColor?: string;
  starColor?: string;
  starStroke?: string;
  radius?: number;
  cy?: number;
}) {
  return (
    <g>
      <circle cx="32" cy={cy} r={radius} fill={tint} opacity="0.28" />
      <circle
        cx="32"
        cy={cy}
        r={radius - 1.5}
        fill="none"
        stroke={ringColor}
        strokeWidth={1.1}
        strokeDasharray="3 4"
        opacity="0.55"
      />
      <SparkleStar x={11} y={15} r={3.8} fill={starColor} stroke={starStroke} />
      <SparkleStar x={53} y={18} r={3.1} fill={starColor} stroke={starStroke} delay="0.6s" />
      <SparkleStar x={51} y={48} r={2.6} fill={starColor} stroke={starStroke} delay="1.1s" />
    </g>
  );
}

/** Faint sparkle cue on Growing stage of hybrid crops */
export function GrowingSparkle({
  color = '#fff3b8',
  stroke = '#d4a34a',
}: {
  color?: string;
  stroke?: string;
}) {
  return (
    <g opacity="0.88">
      <SparkleStar x={46} y={20} r={3} fill={color} stroke={stroke} />
      <SparkleStar x={18} y={27} r={2.2} fill={color} stroke={stroke} delay="0.7s" />
    </g>
  );
}

/** Cute pastel storybook smiling face (soft cocoa eyes + rosy cheeks) */
export function CuteFace({
  cx = 32,
  cy = 38,
  spread = 5,
  cheekColor = '#f48fa8',
}: {
  cx?: number;
  cy?: number;
  spread?: number;
  cheekColor?: string;
}) {
  return (
    <g>
      <circle cx={cx - spread} cy={cy} r="1.45" fill={CROP_DETAIL} />
      <circle cx={cx + spread} cy={cy} r="1.45" fill={CROP_DETAIL} />
      <ellipse cx={cx - spread - 2.6} cy={cy + 2} rx="2.1" ry="1.2" fill={cheekColor} opacity="0.55" />
      <ellipse cx={cx + spread + 2.6} cy={cy + 2} rx="2.1" ry="1.2" fill={cheekColor} opacity="0.55" />
      <path
        d={`M${cx - 2.3} ${cy + 1.8} Q${cx} ${cy + 4.1} ${cx + 2.3} ${cy + 1.8}`}
        fill="none"
        stroke={CROP_DETAIL}
        strokeWidth={1.3}
        strokeLinecap="round"
      />
    </g>
  );
}
