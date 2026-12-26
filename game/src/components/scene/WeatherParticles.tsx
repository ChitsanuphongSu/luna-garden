import {useReducedMotion} from '../../game/preferences';
import {ModelView} from '../ModelView';
import React, { useMemo } from 'react';
import { Season, WeatherType } from '../../game/types';

interface WeatherParticlesProps {
  season: Season;
  weather: WeatherType;
}

// Screen-space rain and glints, plus stars rendered with the shared model camera.
export const WeatherParticles: React.FC<WeatherParticlesProps> = ({
  weather,
}) => {
  const particles = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => ({
      id: i,
      left: `${(i * 17 + 6) % 92}%`,
      delay: `${(i * 0.72) % 6.5}s`,
      duration:
        weather === 'RAINY'
          ? `${0.9 + (i % 4) * 0.16}s`
          : `${7.5 + (i % 5) * 1.3}s`,
      scale: 0.78 + (i % 3) * 0.18,
    }));
  }, [weather]);

  const ripples = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => ({
      id: i,
      left: `${18 + i * 13}%`,
      top: `${54 + (i % 3) * 11}%`,
      delay: `${i * 0.35}s`,
    }));
  }, []);

  if (useReducedMotion()) return null;
  if (weather === 'RAINY') {
    return (
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {particles.map((p) => (
          <span
            key={p.id}
            className="absolute top-0 w-[2px] h-6 rounded-full bg-[#7db6df]/75 animate-rain"
            style={{
              left: p.left,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
        {/* Ground water splash ripples */}
        {ripples.map((r) => (
          <i key={r.id} className="absolute animate-rain-ripple rounded-full border border-sky-200"
            style={{width:24,height:10,left:r.left,top:r.top,animationDelay:r.delay}} aria-hidden/>
        ))}
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute top-0 animate-drift"
          style={{
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          {weather==='STARFALL'&&p.scale<.9?
            <span aria-hidden style={{display:'block',width:5,height:5,borderRadius:'50%',background:'#ffffbd',boxShadow:'0 0 9px 4px #d6ff7499'}}/>:
          <ModelView kind="motif" id={weather==='STARFALL'?'stars':'petals'} size={Math.round(16*p.scale)}/>}
        </div>
      ))}
    </div>
  );
};
