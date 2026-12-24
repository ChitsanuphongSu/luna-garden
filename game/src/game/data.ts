import {
  AlmanacMilestone,
  CropDef,
  DecorDef,
  PetDef,
  PlotTile,
  Season,
  TimePhase,
  WeatherType,
} from './types';

export const DAYS_PER_SEASON = 7;

/**
 * Phase D: Single source of truth for all economy prices, multipliers, and bonuses.
 * All UI copy and engine logic read from this object so displayed numbers never drift.
 */
export const GAME_ECONOMY = {
  hybridPremium: 0.65,
  startingCoins: 120,
  startingEnergy: 40,
  fertilizerPrice1: 30,
  fertilizerPrice5: 135,
  orderRefreshCost: 20,
  offSeasonSeedMultiplier: 1.35,
  seedFivePackDiscount: 0.05,
  inSeasonSellBonus: 0.1,
  goldenSellMultiplier: 1.5,
  maxSellMultiplier: 2.2,
  basketLv2SellBonus: 0.15,
  basketLv3SellBonus: 0.3,
  basketLv3GoldenBonus: 0.1,
  whiteFenceOrderBonus: 0.08,
  flowerBedMaxEnergy: 10,
  scarecrowGoldenBonus: 0.1,
  lanternPetEnergyBonus: 3,
  roseArchSellBonus: 0.08,
  miniPondMoistChance: 0.25,
  baseGoldenChance: 0.08,
  fertilizerGoldenBonus: 0.32,
  marmaladeGoldenBonus: 0.12,
  starfallGoldenBonus: 0.2,
  maxGoldenChance: 0.85,
  mochiPetEnergy: 6,
  pangpondMorningCoins: 18,
  pangpondPetCoins: 20,
  pangpondSellBonus: 0.05,
  almanacSellBonus: 0.15,
  orderBaseMultiplier: 1.28,
  orderHybridMultiplier: 1.4,
} as const;

export const SEASON_ORDER: Season[] = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];

export const SEASON_INFO: Record<
  Season,
  {
    nameTh: string;
    descTh: string;
    meadowBg: string;
    meadowAccent: string;
    skyTop: string;
    skyBottom: string;
    particleType: 'petals' | 'fireflies' | 'leaves' | 'snow';
    badgeColor: string;
  }
> = {
  SPRING: {
    nameTh: 'ฤดูใบไม้ผลิ',
    descTh: 'กลีบดอกไม้ปลิวละมุน ผักต้นอ่อนเติบโตสดชื่น',
    meadowBg: '#d8e8cf',
    meadowAccent: '#c4dcb6',
    skyTop: '#d7ecf5',
    skyBottom: '#f9f1df',
    particleType: 'petals',
    badgeColor: '#5c976b',
  },
  SUMMER: {
    nameTh: 'ฤดูร้อน',
    descTh: 'แดดอุ่นสีทอง ผลไม้และมะเขือเทศหวานฉ่ำ',
    meadowBg: '#d5e5be',
    meadowAccent: '#c2d8a3',
    skyTop: '#c4e4f7',
    skyBottom: '#fcf1cc',
    particleType: 'fireflies',
    badgeColor: '#d48b38',
  },
  AUTUMN: {
    nameTh: 'ฤดูใบไม้ร่วง',
    descTh: 'ลมเย็นกลิ่นอบเชย ฟักทองและมันหวานอุดมสมบูรณ์',
    meadowBg: '#e4dec1',
    meadowAccent: '#d6cba4',
    skyTop: '#dfd7e8',
    skyBottom: '#f7dec8',
    particleType: 'leaves',
    badgeColor: '#c96f44',
  },
  WINTER: {
    nameTh: 'ฤดูหนาว',
    descTh: 'หิมะโปรยเบาๆ เหมาะกับหัวผักกาดหิมะและเบอร์รีใส',
    meadowBg: '#dce7e8',
    meadowAccent: '#cadadb',
    skyTop: '#cddcea',
    skyBottom: '#f2f0ec',
    particleType: 'snow',
    badgeColor: '#5d8eb5',
  },
};

export const TIME_PHASE_INFO: Record<
  TimePhase,
  { nameTh: string; overlay: string; lanternGlow: number }
> = {
  MORNING: {
    nameTh: 'ยามเช้า',
    overlay: 'rgba(255, 248, 228, 0.04)',
    lanternGlow: 0,
  },
  AFTERNOON: {
    nameTh: 'ยามบ่าย',
    overlay: 'rgba(255, 232, 186, 0.1)',
    lanternGlow: 0.1,
  },
  EVENING: {
    nameTh: 'ยามเย็น',
    overlay: 'rgba(232, 146, 108, 0.22)',
    lanternGlow: 0.7,
  },
  NIGHT: {
    nameTh: 'ยามค่ำคืน',
    overlay: 'rgba(54, 62, 104, 0.38)',
    lanternGlow: 1,
  },
};

export const WEATHER_INFO: Record<
  WeatherType,
  { nameTh: string; effectTh: string }
> = {
  SUNNY: {
    nameTh: 'แดดสดใส',
    effectTh: 'อากาศแจ่มใส ผักชอบแสงแดด',
  },
  CLOUDY: {
    nameTh: 'ลมอ่อนเมฆลอย',
    effectTh: 'อากาศสบาย ทำงานเพลินไม่เหนื่อยง่าย',
  },
  RAINY: {
    nameTh: 'ฝนตกพรำๆ',
    effectTh: 'ฝนช่วยรดน้ำทุกแปลงให้อัตโนมัติ!',
  },
  STARFALL: {
    nameTh: 'ละอองดาวลูน่า',
    effectTh: `คืนพิเศษ! เพิ่มโอกาสได้ผักเกรดดาว +${Math.round(GAME_ECONOMY.starfallGoldenBonus * 100)}%`,
  },
};

import {expand} from './collection';
const originals:Omit<CropDef,'modelId'|'rarity'|'unlockRule'>[] = [
  // --- 10 BASE VEGETABLES (Phase D-3 balanced) ---
  {
    id: 'radish',
    nameTh: 'หัวไชเท้าแก้มชมพู',
    nameEn: 'Blush Radish',
    isHybrid: false,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 2,
    seedPrice: 10,
    sellPrice: 26,
    description: 'ผักโตไวขวัญใจมือใหม่ กรอบหวาน ปลูกได้ทุกฤดู',
    palette: { primary: '#f08c9d', secondary: '#fdf2f4', leaf: '#6cab74', accent: '#d96378' },
  },
  {
    id: 'carrot',
    nameTh: 'แครอทน้ำผึ้ง',
    nameEn: 'Honey Carrot',
    isHybrid: false,
    seasons: ['SPRING', 'AUTUMN'],
    growDays: 3,
    seedPrice: 14,
    sellPrice: 50,
    description: 'แครอทสีส้มละมุน กลิ่นหอมเหมือนน้ำผึ้งป่า น้องกระต่ายชอบมาก',
    palette: { primary: '#ee8f50', secondary: '#f8b77d', leaf: '#62a46a', accent: '#cc682b' },
  },
  {
    id: 'cabbage',
    nameTh: 'กะหล่ำปลีกลมดิก',
    nameEn: 'Plump Cabbage',
    isHybrid: false,
    seasons: ['SPRING', 'WINTER'],
    growDays: 3,
    seedPrice: 18,
    sellPrice: 64,
    description: 'ใบซ้อนกันเป็นชั้นนุ่มฟูเหมือนดอกกุหลาบสีเขียวอ่อน',
    palette: { primary: '#8cc483', secondary: '#cde8c4', leaf: '#5c9761', accent: '#a8d99c' },
  },
  {
    id: 'strawberry',
    nameTh: 'สตรอว์เบอร์รีน้ำค้าง',
    nameEn: 'Dew Strawberry',
    isHybrid: false,
    seasons: ['SPRING', 'SUMMER'],
    growDays: 4,
    seedPrice: 26,
    sellPrice: 104,
    description: 'ลูกสีแดงอมชมพูชุ่มฉ่ำ หอมหวานตั้งแต่ยังไม่เด็ดจากต้น',
    palette: { primary: '#e66c7c', secondary: '#f8a5b0', leaf: '#5fa068', accent: '#ffe794' },
  },
  {
    id: 'tomato',
    nameTh: 'มะเขือเทศแก้มแดง',
    nameEn: 'Rosy Tomato',
    isHybrid: false,
    seasons: ['SUMMER'],
    growDays: 4,
    seedPrice: 24,
    sellPrice: 96,
    description: 'มะเขือเทศลูกกลมใส เติบโตดีที่สุดใต้แดดอุ่นฤดูร้อน',
    palette: { primary: '#e56859', secondary: '#f49c8e', leaf: '#579660', accent: '#fce2c4' },
  },
  {
    id: 'corn',
    nameTh: 'ข้าวโพดแสงแดด',
    nameEn: 'Sunbeam Corn',
    isHybrid: false,
    seasons: ['SUMMER'],
    growDays: 5,
    seedPrice: 28,
    sellPrice: 140,
    description: 'เมล็ดสีเหลืองทองเรียงสวย เก็บความอุ่นของแสงอาทิตย์ไว้เต็มฝัก',
    palette: { primary: '#f2c85b', secondary: '#fae29c', leaf: '#6aa462', accent: '#d99e2e' },
  },
  {
    id: 'sweet_potato',
    nameTh: 'มันหวานสีม่วง',
    nameEn: 'Velvet Yam',
    isHybrid: false,
    seasons: ['AUTUMN'],
    growDays: 4,
    seedPrice: 22,
    sellPrice: 92,
    description: 'เผาร้อนๆ ในวันลมเย็น หอมละมุนจนเพื่อนบ้านเดินตามกลิ่น',
    palette: { primary: '#a979b8', secondary: '#d5b2df', leaf: '#6b9d64', accent: '#f0cf88' },
  },
  {
    id: 'pumpkin',
    nameTh: 'ฟักทองอบอุ่น',
    nameEn: 'Cozy Pumpkin',
    isHybrid: false,
    seasons: ['AUTUMN'],
    growDays: 5,
    seedPrice: 34,
    sellPrice: 150,
    description: 'ฟักทองผลโตสีส้มนวล เหมาะทำพายและซุปประจำเทศกาลฤดูใบไม้ร่วง',
    palette: { primary: '#e58e49', secondary: '#f5b87c', leaf: '#5f8b53', accent: '#c96f2d' },
  },
  {
    id: 'snow_turnip',
    nameTh: 'หัวผักกาดหิมะ',
    nameEn: 'Snow Turnip',
    isHybrid: false,
    seasons: ['WINTER'],
    growDays: 3,
    seedPrice: 22,
    sellPrice: 68,
    description: 'ขาวเนียนเหมือนปุยหิมะ รสชาติหวานเย็นชื่นใจในวันอากาศหนาว',
    palette: { primary: '#eef4f7', secondary: '#b9d6e8', leaf: '#6aa697', accent: '#8cb9d6' },
  },
  {
    id: 'winter_berry',
    nameTh: 'เบอร์รีน้ำแข็งใส',
    nameEn: 'Frost Berry',
    isHybrid: false,
    seasons: ['WINTER'],
    growDays: 5,
    seedPrice: 30,
    sellPrice: 132,
    description: 'พวงเบอร์รีสีฟ้าพาสเทล ระยิบระยับเหมือนหยดน้ำแข็งยามเช้า',
    palette: { primary: '#7fb5de', secondary: '#c5e2f7', leaf: '#5c9487', accent: '#ffffff' },
  },

  // --- 12 RARE HYBRID VEGETABLES (Phase D-4 formula: max(parent)+1 days, avg(parent)*2.6 rounded to 5, seed=sell*0.35) ---
  {
    id: 'rainbow_carrot',
    nameTh: 'แครอทสายรุ้ง',
    nameEn: 'Rainbow Carrot',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 5,
    seedPrice: 70,
    sellPrice: 200,
    description: 'แครอทแสนวิเศษที่ไล่เฉดสีพาสเทลราวกับสายรุ้งหลังฝนตก',
    riddle: 'รากหวานสีส้มพบผลไม้แดงของฤดูใบไม้ผลิ ลูกที่ได้มีครบทุกสีเหมือนหลังฝนซา',
    parents: ['carrot', 'strawberry'],
    palette: { primary: '#f59c78', secondary: '#f4d378', leaf: '#75c2a8', accent: '#d29ce8' },
  },
  {
    id: 'crystal_radish',
    nameTh: 'หัวไชเท้าคริสตัล',
    nameEn: 'Crystal Radish',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 4,
    seedPrice: 42,
    sellPrice: 120,
    description: 'ใสราวกับแก้วเจียระไน สะท้อนแสงแดดยามเช้าเป็นประกาย',
    riddle: 'หัวกลมแก้มชมพูไปเจอหัวขาวเย็นเฉียบของฤดูหนาว ผลลัพธ์ใสราวน้ำแข็งเจียระไน',
    parents: ['radish', 'snow_turnip'],
    palette: { primary: '#b5dff5', secondary: '#eef9ff', leaf: '#7cc2b4', accent: '#f3b7d2' },
  },
  {
    id: 'heart_tomato',
    nameTh: 'มะเขือเทศหัวใจชมพู',
    nameEn: 'Sweetheart Tomato',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 5,
    seedPrice: 91,
    sellPrice: 260,
    description: 'มะเขือเทศรูปหัวใจสีชมพูหวาน มักมอบให้คนสำคัญในหมู่บ้าน',
    riddle: 'ลูกกลมแดงของฤดูร้อนพบผลไม้หวานฤดูใบไม้ผลิ เมื่อรักกันจึงกลายเป็นรูปหัวใจ',
    parents: ['tomato', 'strawberry'],
    palette: { primary: '#f285a4', secondary: '#fcc4d4', leaf: '#69ad74', accent: '#fff2f6' },
  },
  {
    id: 'starlight_cabbage',
    nameTh: 'กะหล่ำปลีดวงดาว',
    nameEn: 'Starlight Cabbage',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 6,
    seedPrice: 89,
    sellPrice: 255,
    description: 'ใบสีครามอมมิ้นต์ที่มีจุดแสงดาวระยิบระยับซ่อนอยู่ด้านใน',
    riddle: 'ใบห่อสีเขียวแห่งฤดูใบไม้ผลิพบผลเบอร์รีเย็นยะเยือกของคืนฤดูหนาว ได้ผักที่กะพริบเหมือนดาว',
    parents: ['cabbage', 'winter_berry'],
    palette: { primary: '#7eb2c9', secondary: '#b8e3d6', leaf: '#5c8ea8', accent: '#fce68d' },
  },
  {
    id: 'moon_pumpkin',
    nameTh: 'ฟักทองแสงจันทร์',
    nameEn: 'Moonlight Pumpkin',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 6,
    seedPrice: 131,
    sellPrice: 375,
    description: 'เปลือกสีครีมมุกเรืองแสงนวลๆ ยามค่ำคืน เป็นสัญลักษณ์ของสวนผักลูน่า',
    riddle: 'ผักส้มกลมแห่งฤดูใบไม้ร่วงจับคู่ฝักทองแห่งฤดูร้อน สุกงามใต้แสงจันทร์เต็มดวง',
    parents: ['pumpkin', 'corn'],
    palette: { primary: '#f6e4ad', secondary: '#fff8de', leaf: '#75a68e', accent: '#e0b354' },
  },
  {
    id: 'cloud_berry',
    nameTh: 'สตรอว์เบอร์รีเมฆนุ่ม',
    nameEn: 'Cloudberry Puff',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 5,
    seedPrice: 79,
    sellPrice: 225,
    description: 'สตรอว์เบอร์รีสีขาวอมชมพู นุ่มละลายในปากเหมือนก้อนเมฆ',
    riddle: 'ผลไม้แดงหวานพบรากขาวเย็นๆ นุ่มฟูราวก้อนเมฆ',
    parents: ['strawberry', 'snow_turnip'],
    palette: { primary: '#fae7ed', secondary: '#ffffff', leaf: '#7ab997', accent: '#f29eb6' },
  },
  {
    id: 'honey_corn',
    nameTh: 'ข้าวโพดน้ำผึ้งทอง',
    nameEn: 'Golden Honey Corn',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 6,
    seedPrice: 86,
    sellPrice: 245,
    description: 'เมล็ดใสสีอำพันหวานละมุนเหมือนหยดน้ำผึ้งแท้จากธรรมชาติ',
    riddle: 'ฝักสีทองของฤดูร้อนพบรากสีส้มหวาน มีหยดหวานไหลย้อยเหมือนน้ำผึ้ง',
    parents: ['corn', 'carrot'],
    palette: { primary: '#f5b84b', secondary: '#ffe399', leaf: '#78b06c', accent: '#e08931' },
  },
  {
    id: 'velvet_yam',
    nameTh: 'มันหวานทับทิม',
    nameEn: 'Ruby Sweet Yam',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 5,
    seedPrice: 86,
    sellPrice: 245,
    description: 'สีม่วงอมแดงหรูหรา เนื้อนุ่มหวานหอมกลิ่นเบอร์รี',
    riddle: 'หัวม่วงใต้ดินของฤดูใบไม้ร่วงพบลูกแดงของฤดูร้อน กลายเป็นหัวนุ่มเหมือนกำมะหยี่สีทับทิม',
    parents: ['sweet_potato', 'tomato'],
    palette: { primary: '#c96787', secondary: '#ebb0c3', leaf: '#6d9d74', accent: '#f6d687' },
  },
  {
    id: 'aurora_turnip',
    nameTh: 'หัวผักกาดแสงเหนือ',
    nameEn: 'Aurora Turnip',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 6,
    seedPrice: 91,
    sellPrice: 260,
    description: 'เปล่งประกายสีเขียวมิ้นต์และม่วงลาเวนเดอร์คล้ายแสงออโรร่า',
    riddle: 'สองสิ่งของฤดูหนาว หัวขาวกับผลฟ้า เมื่อรวมกันมีแสงสีเขียวม่วงเต้นระบำ',
    parents: ['snow_turnip', 'winter_berry'],
    palette: { primary: '#95d9c6', secondary: '#c7b5eb', leaf: '#66a89c', accent: '#fef4b8' },
  },
  {
    id: 'rose_radish',
    nameTh: 'หัวไชเท้ากุหลาบ',
    nameEn: 'Rosebud Radish',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 6,
    seedPrice: 81,
    sellPrice: 230,
    description: 'เมื่อฝานออกจะเห็นลวดลายคล้ายกลีบดอกกุหลาบสีพีชงดงาม',
    riddle: 'หัวกลมชมพูแห่งฤดูใบไม้ผลิพบผักส้มแห่งฤดูใบไม้ร่วง กลีบซ้อนสวยเหมือนดอกกุหลาบ',
    parents: ['radish', 'pumpkin'],
    palette: { primary: '#ed8d7d', secondary: '#fbd1c6', leaf: '#6ca370', accent: '#f7d87c' },
  },
  {
    id: 'dew_melon',
    nameTh: 'ฟักทองหยาดน้ำค้าง',
    nameEn: 'Dewdrop Squash',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 6,
    seedPrice: 98,
    sellPrice: 280,
    description: 'ฟักทองสีเขียวมิ้นต์สดใส หอมกลิ่นเมลอนอ่อนๆ ชื่นใจ',
    riddle: 'ผักใบห่อแห่งฤดูใบไม้ผลิจับคู่ผักส้มลูกกลมแห่งฤดูใบไม้ร่วง ได้ผลลายทางชุ่มหยดน้ำค้าง',
    parents: ['pumpkin', 'cabbage'],
    palette: { primary: '#93cfb0', secondary: '#d4f2e0', leaf: '#5c9c78', accent: '#f6dc88' },
  },
  {
    id: 'luna_blossom',
    nameTh: 'บุปผาผักลูน่า',
    nameEn: 'Luna Blossom Root',
    isHybrid: true,
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    growDays: 6,
    seedPrice: 102,
    sellPrice: 290,
    description: 'พันธุ์ผักในตำนานแห่งสวนผักลูน่า ผลิบานเป็นสีม่วงครามและทองจันทร์เสี้ยว',
    riddle: 'หัวม่วงของฤดูใบไม้ร่วงพบเบอร์รีของคืนฤดูหนาว ดอกไม้หนึ่งเดียวที่บานเฉพาะแสงจันทร์',
    parents: ['sweet_potato', 'winter_berry'],
    palette: { primary: '#9f8fd6', secondary: '#e4dcf8', leaf: '#6da89a', accent: '#f7d56c' },
  },
];

export const originalIds=new Set(originals.map(c=>c.id));
export const CROPS=expand(originals);
export const CROP_MAP: Record<string, CropDef> = Object.fromEntries(
  CROPS.map((c) => [c.id, c])
);

export const BASE_CROPS = CROPS.filter((c) => !c.isHybrid);
export const HYBRID_CROPS = CROPS.filter((c) => c.isHybrid);

export function getPairKey(a:string,b:string){return [a,b].sort().join('|')}
const recipes=new Map(HYBRID_CROPS.map(c=>[getPairKey(...c.parents!),c]));
export function findHybridRecipe(a:string,b:string):CropDef|null{
  return recipes.get(getPairKey(a,b))??null;
}

export const TOOL_UPGRADES = {
  hoe: [
    { level: 1 as const, nameTh: 'จอบไม้เริ่มต้น', descTh: 'พรวนดินทีละ 1 แปลง', price: 0 },
    { level: 2 as const, nameTh: 'จอบทองแดง', descTh: 'พรวนดินทีละ 3 แปลงในแถวเดียว', price: 320 },
    { level: 3 as const, nameTh: 'จอบทองลูน่า', descTh: 'พรวนดินกว้าง 3×3 แปลงในครั้งเดียว', price: 1100 },
  ],
  water: [
    { level: 1 as const, nameTh: 'บัวรดน้ำไม้', descTh: 'รดน้ำทีละ 1 แปลง', price: 0 },
    { level: 2 as const, nameTh: 'บัวรดน้ำทองแดง', descTh: 'รดน้ำทีละ 3 แปลงในแถวเดียว', price: 350 },
    { level: 3 as const, nameTh: 'บัวรดน้ำสายรุ้ง', descTh: 'รดน้ำกว้าง 3×3 แปลง ทุกครั้งที่ 3 ไม่เสียพลังงาน', price: 1200 },
  ],
  basket: [
    { level: 1 as const, nameTh: 'ตะกร้าหวายสาน', descTh: 'เก็บเกี่ยวทีละ 1 แปลง', price: 0 },
    {
      level: 2 as const,
      nameTh: 'ตะกร้าผ้าลูกไม้',
      descTh: `เก็บทีละ 3 แปลง + ราคาขายผัก +${Math.round(GAME_ECONOMY.basketLv2SellBonus * 100)}%`,
      price: 400,
    },
    {
      level: 3 as const,
      nameTh: 'ตะกร้าทองสวนผักลูน่า',
      descTh: `เก็บ 3×3 แปลง + ขายแพงขึ้น ${Math.round(GAME_ECONOMY.basketLv3SellBonus * 100)}% + โอกาสเกรดดาว +${Math.round(GAME_ECONOMY.basketLv3GoldenBonus * 100)}%`,
      price: 1350,
    },
  ],
};

export const LAND_ZONES: {
  zone: 2 | 3 | 4;
  nameTh: string;
  plotsAdded: number;
  price: number;
  descTh: string;
}[] = [
  {
    zone: 2,
    nameTh: 'แปลงฝั่งตะวันออก (+6 แปลง)',
    plotsAdded: 6,
    price: 220,
    descTh: 'ขยายสวนจาก 9 แปลง เป็น 15 แปลง (5×3)',
  },
  {
    zone: 3,
    nameTh: 'แปลงทุ่งดอกไม้ทิศใต้ (+5 แปลง)',
    plotsAdded: 5,
    price: 420,
    descTh: 'ขยายสวนเป็น 20 แปลง (5×4) รับแสงแดดเต็มที่',
  },
  {
    zone: 4,
    nameTh: 'แปลงลูน่าเต็มพื้นที่ (+4 แปลง)',
    plotsAdded: 4,
    price: 540,
    descTh: 'ปลดล็อกครบ 24 แปลง (6×4) เต็มทุ่งสวนผักลูน่า',
  },
];

export const PETS: PetDef[] = [
  {
    id: 'mochi',
    nameTh: 'น้องกระต่ายโมจิ',
    speciesTh: 'กระต่ายหูตกสีครีม',
    price: 0,
    abilityTh: 'ช่วยรดน้ำแปลงผักสุ่ม 2 แปลงให้ฟรีทุกเช้า',
    petBonusTh: `ลูบหัววันละครั้ง: พลังงาน +${GAME_ECONOMY.mochiPetEnergy}`,
    color: '#f5eadb',
  },
  {
    id: 'pangpond',
    nameTh: 'น้องหมาปังปอนด์',
    speciesTh: 'ชิบะน้อยหมวกฟาง',
    price: 450,
    abilityTh: `เดินตรวจสวน หาเหรียญ +${GAME_ECONOMY.pangpondMorningCoins} ทุกเช้า และช่วยขายผักแพงขึ้น +${Math.round(GAME_ECONOMY.pangpondSellBonus * 100)}%`,
    petBonusTh: `ลูบหัววันละครั้ง: รับเหรียญนำโชค +${GAME_ECONOMY.pangpondPetCoins}`,
    color: '#eab87c',
  },
  {
    id: 'marmalade',
    nameTh: 'น้องแมวมาร์มาเลด',
    speciesTh: 'แมวส้มลายสลิด',
    price: 850,
    abilityTh: `เพิ่มโอกาสได้ผักเกรดดาว +${Math.round(GAME_ECONOMY.marmaladeGoldenBonus * 100)}% และรับเมล็ดลูกผสมเพิ่ม +1 ซอง`,
    petBonusTh: 'ลูบหัววันละครั้ง: รับปุ๋ยวิเศษ +1',
    color: '#f2a568',
  },
];

import {extras} from './furnishings';
export const CLASSIC_DECORS: DecorDef[] = [
  {
    id: 'white_fence',
    nameTh: 'รั้วไม้สีครีมพาสเทล',
    price: 150,
    buffTh: `โบนัสเหรียญเมื่อส่งออเดอร์ลูกค้า +${Math.round(GAME_ECONOMY.whiteFenceOrderBonus * 100)}%`,
    slotIndex: 0,
  },
  {
    id: 'flower_bed',
    nameTh: 'แปลงดอกทานตะวันและลาเวนเดอร์',
    price: 220,
    buffTh: `เพิ่มพลังงานสูงสุด +${GAME_ECONOMY.flowerBedMaxEnergy}`,
    slotIndex: 1,
  },
  {
    id: 'scarecrow',
    nameTh: 'หุ่นไล่กาหมวกฟาง',
    price: 300,
    buffTh: `เพิ่มโอกาสเก็บได้ผักเกรดดาว +${Math.round(GAME_ECONOMY.scarecrowGoldenBonus * 100)}%`,
    slotIndex: 2,
  },
  {
    id: 'garden_lantern',
    nameTh: 'โคมไฟหิ่งห้อยลูน่า',
    price: 350,
    buffTh: `ส่องแสงอุ่นตอนค่ำ และลูบสัตว์เลี้ยงได้พลังงานเพิ่ม +${GAME_ECONOMY.lanternPetEnergyBonus}`,
    slotIndex: 3,
  },
  {
    id: 'rose_arch',
    nameTh: 'ซุ้มดอกกุหลาบชมพู',
    price: 700,
    buffTh: `ราคาขายผักทุกชนิดเพิ่ม +${Math.round(GAME_ECONOMY.roseArchSellBonus * 100)}%`,
    slotIndex: 4,
  },
  {
    id: 'mini_pond',
    nameTh: 'บ่อน้ำเป็ดน้อย',
    price: 800,
    buffTh: `โอกาส ${Math.round(GAME_ECONOMY.miniPondMoistChance * 100)}% ที่แปลงรดน้ำจะยังคงชุ่มชื้นต่อในวันรุ่งขึ้น`,
    slotIndex: 5,
  },
];

export const DECORATIONS=[...CLASSIC_DECORS,...extras];
export const ALMANAC_MILESTONES: AlmanacMilestone[] = [
  {
    id: 'm_4',
    targetCount: 4,
    titleTh: 'นักปลูกมือใหม่แห่งลูน่า',
    rewardLabelTh: '+180 เหรียญ · ปุ๋ยวิเศษ ×3',
    rewardCoins: 180,
    rewardFertilizer: 3,
  },
  {
    id: 'm_8',
    targetCount: 8,
    titleTh: 'คนสวนผู้รู้ใจฤดูกาล',
    rewardLabelTh: '+375 เหรียญ · พลังงานสูงสุด +15',
    rewardCoins: 375,
    rewardMaxEnergy: 15,
  },
  {
    id: 'm_12',
    targetCount: 12,
    titleTh: 'นักพฤกษศาสตร์ผสมพันธุ์',
    rewardLabelTh: '+630 เหรียญ · เมล็ดแครอทสายรุ้ง ×3',
    rewardCoins: 630,
    rewardSeedId: 'rainbow_carrot',
    rewardSeedCount: 3,
  },
  {
    id: 'm_16',
    targetCount: 16,
    titleTh: 'ผู้พิทักษ์พันธุ์ผักหายาก',
    rewardLabelTh: `+1,050 เหรียญ · ราคาขายผักถาวร +${Math.round(GAME_ECONOMY.almanacSellBonus * 100)}%`,
    rewardCoins: 1050,
    rewardSellBonus: GAME_ECONOMY.almanacSellBonus,
  },
  {
    id: 'm_22',
    targetCount: 22,
    titleTh: 'ตำนานสวนผักลูน่า · ชุดดั้งเดิม',
    rewardLabelTh: '+2,250 เหรียญ · เมล็ดบุปผาผักลูน่า ×4',
    rewardCoins: 2250,
    rewardSeedId: 'luna_blossom',
    rewardSeedCount: 4,
  },
  ...[30,36,40].map((targetCount,i)=>({
    id:'m_'+targetCount,targetCount,rewardCoins:0,titleTh:['นักสำรวจทุ่งหอม','ผู้รักษาป่าเมฆ','ปราชญ์พฤกษาจันทรา'][i],
    rewardLabelTh:'ตราประดับสมุด '+['🌿','🌸','🌙'][i]
  })),
];

export const CUSTOMERS = [
  {
    customerName: 'คุณยายมิ้นต์',
    customerRole: 'ร้านเบเกอรี่โฮมเมด',
    avatarKey: 'grandma' as const,
    greetings: [
      'วันนี้ยายอยากอบพายผักสดๆ ให้เด็กๆ จ้ะ',
      'ผักจากสวนผักลูน่าหวานกรอบถูกใจยายที่สุดเลย',
    ],
  },
  {
    customerName: 'เชฟหมีบราวน์',
    customerRole: 'ครัวซุปอุ่นกลางหมู่บ้าน',
    avatarKey: 'bear' as const,
    greetings: [
      'หม้อซุปกำลังเดือด ต้องการผักสดๆ ด่วนเลยครับ!',
      'ลูกค้าติดใจซุปสูตรพิเศษที่ใช้ผักจากสวนคุณมากเลย',
    ],
  },
  {
    customerName: 'น้องเป็ดลิลลี่',
    customerRole: 'คาเฟ่สลัดดอกไม้',
    avatarKey: 'duck' as const,
    greetings: [
      'อยากได้ผักสีน่ารักๆ ไปจัดจานสลัดวันนี้จังเลยก้าบ!',
      'เมนูสลัดประจำฤดูกาลขาดผักจากสวนผักลูน่าไม่ได้เลย',
    ],
  },
  {
    customerName: 'คุณลุงโอลีฟ',
    customerRole: 'ร้านน้ำชาและสมุนไพร',
    avatarKey: 'uncle' as const,
    greetings: [
      'กลิ่นหอมอ่อนๆ จากผักสดช่วยให้ชารสละมุนขึ้นเยอะเลย',
      'ฝากจัดชุดผักสดสำหรับแขกพิเศษเย็นนี้หน่อยนะหลาน',
    ],
  },
  {
    customerName: 'หนูน้อยพิพ',
    customerRole: 'นักชิมผักสายรุ้ง',
    avatarKey: 'pip' as const,
    greetings: [
      'หนูได้ยินว่าสวนนี้มีผักหายากสีสวยๆ ด้วย อยากชิมจัง!',
      'ส่งผักอร่อยๆ มาให้หนูวาดลงสมุดบันทึกหน่อยนะค้าบ!',
    ],
  },
];

export const areas={garden:{width:6,height:4},creek:{width:3,height:3}};
export function createInitialPlots(areaId:keyof typeof areas='garden'): PlotTile[] {
  const {width,height}=areas[areaId];
  const plots: PlotTile[] = [];
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const index = row * width + col;
      let zone: 1 | 2 | 3 | 4 = 1;
      if (col <= 2 && row <= 2) {
        zone = 1; // 3x3 = 9 initial plots
      } else if (col >= 3 && col <= 4 && row <= 2) {
        zone = 2; // +6 plots -> 5x3 = 15 plots
      } else if (col <= 4 && row === 3) {
        zone = 3; // +5 plots -> 5x4 = 20 plots
      } else {
        zone = 4; // col 5, rows 0..3 -> +4 plots -> 6x4 = 24 plots
      }
      plots.push({
        index,areaId,tileId:index,
        col,
        row,
        zone,
        tilled: areaId==="garden" && zone === 1 && row === 1 && col <= 2, // 3 welcoming pre-tilled beds!
        watered: false,
        fertilized: false,
        cropId: null,
        growthDays: 0,
        seasonPenalty: 0,
        quality: 'normal',
      });
    }
  }
  return plots;
}

export function isCropInSeason(crop: CropDef, season: Season): boolean {
  return crop.isHybrid || crop.seasons.includes(season);
}

export function getUnitSeedPrice(crop: CropDef, season: Season): number {
  if(crop.isHybrid)return crop.seedPrice+Math.round(Math.max(0,crop.sellPrice-220)*GAME_ECONOMY.hybridPremium);
  return isCropInSeason(crop, season)
    ? crop.seedPrice
    : Math.ceil(crop.seedPrice * GAME_ECONOMY.offSeasonSeedMultiplier);
}
