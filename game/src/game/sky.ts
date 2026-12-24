import type {GameState,WeatherType,TimePhase} from './types';

export type Preview={time?:'NIGHT'|'MORNING';weather?:WeatherType};
export type Sky={phase:TimePhase;night:boolean;weather:WeatherType;simulated:boolean};
// Presentation only. Never pass a simulated phase into crop, calendar or NPC rules.
export function skyFor(state:Pick<GameState,'timePhase'|'weather'>,preview:Preview):Sky{
  const phase=preview.time??state.timePhase;
  return {phase,night:phase==='NIGHT',weather:preview.weather??state.weather,
    simulated:!!(preview.time||preview.weather)};
}
