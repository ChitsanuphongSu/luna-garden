import React, { useId } from 'react';
import {
  ArtProps,
  CropArtSet,
  CropSvgShell,
  CuteFace,
  SILHOUETTE_PROPS,
  SoilMound,
  STROKE_PROPS,
  THIN_STROKE_PROPS,
} from './shared';

/* =========================================================================
 * 1. RADISH — หัวไชเท้าแก้มชมพู
 * ========================================================================= */

const RadishSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <circle cx="25" cy="48.5" r="2.6" fill="#d9898f" {...THIN_STROKE_PROPS} />
    <circle cx="32.5" cy="46.5" r="2.8" fill="#e69ca4" {...THIN_STROKE_PROPS} />
    <circle cx="39.5" cy="49" r="2.4" fill="#d48088" {...THIN_STROKE_PROPS} />
    <circle cx="31.7" cy="45.7" r="0.8" fill="#ffffff" opacity="0.55" />
  </CropSvgShell>
);

const RadishSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 C32 42, 32 37, 32 33" fill="none" stroke="#e49eb0" strokeWidth={2.4} strokeLinecap="round" />
    <path d="M32 35 C25 27, 17 29, 19 36 C21 41, 28 39, 32 35 Z" fill="#9bd688" {...STROKE_PROPS} />
    <path d="M32 35 C39 27, 47 29, 45 36 C43 41, 36 39, 32 35 Z" fill="#82c470" {...STROKE_PROPS} />
    <path d="M23 35 Q27 34 30 35" fill="none" stroke="#6aa55b" strokeWidth={1.1} strokeLinecap="round" />
    <path d="M41 35 Q37 34 34 35" fill="none" stroke="#629c54" strokeWidth={1.1} strokeLinecap="round" />
  </CropSvgShell>
);

const RadishGrowing: React.FC<ArtProps> = ({ size, className, label }) => {
  const id = useId();
  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f59ab2" />
          <stop offset="100%" stopColor="#f8cfd9" />
        </linearGradient>
      </defs>
      {/* 3 broad bright-green leaves */}
      <path d="M32 35 C22 28, 12 22, 16 14 C20 9, 29 17, 32 31 Z" fill="#8bcb78" {...STROKE_PROPS} />
      <path d="M32 35 C42 28, 52 22, 48 14 C44 9, 35 17, 32 31 Z" fill="#77b965" {...STROKE_PROPS} />
      <path d="M32 33 C25 22, 26 9, 32 8 C38 9, 39 22, 32 33 Z" fill="#a2de8d" {...STROKE_PROPS} />
      {/* Peeking pink radish shoulder */}
      <path d="M20 49 C20 37, 25 32, 32 32 C39 32, 44 37, 44 49 Z" fill={`url(#${id}-body)`} {...STROKE_PROPS} />
      <ellipse cx="27" cy="39" rx="3" ry="1.8" transform="rotate(-24 27 39)" fill="#ffffff" opacity="0.45" />
      <SoilMound y={51} rx={19} ry={6.2} />
    </CropSvgShell>
  );
};

const RadishMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const leafL = 'M31 28 C21 24, 11 19, 14 11 C17 6, 27 12, 31 25 Z';
  const leafR = 'M33 28 C43 24, 53 19, 50 11 C47 6, 37 12, 33 25 Z';
  const leafC = 'M32 27 C24 18, 25 6, 32 5 C39 6, 40 18, 32 27 Z';
  const body = 'M16 39 C16 29, 23 24, 32 24 C41 24, 48 29, 48 39 C48 48, 39 53, 32 56 C25 53, 16 48, 16 39 Z';
  const tail = 'M32 55.5 C32 58.5, 34 60, 35.5 60.5';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={leafL} {...SILHOUETTE_PROPS} />
        <path d={leafR} {...SILHOUETTE_PROPS} />
        <path d={leafC} {...SILHOUETTE_PROPS} />
        <path d={body} {...SILHOUETTE_PROPS} />
        <path d={tail} fill="none" stroke={SILHOUETTE_PROPS.stroke} strokeWidth={1.8} strokeLinecap="round" />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-root`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#f68ca8" />
          <stop offset="56%" stopColor="#f8b2c4" />
          <stop offset="82%" stopColor="#fce4ea" />
          <stop offset="100%" stopColor="#fffaf5" />
        </linearGradient>
      </defs>
      {/* 3 broad bright-green leaves */}
      <path d={leafL} fill="#89cc76" {...STROKE_PROPS} />
      <path d={leafR} fill="#76b964" {...STROKE_PROPS} />
      <path d={leafC} fill="#a4df8e" {...STROKE_PROPS} />
      <path d="M21 15 Q26 19 30 24" fill="none" stroke="#6aa55b" strokeWidth={1.1} strokeLinecap="round" />
      <path d="M43 15 Q38 19 34 24" fill="none" stroke="#5e9850" strokeWidth={1.1} strokeLinecap="round" />
      <path d="M32 10 V24" fill="none" stroke="#71b35f" strokeWidth={1.1} strokeLinecap="round" />
      {/* Plump round-flat pink root with white tapered tip & tail */}
      <path d={tail} fill="none" {...STROKE_PROPS} />
      <path d={body} fill={`url(#${id}-root)`} {...STROKE_PROPS} />
      {/* Subtle bottom-right shading */}
      <path
        d="M45 36 C46 44, 39 50, 32 53.5 C37 51, 43 45, 44 37 Z"
        fill="#e07492"
        opacity="0.22"
      />
      {/* Glossy highlight */}
      <ellipse cx="24" cy="31.5" rx="4.2" ry="2.2" transform="rotate(-26 24 31.5)" fill="#ffffff" opacity="0.5" />
      <CuteFace cx={32} cy={38} spread={5.2} cheekColor="#f27a9a" />
    </CropSvgShell>
  );
};

export const RADISH_ART: CropArtSet = {
  Seed: RadishSeed,
  Sprout: RadishSprout,
  Growing: RadishGrowing,
  Mature: RadishMature,
};

/* =========================================================================
 * 2. CARROT — แครอทน้ำผึ้ง
 * ========================================================================= */

const CarrotSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <ellipse cx="25" cy="48.5" rx="3.4" ry="1.4" transform="rotate(-18 25 48.5)" fill="#cbb99e" {...THIN_STROKE_PROPS} />
    <ellipse cx="33" cy="46.5" rx="3.6" ry="1.4" transform="rotate(14 33 46.5)" fill="#d6c5ab" {...THIN_STROKE_PROPS} />
    <ellipse cx="39.5" cy="49.2" rx="3.2" ry="1.3" transform="rotate(-8 39.5 49.2)" fill="#bfa98e" {...THIN_STROKE_PROPS} />
  </CropSvgShell>
);

const CarrotSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    {/* Feathery mini carrot fronds */}
    <path d="M32 49 Q29 38 22 30" fill="none" stroke="#6eb364" strokeWidth={2} strokeLinecap="round" />
    <path d="M32 49 Q35 38 42 30" fill="none" stroke="#62a558" strokeWidth={2} strokeLinecap="round" />
    <path d="M32 49 Q32 36 32 25" fill="none" stroke="#7fc373" strokeWidth={2} strokeLinecap="round" />
    <ellipse cx="22" cy="30" rx="3.5" ry="1.8" transform="rotate(-35 22 30)" fill="#98d585" {...THIN_STROKE_PROPS} />
    <ellipse cx="26" cy="35" rx="3.2" ry="1.5" transform="rotate(-48 26 35)" fill="#8cc97b" {...THIN_STROKE_PROPS} />
    <ellipse cx="42" cy="30" rx="3.5" ry="1.8" transform="rotate(35 42 30)" fill="#82c272" {...THIN_STROKE_PROPS} />
    <ellipse cx="38" cy="35" rx="3.2" ry="1.5" transform="rotate(48 38 35)" fill="#78b868" {...THIN_STROKE_PROPS} />
    <ellipse cx="32" cy="25" rx="2.3" ry="4" fill="#a2de8d" {...THIN_STROKE_PROPS} />
  </CropSvgShell>
);

const CarrotGrowing: React.FC<ArtProps> = ({ size, className, label }) => {
  const id = useId();
  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffb36b" />
          <stop offset="100%" stopColor="#ee8342" />
        </linearGradient>
      </defs>
      {/* Fluffy 5-frond feathery leaves */}
      <path d="M32 39 C26 30, 14 27, 15 20 C17 16, 26 23, 31 35 Z" fill="#82c272" {...STROKE_PROPS} />
      <path d="M32 39 C38 30, 50 27, 49 20 C47 16, 38 23, 33 35 Z" fill="#72b262" {...STROKE_PROPS} />
      <path d="M32 38 C24 24, 19 13, 24 10 C29 9, 31 21, 32 34 Z" fill="#98d585" {...STROKE_PROPS} />
      <path d="M32 38 C40 24, 45 13, 40 10 C35 9, 33 21, 32 34 Z" fill="#87c777" {...STROKE_PROPS} />
      <path d="M32 37 C29 24, 29 10, 32 7 C35 10, 35 24, 32 37 Z" fill="#a7e292" {...STROKE_PROPS} />
      {/* Peeking honey-orange carrot crown */}
      <path d="M23 50 C23 41, 26 36, 32 36 C38 36, 41 41, 41 50 Z" fill={`url(#${id}-top)`} {...STROKE_PROPS} />
      <path d="M26 43 H33" fill="none" stroke="#d46b2f" strokeWidth={1.2} strokeLinecap="round" opacity="0.6" />
      <SoilMound y={51} rx={19} ry={6.2} />
    </CropSvgShell>
  );
};

const CarrotMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const f1 = 'M32 24 C25 18, 13 18, 14 12 C16 8, 25 13, 31 22 Z';
  const f2 = 'M32 24 C39 18, 51 18, 50 12 C48 8, 39 13, 33 22 Z';
  const f3 = 'M32 23 C24 14, 20 6, 25 5 C29 5, 31 14, 32 22 Z';
  const f4 = 'M32 23 C40 14, 44 6, 39 5 C35 5, 33 14, 32 22 Z';
  const f5 = 'M32 23 C29 14, 29 4, 32 3 C35 4, 35 14, 32 23 Z';
  const body = 'M21 25 C21 21, 26 20, 32 20 C38 20, 43 21, 43 25 C43 34, 37 52, 32 59 C27 52, 21 34, 21 25 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={f1} {...SILHOUETTE_PROPS} />
        <path d={f2} {...SILHOUETTE_PROPS} />
        <path d={f3} {...SILHOUETTE_PROPS} />
        <path d={f4} {...SILHOUETTE_PROPS} />
        <path d={f5} {...SILHOUETTE_PROPS} />
        <path d={body} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-cone`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ffb770" />
          <stop offset="55%" stopColor="#f6944d" />
          <stop offset="100%" stopColor="#e47539" />
        </linearGradient>
      </defs>
      {/* 5 fluffy feathery fronds */}
      <path d={f1} fill="#81c271" {...STROKE_PROPS} />
      <path d={f2} fill="#71b362" {...STROKE_PROPS} />
      <path d={f3} fill="#98d685" {...STROKE_PROPS} />
      <path d={f4} fill="#87c877" {...STROKE_PROPS} />
      <path d={f5} fill="#a8e293" {...STROKE_PROPS} />
      {/* Slender tapered cone */}
      <path d={body} fill={`url(#${id}-cone)`} {...STROKE_PROPS} />
      {/* Shading & subtle ring grooves */}
      <path d="M40 24 C40 33, 35 49, 32 57 C36 51, 41 34, 41 25 Z" fill="#cf6028" opacity="0.22" />
      <path d="M24 30 Q28.5 31.5 33 30" fill="none" stroke="#c86734" strokeWidth={1.3} strokeLinecap="round" opacity="0.7" />
      <path d="M31 38 Q35 39 38.5 38" fill="none" stroke="#c86734" strokeWidth={1.3} strokeLinecap="round" opacity="0.7" />
      <path d="M26.5 45 Q30 46 33.5 45" fill="none" stroke="#c86734" strokeWidth={1.2} strokeLinecap="round" opacity="0.65" />
      <ellipse cx="26.5" cy="27.5" rx="2.2" ry="5" transform="rotate(-12 26.5 27.5)" fill="#ffffff" opacity="0.42" />
    </CropSvgShell>
  );
};

export const CARROT_ART: CropArtSet = {
  Seed: CarrotSeed,
  Sprout: CarrotSprout,
  Growing: CarrotGrowing,
  Mature: CarrotMature,
};

/* =========================================================================
 * 3. CABBAGE — กะหล่ำปลีกลมดิก
 * ========================================================================= */

const CabbageSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <circle cx="25.5" cy="48.5" r="2.3" fill="#9fb87e" {...THIN_STROKE_PROPS} />
    <circle cx="32" cy="46.5" r="2.5" fill="#b3cc92" {...THIN_STROKE_PROPS} />
    <circle cx="38.5" cy="48.8" r="2.2" fill="#8ea86e" {...THIN_STROKE_PROPS} />
  </CropSvgShell>
);

const CabbageSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 C23 48, 17 41, 20 34 C23 29, 30 33, 32 43 Z" fill="#a8df95" {...STROKE_PROPS} />
    <path d="M32 49 C41 48, 47 41, 44 34 C41 29, 34 33, 32 43 Z" fill="#92cc80" {...STROKE_PROPS} />
    <path d="M32 47 C27 40, 28 32, 32 30 C36 32, 37 40, 32 47 Z" fill="#c7efb7" {...STROKE_PROPS} />
  </CropSvgShell>
);

const CabbageGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    {/* Cupped outer leaves */}
    <path d="M32 51 C16 50, 10 38, 15 28 C19 22, 27 28, 32 38 Z" fill="#89c979" {...STROKE_PROPS} />
    <path d="M32 51 C48 50, 54 38, 49 28 C45 22, 37 28, 32 38 Z" fill="#77b968" {...STROKE_PROPS} />
    {/* Inner pale-green rosette forming */}
    <circle cx="32" cy="39" r="11.5" fill="#bfe8ae" {...STROKE_PROPS} />
    <path d="M24 37 C26 31, 34 30, 38 35" fill="none" stroke="#8fc47e" strokeWidth={1.3} strokeLinecap="round" />
    <path d="M26 43 C30 39, 36 39, 39 43" fill="none" stroke="#f0f9e8" strokeWidth={1.4} strokeLinecap="round" />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const CabbageMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const outerL = 'M31 53 C14 53, 7 40, 11 26 C14 18, 22 17, 29 26 C24 36, 25 46, 31 53 Z';
  const outerR = 'M33 53 C50 53, 57 40, 53 26 C50 18, 42 17, 35 26 C40 36, 39 46, 33 53 Z';
  const outerB = 'M17 48 C22 57, 42 57, 47 48 C42 42, 22 42, 17 48 Z';
  const head = 'M16 34 C16 21, 23 13, 32 13 C41 13, 48 21, 48 34 C48 45, 41 52, 32 52 C23 52, 16 45, 16 34 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={outerL} {...SILHOUETTE_PROPS} />
        <path d={outerR} {...SILHOUETTE_PROPS} />
        <path d={outerB} {...SILHOUETTE_PROPS} />
        <path d={head} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-head`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#d7f3c7" />
          <stop offset="55%" stopColor="#b4e2a0" />
          <stop offset="100%" stopColor="#8fca7c" />
        </linearGradient>
      </defs>
      {/* Flared outer petal leaves */}
      <path d={outerL} fill="#88c978" {...STROKE_PROPS} />
      <path d={outerR} fill="#76b867" {...STROKE_PROPS} />
      <path d={outerB} fill="#7ec06f" {...STROKE_PROPS} />
      {/* Round layered inner head */}
      <path d={head} fill={`url(#${id}-head)`} {...STROKE_PROPS} />
      {/* Overlapping inner leaf curves */}
      <path d="M18 32 C22 22, 33 20, 41 27" fill="none" {...THIN_STROKE_PROPS} opacity="0.7" />
      <path d="M46 31 C42 22, 32 23, 25 32" fill="none" {...THIN_STROKE_PROPS} opacity="0.65" />
      <path d="M21 43 C27 36, 37 36, 43 43" fill="none" {...THIN_STROKE_PROPS} opacity="0.6" />
      {/* White leaf veins on flared outer leaves */}
      <path d="M26 49 Q17 42 14 28" fill="none" stroke="#f5fce9" strokeWidth={1.6} strokeLinecap="round" opacity="0.85" />
      <path d="M17 38 L12.5 34" fill="none" stroke="#f5fce9" strokeWidth={1.2} strokeLinecap="round" opacity="0.8" />
      <path d="M38 49 Q47 42 50 28" fill="none" stroke="#f5fce9" strokeWidth={1.6} strokeLinecap="round" opacity="0.85" />
      <path d="M47 38 L51.5 34" fill="none" stroke="#f5fce9" strokeWidth={1.2} strokeLinecap="round" opacity="0.8" />
      {/* Soft top highlight */}
      <ellipse cx="27" cy="20.5" rx="4.5" ry="2.2" transform="rotate(-18 27 20.5)" fill="#ffffff" opacity="0.5" />
    </CropSvgShell>
  );
};

export const CABBAGE_ART: CropArtSet = {
  Seed: CabbageSeed,
  Sprout: CabbageSprout,
  Growing: CabbageGrowing,
  Mature: CabbageMature,
};

/* =========================================================================
 * 4. STRAWBERRY — สตรอว์เบอร์รีน้ำค้าง
 * ========================================================================= */

const StrawberrySeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <ellipse cx="25.5" cy="48.5" rx="2.1" ry="1.5" transform="rotate(-20 25.5 48.5)" fill="#f4d08a" {...THIN_STROKE_PROPS} />
    <ellipse cx="32" cy="46.5" rx="2.2" ry="1.6" fill="#f9dc9e" {...THIN_STROKE_PROPS} />
    <ellipse cx="38.5" cy="49" rx="2" ry="1.5" transform="rotate(20 38.5 49)" fill="#ecc67b" {...THIN_STROKE_PROPS} />
  </CropSvgShell>
);

const StrawberrySprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 V36" fill="none" stroke="#6aa960" strokeWidth={2} strokeLinecap="round" />
    {/* Characteristic trifoliate strawberry sprout */}
    <path d="M32 37 C24 34, 18 37, 20 42 C23 45, 29 42, 32 38 Z" fill="#82c372" {...STROKE_PROPS} />
    <path d="M32 37 C40 34, 46 37, 44 42 C41 45, 35 42, 32 38 Z" fill="#73b464" {...STROKE_PROPS} />
    <path d="M32 37 C27 30, 28 24, 32 24 C36 24, 37 30, 32 37 Z" fill="#9bd688" {...STROKE_PROPS} />
  </CropSvgShell>
);

const StrawberryGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    {/* Leafy bush */}
    <path d="M30 47 C18 45, 12 37, 17 29 C21 24, 28 30, 31 40 Z" fill="#82c472" {...STROKE_PROPS} />
    <path d="M34 47 C46 45, 52 37, 47 29 C43 24, 36 30, 33 40 Z" fill="#71b362" {...STROKE_PROPS} />
    <path d="M32 43 C25 32, 26 20, 32 19 C38 20, 39 32, 32 43 Z" fill="#99d586" {...STROKE_PROPS} />
    {/* Little white strawberry flower */}
    <g transform="translate(21 31)">
      <circle cx="0" cy="-3.2" r="2.4" fill="#fffdf9" {...THIN_STROKE_PROPS} />
      <circle cx="3" cy="-1" r="2.4" fill="#fffdf9" {...THIN_STROKE_PROPS} />
      <circle cx="1.8" cy="2.6" r="2.4" fill="#fffdf9" {...THIN_STROKE_PROPS} />
      <circle cx="-1.8" cy="2.6" r="2.4" fill="#fffdf9" {...THIN_STROKE_PROPS} />
      <circle cx="-3" cy="-1" r="2.4" fill="#fffdf9" {...THIN_STROKE_PROPS} />
      <circle cx="0" cy="0" r="2.1" fill="#fbd778" />
    </g>
    {/* Young blush-green hanging berry */}
    <path d="M36 37 C36 34, 44 34, 44 37 C44 42, 41.5 46, 40 46.5 C38.5 46, 36 42, 36 37 Z" fill="#e8c8b0" {...STROKE_PROPS} />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const StrawberryMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  const berry = 'M15 29 C15 20, 22 17, 29 18 C36 17, 43 20, 43 29 C43 41, 35 55, 29 56.5 C23 55, 15 41, 15 29 Z';
  const calyx = 'M29 12 L31.5 17.5 L39 15 L34.5 20.5 L42 23.5 L33.5 23 L29 27 L24.5 23 L16 23.5 L23.5 20.5 L19 15 L26.5 17.5 Z';
  const flowerOutline = 'M49 26 A4 4 0 1 1 54 31 A4 4 0 1 1 51 38 A4 4 0 1 1 44 36 A4 4 0 1 1 43 29 A4 4 0 1 1 49 26 Z';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={berry} {...SILHOUETTE_PROPS} />
        <path d={calyx} {...SILHOUETTE_PROPS} />
        <circle cx="48.5" cy="31" r="7.5" {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-berry`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#fa8f9e" />
          <stop offset="55%" stopColor="#ee6b7f" />
          <stop offset="100%" stopColor="#d95369" />
        </linearGradient>
      </defs>
      {/* Small vine connecting white blossom */}
      <path d="M35 20 Q44 19 48 27" fill="none" stroke="#76b766" strokeWidth={2} strokeLinecap="round" />
      {/* Heart-cone berry */}
      <path d={berry} fill={`url(#${id}-berry)`} {...STROKE_PROPS} />
      <path d="M39 27 C40 38, 34 50, 29 54.5 C34 52, 41 40, 41 28 Z" fill="#c73d55" opacity="0.22" />
      {/* Tiny golden seeds */}
      <ellipse cx="22" cy="30" rx="1.1" ry="1.6" fill="#ffebb0" />
      <ellipse cx="29" cy="32" rx="1.1" ry="1.6" fill="#ffebb0" />
      <ellipse cx="36" cy="30" rx="1.1" ry="1.6" fill="#ffebb0" />
      <ellipse cx="24" cy="39" rx="1.1" ry="1.6" fill="#ffebb0" />
      <ellipse cx="32" cy="40" rx="1.1" ry="1.6" fill="#ffebb0" />
      <ellipse cx="28.5" cy="48" rx="1.1" ry="1.6" fill="#ffebb0" />
      {/* Highlight */}
      <ellipse cx="21.5" cy="26" rx="3.2" ry="1.7" transform="rotate(-35 21.5 26)" fill="#ffffff" opacity="0.48" />
      {/* 5-point leafy calyx */}
      <path d={calyx} fill="#87c976" {...STROKE_PROPS} />
      <path d="M29 14 V10" fill="none" {...STROKE_PROPS} />
      {/* Charming white blossom beside fruit */}
      <g transform="translate(48.5 31.5)">
        <circle cx="0" cy="-4.6" r="3.4" fill="#fffdf8" {...THIN_STROKE_PROPS} />
        <circle cx="4.3" cy="-1.4" r="3.4" fill="#fffdf8" {...THIN_STROKE_PROPS} />
        <circle cx="2.7" cy="3.7" r="3.4" fill="#fffdf8" {...THIN_STROKE_PROPS} />
        <circle cx="-2.7" cy="3.7" r="3.4" fill="#fffdf8" {...THIN_STROKE_PROPS} />
        <circle cx="-4.3" cy="-1.4" r="3.4" fill="#fffdf8" {...THIN_STROKE_PROPS} />
        <circle cx="0" cy="0" r="2.8" fill="#fbd775" {...THIN_STROKE_PROPS} />
      </g>
      <path d={flowerOutline} fill="none" opacity="0" />
    </CropSvgShell>
  );
};

export const STRAWBERRY_ART: CropArtSet = {
  Seed: StrawberrySeed,
  Sprout: StrawberrySprout,
  Growing: StrawberryGrowing,
  Mature: StrawberryMature,
};

/* =========================================================================
 * 5. TOMATO — มะเขือเทศแก้มแดง
 * ========================================================================= */

const TomatoSeed: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M24 49 C24 46.5, 27 46, 28 48.5 C27 50.5, 24 50.5, 24 49 Z" fill="#f7e5b7" {...THIN_STROKE_PROPS} />
    <path d="M31 46.8 C31 44.3, 34 44, 35 46.5 C34 48.5, 31 48.3, 31 46.8 Z" fill="#fcf0cd" {...THIN_STROKE_PROPS} />
    <path d="M38 49.2 C38 46.8, 41 46.5, 42 48.8 C41 50.5, 38 50.5, 38 49.2 Z" fill="#eed7a4" {...THIN_STROKE_PROPS} />
  </CropSvgShell>
);

const TomatoSprout: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    <SoilMound />
    <path d="M32 49 Q31 40 32 32" fill="none" stroke="#6aa75f" strokeWidth={2.2} strokeLinecap="round" />
    {/* Slender pointed tomato sprout leaves */}
    <path d="M32 36 C25 32, 16 32, 16 36 C19 40, 27 40, 32 37 Z" fill="#89c878" {...STROKE_PROPS} />
    <path d="M32 34 C39 29, 48 29, 48 33 C45 37, 37 38, 32 35 Z" fill="#77b867" {...STROKE_PROPS} />
    <path d="M32 32 C31 28, 34 25, 36 27" fill="none" stroke="#6aa75f" strokeWidth={1.6} strokeLinecap="round" />
  </CropSvgShell>
);

const TomatoGrowing: React.FC<ArtProps> = ({ size, className, label }) => (
  <CropSvgShell size={size} className={className} label={label}>
    {/* Curling vine & serrated leaves */}
    <path d="M31 49 C29 36, 30 22, 36 16 C40 12, 45 15, 42 19" fill="none" stroke="#68a65c" strokeWidth={2.3} strokeLinecap="round" />
    <path d="M30 34 C22 29, 15 30, 16 36 C20 40, 26 39, 30 35 Z" fill="#86c676" {...STROKE_PROPS} />
    <path d="M32 25 C40 20, 48 21, 47 27 C43 31, 36 30, 32 26 Z" fill="#75b665" {...STROKE_PROPS} />
    {/* Small green-blush baby tomato */}
    <ellipse cx="37" cy="40" rx="8.5" ry="7.2" fill="#c7dc8e" {...STROKE_PROPS} />
    <ellipse cx="34.5" cy="38" rx="3" ry="1.8" transform="rotate(-22 34.5 38)" fill="#f4b59c" opacity="0.65" />
    <path d="M37 33 L34 31 M37 33 L40 31 M37 33 L37 30" fill="none" stroke="#629e56" strokeWidth={1.4} strokeLinecap="round" />
    <SoilMound y={52} rx={19} ry={5.8} />
  </CropSvgShell>
);

const TomatoMature: React.FC<ArtProps> = ({ size, silhouette, className, label }) => {
  const id = useId();
  // Plump 3-lobed round-flat tomato silhouette
  const body =
    'M12 37 C12 26, 20 21, 28 23 C30 23.5, 34 23.5, 36 23 C44 21, 52 26, 52 37 C52 48, 43 55, 35 55 C33 55, 31 55, 29 55 C21 55, 12 48, 12 37 Z';
  const calyx = 'M32 18 L34.5 22.5 L42 20.5 L37 25 L41 29.5 L33.5 27 L32 31 L30.5 27 L23 29.5 L27 25 L22 20.5 L29.5 22.5 Z';
  const vine = 'M32 19 C32 12, 37 7, 43 8 C47 9, 48 13, 44 15 C41 16, 39 13, 41 11';

  if (silhouette) {
    return (
      <CropSvgShell size={size} className={className} label={label}>
        <path d={vine} fill="none" stroke={SILHOUETTE_PROPS.stroke} strokeWidth={3} strokeLinecap="round" />
        <path d={body} {...SILHOUETTE_PROPS} />
        <path d={calyx} {...SILHOUETTE_PROPS} />
      </CropSvgShell>
    );
  }

  return (
    <CropSvgShell size={size} className={className} label={label}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#fa9082" />
          <stop offset="52%" stopColor="#ee6b5f" />
          <stop offset="100%" stopColor="#d95349" />
        </linearGradient>
      </defs>
      {/* Graceful curling vine */}
      <path d={vine} fill="none" stroke="#75b665" strokeWidth={2.4} strokeLinecap="round" />
      <path d={vine} fill="none" {...THIN_STROKE_PROPS} opacity="0.55" />
      {/* Plump 3-lobed round-flat tomato */}
      <path d={body} fill={`url(#${id}-body)`} {...STROKE_PROPS} />
      {/* Subtle lobe contours & shading */}
      <path d="M23 26 C18 33, 19 46, 26 52" fill="none" stroke="#d54e45" strokeWidth={1.2} strokeLinecap="round" opacity="0.35" />
      <path d="M41 26 C46 33, 45 46, 38 52" fill="none" stroke="#d54e45" strokeWidth={1.2} strokeLinecap="round" opacity="0.35" />
      <path d="M48 33 C50 43, 42 52, 32 53.5 C40 52, 47 44, 48 34 Z" fill="#c73d36" opacity="0.2" />
      {/* Glossy curved highlight */}
      <path d="M18 35 C18.5 29, 22 26, 26 26.5" fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity="0.55" />
      <circle cx="19" cy="40.5" r="1.5" fill="#ffffff" opacity="0.5" />
      {/* Star calyx */}
      <path d={calyx} fill="#84c574" {...STROKE_PROPS} />
    </CropSvgShell>
  );
};

export const TOMATO_ART: CropArtSet = {
  Seed: TomatoSeed,
  Sprout: TomatoSprout,
  Growing: TomatoGrowing,
  Mature: TomatoMature,
};
