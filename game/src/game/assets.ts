import backdropImg from '../assets/images/luna_garden_backdrop.webp';
import greenhouseImg from '../assets/images/luna_cottage_greenhouse.webp';
import shopkeeperImg from '../assets/images/luna_shopkeeper_portrait.webp';
import mochiBunnyImg from '../assets/images/luna_pet_mochi_bunny.webp';
import almanacCrestImg from '../assets/images/luna_almanac_crest.webp';

/**
 * E-2: Vite-bundled WebP image assets (each <= 200 KB) separated from pure TS game data
 * so Node/tsx CLI scripts and unit tests can import src/game/data.ts without asset loaders.
 */
export const GAME_ASSETS = {
  backdrop: backdropImg,
  greenhouse: greenhouseImg,
  shopkeeper: shopkeeperImg,
  mochiBunny: mochiBunnyImg,
  almanacCrest: almanacCrestImg,
} as const;

let coverPreloaded = false;

/** Preloads ONLY the Title Screen cover backdrop image via Vite's resolved URL. */
export function preloadCoverImage(): void {
  if (coverPreloaded || typeof document === 'undefined') return;
  coverPreloaded = true;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = GAME_ASSETS.backdrop;
  link.type = 'image/webp';
  document.head.appendChild(link);
}
