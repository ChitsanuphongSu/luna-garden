import type {GameState,WeatherType,TimePhase} from './types';

export type Preview={time?:'NIGHT'|'MORNING';weather?:WeatherType};
export type Sky={phase:TimePhase;night:boolean;weather:WeatherType;simulated:boolean};
// Presentation only. Never pass a simulated phase into crop, calendar or NPC rules.
export function skyFor(state:Pick<GameState,'timePhase'|'weather'>,preview:Preview):Sky{
  const phase=preview.time??state.timePhase;
  return {phase,night:phase==='NIGHT',weather:preview.weather??state.weather,
    simulated:!!(preview.time||preview.weather)};
}

export function getTimePhaseFromEnergy(energy: number, maxEnergy: number): TimePhase {
  const ratio = energy / Math.max(1, maxEnergy);
  if (ratio > 0.7) return 'MORNING';
  if (ratio > 0.42) return 'AFTERNOON';
  if (ratio > 0.16) return 'EVENING';
  return 'NIGHT';
}

export function afterWork(prev:Pick<GameState, 'timePhase' | 'maxEnergy'>,energy:number){
  const phases=['MORNING','AFTERNOON','EVENING','NIGHT'];
  const phase=getTimePhaseFromEnergy(energy,prev.maxEnergy);
  return phases.indexOf(phase)<phases.indexOf(prev.timePhase)?prev.timePhase:phase;
}
