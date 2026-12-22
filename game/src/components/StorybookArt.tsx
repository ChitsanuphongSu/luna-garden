import React from 'react';
import { CROP_MAP } from '../game/data';
import { WeatherType } from '../game/types';
import { CROP_ART, CROP_STROKE } from './crops';

interface CropArtProps {
  cropId: string;
  size?: number;
  silhouette?: boolean;
  className?: string;
}

const INK = '#5b4437';

export const CropIllustration: React.FC<CropArtProps> = ({
  cropId,
  size = 56,
  silhouette = false,
  className = '',
}) => {
  const crop = CROP_MAP[cropId];
  const art = CROP_ART[cropId];
  if (!crop || !art) return null;

  const MatureComp = art.Mature;
  return (
    <MatureComp
      size={size}
      silhouette={silhouette}
      className={className}
      label={silhouette ? 'พันธุ์ผักปริศนา' : crop.nameTh}
    />
  );
};

export const GrowthStageArt: React.FC<{
  cropId: string;
  growthDays: number;
  growDays: number;
  quality: 'normal' | 'golden';
}> = ({ cropId, growthDays, growDays, quality }) => {
  const crop = CROP_MAP[cropId];
  const art = CROP_ART[cropId];
  if (!crop || !art) return null;

  const progress = growthDays / Math.max(1, growDays);

  if (progress >= 1) {
    return (
      <div className="relative flex items-center justify-center animate-sway">
        <CropIllustration cropId={cropId} size={58} />
        {quality === 'golden' && (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            className="absolute -top-1 -right-1 animate-sparkle"
            aria-label="เกรดดาว"
          >
            <path
              d="M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z"
              fill="#f6ca4d"
              stroke={CROP_STROKE}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    );
  }

  if (growthDays === 0) {
    const SeedComp = art.Seed;
    return <SeedComp size={46} label={`เมล็ด${crop.nameTh}`} />;
  }

  if (progress < 0.5) {
    const SproutComp = art.Sprout;
    return <SproutComp size={48} label={`ต้นอ่อน${crop.nameTh}`} />;
  }

  const GrowingComp = art.Growing;
  return <GrowingComp size={52} label={`${crop.nameTh}กำลังเติบโต`} />;
};

export const PetSprite: React.FC<{
  petId: 'mochi' | 'pangpond' | 'marmalade';
  size?: number;
  sleeping?: boolean;
}> = ({ petId, size = 54, sleeping = false }) => {
  if (petId === 'mochi') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-label="น้องกระต่ายโมจิ">
        {/* Soft shadow */}
        <ellipse cx="32" cy="55" rx="14" ry="4" fill="rgba(70,54,44,0.18)" />
        {/* Lop ears */}
        <ellipse cx="18" cy="31" rx="6" ry="12" transform="rotate(14 18 31)" fill="#f8efe2" stroke={INK} strokeWidth="2" />
        <ellipse cx="46" cy="31" rx="6" ry="12" transform="rotate(-14 46 31)" fill="#f8efe2" stroke={INK} strokeWidth="2" />
        {/* Body */}
        <ellipse cx="32" cy="44" rx="14" ry="11" fill="#fffaf2" stroke={INK} strokeWidth="2" />
        {/* Head */}
        <circle cx="32" cy="27" r="13" fill="#fffaf2" stroke={INK} strokeWidth="2" />
        {/* Apricot scarf */}
        <path d="M21 36 Q32 42 43 36 L41 42 Q32 46 23 42 Z" fill="#f09c6d" stroke={INK} strokeWidth="1.8" />
        {/* Face */}
        {sleeping ? (
          <>
            <path d="M25 27 Q27 29 29 27" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M35 27 Q37 29 39 27" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="27" cy="26" r="1.8" fill={INK} />
            <circle cx="37" cy="26" r="1.8" fill={INK} />
          </>
        )}
        <circle cx="23.5" cy="29.5" r="2.5" fill="#f4b3bc" opacity="0.7" />
        <circle cx="40.5" cy="29.5" r="2.5" fill="#f4b3bc" opacity="0.7" />
        <path d="M30 29 Q32 31.5 34 29" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (petId === 'pangpond') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-label="น้องหมาปังปอนด์">
        <ellipse cx="32" cy="55" rx="14" ry="4" fill="rgba(70,54,44,0.18)" />
        {/* Pointy shiba ears */}
        <path d="M19 25 L16 12 L27 19 Z" fill="#e8ad6c" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d="M45 25 L48 12 L37 19 Z" fill="#e8ad6c" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        {/* Body */}
        <ellipse cx="32" cy="45" rx="14" ry="10" fill="#e8ad6c" stroke={INK} strokeWidth="2" />
        <ellipse cx="32" cy="46" rx="8" ry="6" fill="#fff7e8" />
        {/* Head */}
        <circle cx="32" cy="28" r="13" fill="#e8ad6c" stroke={INK} strokeWidth="2" />
        <ellipse cx="32" cy="33" rx="9" ry="7" fill="#fff7e8" />
        {/* Mini straw hat */}
        <ellipse cx="32" cy="17" rx="11" ry="3.5" fill="#f2d388" stroke={INK} strokeWidth="1.7" />
        <path d="M25 16 C25 10, 39 10, 39 16 Z" fill="#f2d388" stroke={INK} strokeWidth="1.7" />
        {/* Face */}
        {sleeping ? (
          <>
            <path d="M24.5 27.5 Q26.5 29.5 28.5 27.5" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M35.5 27.5 Q37.5 29.5 39.5 27.5" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="26.5" cy="27" r="1.8" fill={INK} />
            <circle cx="37.5" cy="27" r="1.8" fill={INK} />
          </>
        )}
        <ellipse cx="32" cy="30.5" rx="2.2" ry="1.5" fill={INK} />
        <path d="M29.5 33 Q32 35.5 34.5 33" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  // Marmalade orange tabby cat
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label="น้องแมวมาร์มาเลด">
      <ellipse cx="32" cy="55" rx="14" ry="4" fill="rgba(70,54,44,0.18)" />
      {/* Tail */}
      <path d="M45 48 C54 45, 55 34, 48 33" stroke="#f0a25e" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M45 48 C54 45, 55 34, 48 33" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      {/* Cat ears */}
      <path d="M20 24 L18 11 L29 18 Z" fill="#f0a25e" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M44 24 L46 11 L35 18 Z" fill="#f0a25e" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {/* Body */}
      <ellipse cx="32" cy="45" rx="13" ry="10" fill="#f5b476" stroke={INK} strokeWidth="2" />
      {/* Head */}
      <ellipse cx="32" cy="28" rx="13" ry="11.5" fill="#f5b476" stroke={INK} strokeWidth="2" />
      {/* Forehead stripes */}
      <path d="M32 18 V22 M28 19 L29 22 M36 19 L35 22" stroke="#cc7635" strokeWidth="1.8" strokeLinecap="round" />
      {/* Face */}
      {sleeping ? (
        <>
          <path d="M25 28.5 Q27 30.5 29 28.5" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M35 28.5 Q37 30.5 39 28.5" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M25 28 Q27 26 29 28" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M35 28 Q37 26 39 28" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      )}
      <path d="M30 31.5 Q32 33.5 34 31.5" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="31" r="2.2" fill="#f59ea8" opacity="0.65" />
      <circle cx="40" cy="31" r="2.2" fill="#f59ea8" opacity="0.65" />
    </svg>
  );
};

import {pieces} from '../game/decorArt';
import {newDecorIds} from '../game/furnishings';
export const DecorSprite: React.FC<{
  decorId: string;
  size?: number;
  isNight?: boolean;
}> = ({ decorId, size = 48, isNight = false }) => {
  if(newDecorIds.has(decorId))return <svg width={size} height={size} viewBox="-1 -1.92 2 2.12" aria-hidden>
    <ellipse cy=".02" rx=".68" ry=".12" fill="#73533133"/>
    {pieces(decorId,isNight).map(({shape,x,y,z,w,h,a,color},i)=>
      <g key={i} transform={`translate(${x+z*.12} ${-y+z*.27}) rotate(${-a*180/Math.PI})`}
        fill={color} stroke="#704a38" strokeWidth=".026">
        {shape==='tip'?<path d={`M0 ${-h/2} L${w/2} ${h/2} H${-w/2}Z`}/>:
         shape==='crescent'?<path d="M.26 -.4 A.47 .47 0 1 0 .36 .28 Q-.24 .23 .26 -.4"/>:
         shape==='ball'?<ellipse rx={w/2} ry={h/2}/>:<rect x={-w/2} y={-h/2} width={w} height={h} rx=".04"/>}
      </g>)}
  </svg>;
  switch (decorId) {
    case 'white_fence':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-label="รั้วไม้พาสเทล">
          <rect x="8" y="30" width="48" height="6" rx="2" fill="#f7efe2" stroke={INK} strokeWidth="2" />
          <rect x="8" y="42" width="48" height="6" rx="2" fill="#f7efe2" stroke={INK} strokeWidth="2" />
          {[14, 29, 44].map((x) => (
            <path
              key={x}
              d={`M${x} 54 V24 L${x + 4} 18 L${x + 8} 24 V54 Z`}
              fill="#fffaf0"
              stroke={INK}
              strokeWidth="2"
              strokeLinejoin="round"
            />
          ))}
        </svg>
      );
    case 'flower_bed':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-label="แปลงดอกไม้">
          <ellipse cx="32" cy="48" rx="22" ry="7" fill="#89b879" stroke={INK} strokeWidth="2" />
          <path d="M22 46 V28 M34 47 V24 M45 46 V31" stroke="#5b925e" strokeWidth="2.5" strokeLinecap="round" />
          {/* Sunflower */}
          <circle cx="22" cy="26" r="8" fill="#f7d060" stroke={INK} strokeWidth="1.8" />
          <circle cx="22" cy="26" r="3.5" fill="#8c5f3f" />
          {/* Lavender */}
          <ellipse cx="34" cy="21" rx="4" ry="8" fill="#b79ae0" stroke={INK} strokeWidth="1.8" />
          {/* Pink daisy */}
          <circle cx="45" cy="29" r="6.5" fill="#f5a7b8" stroke={INK} strokeWidth="1.8" />
          <circle cx="45" cy="29" r="2.6" fill="#fae288" />
        </svg>
      );
    case 'scarecrow':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-label="หุ่นไล่กา">
          <ellipse cx="32" cy="55" rx="12" ry="3.5" fill="rgba(70,54,44,0.18)" />
          <path d="M32 54 V26 M16 34 H48" stroke="#9e7450" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M23 33 L41 33 L39 48 L25 48 Z" fill="#84b0c9" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="32" cy="25" r="8" fill="#f5e3c6" stroke={INK} strokeWidth="2" />
          <ellipse cx="32" cy="18" rx="14" ry="3.5" fill="#ebd080" stroke={INK} strokeWidth="2" />
          <path d="M24 17 L32 8 L40 17 Z" fill="#ebd080" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="29.5" cy="24.5" r="1.3" fill={INK} />
          <circle cx="34.5" cy="24.5" r="1.3" fill={INK} />
          <path d="M30 28 Q32 30 34 28" stroke={INK} strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'garden_lantern':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-label="โคมไฟหิ่งห้อย">
          <circle
            cx="36"
            cy="30"
            r="26"
            fill="#ffe48c"
            style={{
              opacity: isNight ? 0.45 : 0,
              transition: 'opacity 900ms ease-in-out',
            }}
          />
          <circle
            cx="36"
            cy="30"
            r="16"
            fill="#fff3b5"
            style={{
              opacity: isNight ? 0.65 : 0,
              transition: 'opacity 900ms ease-in-out',
            }}
          />
          <path d="M22 54 V16 C22 12, 36 12, 36 18 V22" stroke="#7d614e" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <rect
            x="29"
            y="22"
            width="14"
            height="17"
            rx="4"
            fill={isNight ? '#ffef9e' : '#fdf4d3'}
            stroke={INK}
            strokeWidth="2"
          />
          <path d="M27 22 H45" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="36" cy="30" r="3.2" fill={isNight ? '#f7b93c' : '#e8b658'} />
        </svg>
      );
    case 'rose_arch':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-label="ซุ้มกุหลาบ">
          <path d="M12 56 V28 C12 12, 52 12, 52 28 V56" stroke="#7ea874" strokeWidth="5.5" fill="none" strokeLinecap="round" />
          <path d="M12 56 V28 C12 12, 52 12, 52 28 V56" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle cx="19" cy="22" r="4.5" fill="#f295ab" stroke={INK} strokeWidth="1.6" />
          <circle cx="32" cy="14" r="5" fill="#f6b3c2" stroke={INK} strokeWidth="1.6" />
          <circle cx="45" cy="22" r="4.5" fill="#f295ab" stroke={INK} strokeWidth="1.6" />
          <circle cx="15" cy="34" r="3.6" fill="#f6b3c2" stroke={INK} strokeWidth="1.4" />
          <circle cx="49" cy="34" r="3.6" fill="#f6b3c2" stroke={INK} strokeWidth="1.4" />
        </svg>
      );
    case 'mini_pond':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-label="บ่อน้ำเป็ดน้อย">
          <ellipse cx="32" cy="43" rx="24" ry="12.5" fill="#8bc7e2" stroke={INK} strokeWidth="2.2" />
          <ellipse cx="26" cy="42" rx="10" ry="4" fill="#c7e8f7" opacity="0.72" />
          {/* Gently bobbing little yellow duck */}
          <g className="animate-duck-bob" style={{ transformOrigin: '38px 37px' }}>
            <ellipse cx="36" cy="38" rx="7" ry="5" fill="#fae078" stroke={INK} strokeWidth="1.8" />
            <circle cx="40" cy="32" r="4.5" fill="#fae078" stroke={INK} strokeWidth="1.8" />
            <path d="M44 32 L48 33 L44 34 Z" fill="#ea8e4d" stroke={INK} strokeWidth="1.2" />
            <circle cx="41" cy="31.2" r="1" fill={INK} />
          </g>
        </svg>
      );
  }
};

export const CustomerAvatar: React.FC<{
  avatarKey: 'grandma' | 'bear' | 'duck' | 'uncle' | 'pip';
  size?: number;
}> = ({ avatarKey, size = 44 }) => {
  const bgMap = {
    grandma: '#f6e4ea',
    bear: '#f3e4d2',
    duck: '#fbf2ce',
    uncle: '#e1eedf',
    pip: '#e6e2f5',
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 rounded-full border border-[#d7c1a3]"
      style={{ backgroundColor: bgMap[avatarKey] }}
      aria-hidden="true"
    >
      {avatarKey === 'bear' && (
        <g>
          <circle cx="20" cy="20" r="7" fill="#c5946d" stroke={INK} strokeWidth="2" />
          <circle cx="44" cy="20" r="7" fill="#c5946d" stroke={INK} strokeWidth="2" />
          <circle cx="32" cy="34" r="16" fill="#c5946d" stroke={INK} strokeWidth="2" />
          <ellipse cx="32" cy="39" rx="7" ry="5" fill="#f3dfc7" />
          <circle cx="26" cy="32" r="1.8" fill={INK} />
          <circle cx="38" cy="32" r="1.8" fill={INK} />
          <ellipse cx="32" cy="37" rx="2.5" ry="1.7" fill={INK} />
        </g>
      )}
      {avatarKey === 'duck' && (
        <g>
          <circle cx="32" cy="35" r="15" fill="#fae07a" stroke={INK} strokeWidth="2" />
          <ellipse cx="32" cy="40" rx="6" ry="3.2" fill="#ec9354" stroke={INK} strokeWidth="1.8" />
          <circle cx="26" cy="32" r="1.8" fill={INK} />
          <circle cx="38" cy="32" r="1.8" fill={INK} />
          <circle cx="22" cy="36" r="2.5" fill="#f4a4b0" opacity="0.7" />
          <circle cx="42" cy="36" r="2.5" fill="#f4a4b0" opacity="0.7" />
        </g>
      )}
      {avatarKey === 'grandma' && (
        <g>
          <circle cx="32" cy="18" r="8" fill="#e6e2dc" stroke={INK} strokeWidth="2" />
          <circle cx="32" cy="35" r="14" fill="#fbe5d3" stroke={INK} strokeWidth="2" />
          <path d="M18 33 C18 21, 46 21, 46 33" fill="#e6e2dc" stroke={INK} strokeWidth="2" />
          <circle cx="26.5" cy="35" r="3.5" fill="none" stroke={INK} strokeWidth="1.6" />
          <circle cx="37.5" cy="35" r="3.5" fill="none" stroke={INK} strokeWidth="1.6" />
          <path d="M30 35 H34" stroke={INK} strokeWidth="1.6" />
          <path d="M29 42 Q32 45 35 42" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      )}
      {avatarKey === 'uncle' && (
        <g>
          <circle cx="32" cy="35" r="14" fill="#f7dcc5" stroke={INK} strokeWidth="2" />
          <path d="M17 28 Q32 16 47 28 Z" fill="#7ba37d" stroke={INK} strokeWidth="2" />
          <circle cx="27" cy="34" r="1.7" fill={INK} />
          <circle cx="37" cy="34" r="1.7" fill={INK} />
          <path d="M25 41 Q29 38 32 41 Q35 38 39 41" stroke="#8a7465" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>
      )}
      {avatarKey === 'pip' && (
        <g>
          <circle cx="32" cy="36" r="14" fill="#fce7d8" stroke={INK} strokeWidth="2" />
          <path d="M18 32 C18 18, 46 18, 46 32 C40 28, 24 28, 18 32 Z" fill="#9c7e6c" stroke={INK} strokeWidth="2" />
          <circle cx="27" cy="36" r="1.9" fill={INK} />
          <circle cx="37" cy="36" r="1.9" fill={INK} />
          <circle cx="23" cy="39" r="2.4" fill="#f5a5b3" opacity="0.7" />
          <circle cx="41" cy="39" r="2.4" fill="#f5a5b3" opacity="0.7" />
          <path d="M29.5 41 Q32 44 34.5 41" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};

export const WeatherIcon: React.FC<{ weather: WeatherType; size?: number }> = ({
  weather,
  size = 20,
}) => {
  if (weather === 'SUNNY') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="5" fill="#f5c656" stroke={INK} strokeWidth="1.6" />
        <path
          d="M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7 7M17 17L18.7 18.7M18.7 5.3L17 7M7 17L5.3 18.7"
          stroke="#e59e3c"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (weather === 'RAINY') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M7 15H17.5A3.5 3.5 0 0 0 18 8.1A5 5 0 0 0 8.3 7A3.8 3.8 0 0 0 7 15Z"
          fill="#c4dff0"
          stroke={INK}
          strokeWidth="1.5"
        />
        <path
          d="M9 18L8 21M13 18L12 21M17 18L16 21"
          stroke="#5c9bc9"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (weather === 'STARFALL') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M15 4A7.5 7.5 0 1 0 20 17A6 6 0 1 1 15 4Z"
          fill="#f6d573"
          stroke={INK}
          strokeWidth="1.5"
        />
        <circle cx="18" cy="7" r="1.5" fill="#e59ac0" />
        <circle cx="20" cy="11" r="1.1" fill="#89c5e0" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6.5 17H17.5A3.5 3.5 0 0 0 18 10.1A5 5 0 0 0 8.3 9A3.8 3.8 0 0 0 6.5 17Z"
        fill="#f0ebe2"
        stroke={INK}
        strokeWidth="1.5"
      />
    </svg>
  );
};
