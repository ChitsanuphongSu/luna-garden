import {
  CABBAGE_ART,
  CARROT_ART,
  RADISH_ART,
  STRAWBERRY_ART,
  TOMATO_ART,
} from './baseCropsA';
import {
  CORN_ART,
  PUMPKIN_ART,
  SNOW_TURNIP_ART,
  SWEET_POTATO_ART,
  WINTER_BERRY_ART,
} from './baseCropsB';
import {
  CLOUD_BERRY_ART,
  CRYSTAL_RADISH_ART,
  HEART_TOMATO_ART,
  MOON_PUMPKIN_ART,
  RAINBOW_CARROT_ART,
  STARLIGHT_CABBAGE_ART,
} from './hybridCropsA';
import {
  AURORA_TURNIP_ART,
  DEW_MELON_ART,
  HONEY_CORN_ART,
  LUNA_BLOSSOM_ART,
  ROSE_RADISH_ART,
  VELVET_YAM_ART,
} from './hybridCropsB';
import type { CropArtSet } from './shared';

export type { ArtProps, CropArtSet } from './shared';
export { CROP_STROKE } from './shared';

import {marketArt} from './marketCrops';
export const CROP_ART: Record<string, CropArtSet> = {
  ...marketArt,
  // 10 Base Crops
  radish: RADISH_ART,
  carrot: CARROT_ART,
  cabbage: CABBAGE_ART,
  strawberry: STRAWBERRY_ART,
  tomato: TOMATO_ART,
  corn: CORN_ART,
  sweet_potato: SWEET_POTATO_ART,
  pumpkin: PUMPKIN_ART,
  snow_turnip: SNOW_TURNIP_ART,
  winter_berry: WINTER_BERRY_ART,

  // 12 Hybrid Crops
  rainbow_carrot: RAINBOW_CARROT_ART,
  crystal_radish: CRYSTAL_RADISH_ART,
  heart_tomato: HEART_TOMATO_ART,
  starlight_cabbage: STARLIGHT_CABBAGE_ART,
  moon_pumpkin: MOON_PUMPKIN_ART,
  cloud_berry: CLOUD_BERRY_ART,
  honey_corn: HONEY_CORN_ART,
  velvet_yam: VELVET_YAM_ART,
  aurora_turnip: AURORA_TURNIP_ART,
  rose_radish: ROSE_RADISH_ART,
  dew_melon: DEW_MELON_ART,
  luna_blossom: LUNA_BLOSSOM_ART,
};
