import React, { useMemo } from 'react';
import { Season, WeatherType } from '../../game/types';

interface WeatherParticlesProps {
  season: Season;
  weather: WeatherType;
}

/**
 * Layer 14: Weather & Seasonal SVG Particles (<= 12 particles, compositor-only, reduced-motion safe)
 * - Rain: falling streaks + ground splash ripples
 * - Starfall: shimmering starlight motes (shooting stars rendered in sky layer)
 * - Spring: petal-shaped pink blossoms
 * - Summer: soft sunlit golden motes
 * - Autumn: curved autumn leaves
 * - Winter: crisp 6-point snowflakes
 */
export const WeatherParticles: React.FC<WeatherParticlesProps> = ({
  season,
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
          <svg
            key={r.id}
            width="24"
            height="10"
            viewBox="0 0 24 10"
            className="absolute animate-rain-ripple"
            style={{
              left: r.left,
              top: r.top,
              animationDelay: r.delay,
            }}
            aria-hidden="true"
          >
            <ellipse
              cx="12"
              cy="5"
              rx="10"
              ry="3.5"
              fill="none"
              stroke="#c9e6fa"
              strokeWidth="1.5"
            />
          </svg>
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
          weather === 'STARFALL' ? (
            <svg
              width={14 * p.scale}
              height={14 * p.scale}
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path
                d="M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z"
                fill="#FCE38A"
              />
            </svg>
          ) : season === 'SPRING' ? (
            /* Petal-shaped sakura blossom */
            <svg
              width={14 * p.scale}
              height={14 * p.scale}
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path
                d="M8 14 C3 11, 2 5, 6 2 C7 4, 8 4, 8 4 C8 4, 9 4, 10 2 C14 5, 13 11, 8 14 Z"
                fill="#F7BACB"
                stroke="#DF8CA4"
                strokeWidth="0.9"
              />
            </svg>
          ) : season === 'AUTUMN' ? (
            /* Leaf-shaped autumn leaf */
            <svg
              width={15 * p.scale}
              height={15 * p.scale}
              viewBox="0 0 18 18"
              aria-hidden="true"
            >
              <path
                d="M3 15 C4 7, 9 3, 16 2 C15 9, 11 14, 3 15 Z"
                fill={p.id % 2 === 0 ? '#E48C54' : '#ECA95A'}
                stroke="#A85730"
                strokeWidth="0.9"
              />
              <path d="M3 15 L12 6" stroke="#A85730" strokeWidth="0.8" />
            </svg>
          ) : season === 'WINTER' ? (
            /* Snowflake crystal */
            <svg
              width={14 * p.scale}
              height={14 * p.scale}
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <g stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round">
                <path d="M8 1.5 V14.5 M1.5 8 H14.5 M3.4 3.4 L12.6 12.6 M12.6 3.4 L3.4 12.6" />
              </g>
            </svg>
          ) : (
            /* Summer warm sunlit pollen/firefly mote */
            <svg
              width={11 * p.scale}
              height={11 * p.scale}
              viewBox="0 0 12 12"
              aria-hidden="true"
            >
              <circle cx="6" cy="6" r="4.5" fill="#FBE894" opacity="0.85" />
              <circle cx="6" cy="6" r="2" fill="#FFFBE0" />
            </svg>
          )}
        </div>
      ))}
    </div>
  );
};
