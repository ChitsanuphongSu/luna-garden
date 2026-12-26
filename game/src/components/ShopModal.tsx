import { sellBreakdown } from '../game/pricing';
import {Nursery} from './GardenClub';
import {DecorShop} from './GardenGifts';
import {skills,type Claim} from '../game/rewards';
import {Market} from './Market';
import type {Trade} from '../game/market';
import {count,reserved} from '../game/lessons';
import {ResidentPortrait} from './ResidentPortrait';
import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Flower2,
  Hammer,
  Heart,
  Map,
  Package,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';
import {ModelView} from './ModelView';

import {
  BASE_CROPS,
  CROP_MAP,
  CROPS,
  GAME_ECONOMY,
  HYBRID_CROPS,
  LAND_ZONES,
  PETS,
  SEASON_INFO,
  TOOL_UPGRADES,
} from '../game/data';
import {
  SellAllOptions,
  computeSellAllPlan,
  getSeedPrice,
  getSellPrice,
  getUnitSeedPrice,
  isCropInSeason,
} from '../game/engine';
import { GameState, ToolLevels } from '../game/types';
import { ModalShell } from './ModalShell';
import { CropIllustration, PetSprite } from './StorybookArt';

type ShopSubTab = 'MARKET' | 'SEEDS' | 'SELL' | 'TOOLS' | 'LAND' | 'DECOR' | 'PETS';

interface ShopModalProps {
  night:boolean;
  state: GameState;
  stall:()=>void;
  trade:Trade;
  initialTab?: ShopSubTab;
  onClose: () => void;
  onBuySeed: (cropId: string, qty: number) => void;
  onBuyFertilizer: (qty: number) => void;
  onSellCrop: (cropId: string, quality: 'normal' | 'golden', qty: number) => void;
  onSellAllCrops: (options: SellAllOptions) => void;
  onUpgradeTool: (tool: keyof ToolLevels) => void;
  onUnlockZone: (zone: 2 | 3 | 4) => void;
  claim:Claim;
  edit:()=>void;
  onAdoptPet: (petId: 'mochi' | 'pangpond' | 'marmalade') => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  state,
  night,stall,trade,initialTab = 'SEEDS',
  onClose,
  onBuySeed,
  onBuyFertilizer,
  onSellCrop,
  onSellAllCrops,
  onUpgradeTool,
  onUnlockZone,
  claim,edit,
  onAdoptPet,
}) => {
  const [tab, setTab] = useState<ShopSubTab>(initialTab);
  const [priceItem, showPrice] = useState<{ cropId: string; quality: 'normal' | 'golden' }>();
  const [sellAllModalOpen, setSellAllModalOpen] = useState(false);
  const openingReceipt=React.useRef(state.lesson.receipt);
  const newSale=state.lesson.receipt!==openingReceipt.current;
  const training=state.lesson.status==='active' && !state.lesson.proof.breed;
  const [trainingPair,setTrainingPair]=useState(training);
  const [keepOneForBreeding, setKeepOneForBreeding] = useState(!training);
  const [keepForOrders, setKeepForOrders] = useState(!training);

  // Eligible seeds to buy: All base crops (sorted with in-season first!) + discovered hybrid crops
  const [mode,filter]=useState('ทั้งหมด');
  const [query,search]=useState('');
  const balance=(cost:number)=> <small className="block text-xs leading-relaxed">{state.coins>=cost?'เหลือ '+(state.coins-cost):'ขาด '+(cost-state.coins)}</small>;
  function eligible(c:typeof BASE_CROPS[number]){
    if(!c.nameTh.includes(query.trim()))return false;
    if(mode==='ฤดูนี้')return isCropInSeason(c,state.season);
    if(mode==='หายาก')return c.rarity==='rare'||c.rarity==='legendary';
    if(mode==='พร้อมปลูก')return state.seeds[c.id]>0;
    return true;
  }
  const sortedBaseSeeds = BASE_CROPS.filter(eligible).sort((a, b) => {
    const aIn = isCropInSeason(a, state.season) ? 0 : 1;
    const bIn = isCropInSeason(b, state.season) ? 0 : 1;
    return aIn - bIn || a.seedPrice - b.seedPrice;
  });
  const unlockedHybridSeeds = HYBRID_CROPS.filter(
    (c) => eligible(c)&&state.almanac[c.id]?.discovered
  );

  // Harvested barn list
  const barnItems = CROPS.flatMap((crop) => {
    const stock = state.harvested[crop.id];
    if (!stock) return [];
    const entries: { cropId: string; quality: 'normal' | 'golden'; count: number }[] = [];
    if (stock.normal > 0) entries.push({ cropId: crop.id, quality: 'normal', count: stock.normal });
    if (stock.golden > 0) entries.push({ cropId: crop.id, quality: 'golden', count: stock.golden });
    return entries;
  });

  const totalBarnValue = barnItems.reduce((sum, item) => {
    const def = CROP_MAP[item.cropId];
    if (!def) return sum;
    return sum + getSellPrice(def, item.quality, state) * item.count;
  }, 0);

  const sellAllPreview = useMemo(
    () => computeSellAllPlan(state, { keepOneForBreeding, keepForOrders,trainingPair:trainingPair&&!keepOneForBreeding }),
    [state, keepOneForBreeding, keepForOrders,trainingPair]
  );

  const tabs: { id: ShopSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'SEEDS', label: 'เมล็ดและปุ๋ย', icon: <Sprout className="h-3.5 w-3.5" /> },
    { id:'MARKET',label:'ตลาดชุมชน',icon:<Flower2 size={16}/> },
    { id: 'SELL', label: `ยุ้งฉางขายผัก (${barnItems.reduce((s, i) => s + i.count, 0)})`, icon: <Package className="h-3.5 w-3.5" /> },
    { id: 'TOOLS', label: 'อัปเกรดอุปกรณ์', icon: <Hammer className="h-3.5 w-3.5" /> },
    { id: 'LAND', label: 'ขยายแปลงผัก', icon: <Map className="h-3.5 w-3.5" /> },
    { id: 'DECOR', label: 'ของตกแต่งสวน', icon: <Flower2 className="h-3.5 w-3.5" /> },
    { id: 'PETS', label: 'น้องสัตว์เลี้ยง', icon: <Heart className="h-3.5 w-3.5" /> },
  ];

  const handleConfirmSellAll = () => {
    if (sellAllPreview.soldCount <= 0) return;
    onSellAllCrops({ keepOneForBreeding, keepForOrders,trainingPair:trainingPair&&!keepOneForBreeding });
    setSellAllModalOpen(false);
  };

  return (
    <>
      <ModalShell
        onClose={onClose}
        ariaLabelledBy="shop-modal-title"
        maxWidthClass="max-w-4xl"
        backdropClassName="p-0 sm:p-5 bg-[#3a2d24]/45"
        panelClassName="h-dvh max-h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-3xl"
      >
        {/* C-9: Stall Awning Trim + Enlarged Shopkeeper Portrait Banner */}
        <div
          className="h-3 w-full shrink-0 border-b border-[#d7c1a3]"
          style={{
            background:
              'repeating-linear-gradient(90deg, #e5936a 0 28px, #fdf8ee 28px 56px)',
          }}
          aria-hidden="true"
        />

        <div className="flex items-center justify-between gap-2 border-b border-[#e5d5be] bg-[#f8f0e0] px-3 py-2 sm:px-5 sm:py-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="hidden sm:block"><ResidentPortrait id="shopkeeper"/></div>
            <div className="min-w-0">
              <h2
                id="shop-modal-title"
                className="font-story text-xl sm:text-2xl font-bold text-[#46362c]"
              >
                {tab==='MARKET'?'ตลาดลูน่า':'ร้านลูน่า'}
              </h2>
              <div hidden={tab==='MARKET'} className="hidden sm:block mt-1 rounded-xl border border-[#e3d2ba] bg-[#fdfbf4] px-3 py-1.5 text-xs text-[#5e4a3d]">
                &ldquo;ยินดีต้อนรับจ้า! ตอนนี้คือ{' '}
                <strong className="text-[#46362c]">{SEASON_INFO[state.season].nameTh}</strong>{' '}
                — ผักประจำฤดูขายได้แพงขึ้น +{Math.round(GAME_ECONOMY.inSeasonSellBonus * 100)}% (เมล็ดนอกฤดูราคา ×{GAME_ECONOMY.offSeasonSeedMultiplier} และโตช้าลง +1 วัน)&rdquo;
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 rounded-xl bg-[#fdfbf4] border border-[#dcc8ad] px-3 py-2 text-sm font-bold text-[#46362c] tabular-nums">
              <Coins className="h-4 w-4 text-[#d9a03b]" />
              <span>{state.coins.toLocaleString()}</span>
            </div>
            <button
              type="button"
              data-modal-close
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] text-[#5e4a3d] hover:bg-[#efe3ce] cursor-pointer shrink-0"
              aria-label="ปิดร้านค้า"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Clean Interactive Segmented Tabs */}
        <div className="flex items-center scroll-hint gap-1.5 overflow-x-auto border-b border-[#e9dcc9] bg-[#faf4e8] px-5 py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'bg-[#549266] text-white shadow-xs'
                  : 'text-[#5c4a3d] hover:bg-[#efe4d0]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div key={tab} className="flex-1 overflow-y-auto p-5">
          {tab==='MARKET' && <>
            <button className="w-full rounded-2xl bg-[#557c48] text-white font-bold py-3 mb-2 cursor-pointer" onClick={stall}>
              แผงขายทิศใต้ · {state.business.plots.length?'จัดสินค้าจากครัว':'ขยายสวนริมห้วย'}
            </button>
            <Market night={night} state={state} trade={trade}/>
          </>}
          {/* TAB 1: SEEDS & FERTILIZER */}
          {tab === 'SEEDS' && (
            <div className="space-y-5">
              <input type="search" aria-label="ค้นหาเมล็ด" placeholder="ค้นหาเมล็ดตามชื่อผัก" value={query}
                onChange={e=>search(e.target.value)} className="w-full rounded-2xl bg-white border border-[#d7c1a3] px-4 py-3 text-base leading-relaxed"/>
              {!query.trim()&&<>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3d2ba] bg-[#fbf5e6] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f7e7ba] text-[#b57718] shrink-0">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="font-story text-base font-bold text-[#46362c]">
                      ปุ๋ยวิเศษออร์แกนิก (มีอยู่ {state.fertilizerCount} ถุง)
                    </div>
                    <div className="text-xs text-[#665345]">
                      โรยบนแปลงผักเพื่อเร่งการเติบโต ×2 และเพิ่มโอกาสออกผักเกรดดาว +{Math.round(GAME_ECONOMY.fertilizerGoldenBonus * 100)}% (หรือใช้เพิ่มเมล็ด +1 ตอนผสมพันธุ์!)
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={state.coins < GAME_ECONOMY.fertilizerPrice1}
                    onClick={() => onBuyFertilizer(1)}
                    className="min-h-[44px] rounded-xl bg-[#549266] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#437c54] disabled:opacity-45 whitespace-nowrap tabular-nums cursor-pointer"
                  >
                    ซื้อ ×1 ({GAME_ECONOMY.fertilizerPrice1}){balance(GAME_ECONOMY.fertilizerPrice1)}
                  </button>
                  <button
                    type="button"
                    disabled={state.coins < GAME_ECONOMY.fertilizerPrice5}
                    onClick={() => onBuyFertilizer(5)}
                    className="min-h-[44px] rounded-xl bg-[#df7b4b] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#cc693a] disabled:opacity-45 whitespace-nowrap tabular-nums cursor-pointer"
                  >
                    ซื้อ ×5 ({GAME_ECONOMY.fertilizerPrice5}){balance(GAME_ECONOMY.fertilizerPrice5)}
                  </button>
                </div>
              </div>

              </>}
              <div className="flex flex-wrap gap-1">
                {['ทั้งหมด','ฤดูนี้','หายาก','พร้อมปลูก'].map(m=><button key={m} aria-pressed={mode===m}
                  className="min-h-11 rounded-xl px-3 text-sm bg-amber-100 text-amber-950 aria-pressed:bg-green-800 aria-pressed:text-white" onClick={()=>filter(m)}>{m}</button>)}
              </div>
              {!sortedBaseSeeds.length&&!unlockedHybridSeeds.length&&<p>ยังไม่มีเมล็ดตรงกับตัวกรองนี้ ลองค้นพบพันธุ์ใหม่ที่เรือนผสมพันธุ์</p>}
              {/* Base Seeds Grid */}
              <div>
                <h3 className="font-story mb-3 text-base font-bold text-[#46362c]">
                  {sortedBaseSeeds.length>0?'เมล็ดพันธุ์ผัก · ประจำฤดูขึ้นก่อน':''}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {sortedBaseSeeds.map((crop) => {
                    const inSeason = isCropInSeason(crop, state.season);
                    const owned = state.seeds[crop.id] ?? 0;
                    const unitPrice = getUnitSeedPrice(crop, state.season);
                    const price5 = getSeedPrice(crop, state.season, 5);
                    const growDaysNow = inSeason ? crop.growDays : crop.growDays + 1;

                    return (
                      <div
                        key={crop.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                          inSeason
                            ? 'border-[#d5e3d2] bg-[#fdfbf4]'
                            : 'border-[#e8d9c8] bg-[#faf5ec]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#f5ede0] shrink-0">
                            <CropIllustration cropId={crop.id} size={44} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-story text-sm font-bold text-[#46362c]">
                                {crop.nameTh}
                              </span>
                              {inSeason ? (
                                <span className="text-xs font-semibold text-[#3f7a4f]">
                                  · ประจำฤดูนี้
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-[#a85527]">
                                  · นอกฤดู (+1 วัน)
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-xs text-[#665345] tabular-nums">
                              โต {growDaysNow} วัน · ขายวันนี้ {getSellPrice(crop,'normal',state)} เหรียญ · มี {owned} ซอง
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={state.coins < unitPrice}
                            onClick={() => onBuySeed(crop.id, 1)}
                            className="min-h-[44px] rounded-xl bg-[#549266] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#437c54] disabled:opacity-40 whitespace-nowrap tabular-nums cursor-pointer"
                          >
                            ×1 ({unitPrice}){balance(unitPrice)}
                          </button>
                          <button
                            type="button"
                            disabled={state.coins < price5}
                            onClick={() => onBuySeed(crop.id, 5)}
                            className="min-h-[44px] rounded-xl border border-[#d7c1a3] bg-[#f8f0df] px-2.5 py-1.5 text-xs font-semibold text-[#46362c] hover:bg-[#eee0c6] disabled:opacity-40 whitespace-nowrap tabular-nums cursor-pointer"
                          >
                            ×5 ({price5}){balance(price5)}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Unlocked Hybrid Seeds */}
              {unlockedHybridSeeds.length > 0 && (
                <div>
                  <h3 className="font-story mb-3 text-base font-bold text-[#6e4c94]">
                    เมล็ดพันธุ์ลูกผสมหายาก (ปลดล็อกจากการผสมพันธุ์แล้ว)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {unlockedHybridSeeds.map((crop) => {
                      const owned = state.seeds[crop.id] ?? 0;
                      const unitPrice = getUnitSeedPrice(crop, state.season);
                      return (
                        <div
                          key={crop.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d8c8e8] bg-[#faf7fd] p-3.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#efe7f8] shrink-0">
                              <CropIllustration cropId={crop.id} size={44} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-story text-sm font-bold text-[#4d3569]">
                                {crop.nameTh}
                              </div>
                              <div className="text-xs text-[#665345] tabular-nums">
                                ปลูกได้ทุกฤดู · โต {crop.growDays} วัน · ขายวันนี้ {getSellPrice(crop,'normal',state)} · มี {owned}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={state.coins < unitPrice}
                            onClick={() => onBuySeed(crop.id, 1)}
                            className="min-h-[44px] rounded-xl bg-[#8c64b0] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#775199] disabled:opacity-40 whitespace-nowrap tabular-nums shrink-0 cursor-pointer"
                          >
                            ซื้อ ×1 ({unitPrice}){balance(unitPrice)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SELL HARVESTED BARN */}
          {(newSale||state.lesson.status==='active') && <div className="coach-inline" role="status">โมจิ · {newSale&&state.lesson.receipt?
            <>ขายสำเร็จ {state.lesson.receipt.before} → {state.lesson.receipt.after} เหรียญ</>:
            state.lesson.step==='buy'?'ซื้อเมล็ดที่ขาดแล้วกลับไปปลูกในสวน':'เลือกยุ้งฉางขายผัก แล้วกดขาย 1 ใต้ผักที่มี'+(training?' เก็บแครอทและสตรอว์เบอร์รีไว้ผสมนะ':'')}</div>}
          {tab === 'SELL' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3d2ba] bg-[#fbf5e6] p-4">
                <div>
                  <h3 className="font-story text-base font-bold text-[#46362c]">
                    แผงขายผักสดจากยุ้งฉาง
                  </h3>
                  <p className="text-xs text-[#665345]">
                    ขายรวมจะกันไว้ {sellAllPreview.keptCount} ชิ้น · ปรับได้ก่อนยืนยัน
                  </p>
                </div>
                <button
                  type="button"
                  disabled={barnItems.length === 0}
                  onClick={() => setSellAllModalOpen(true)}
                  className="min-h-[44px] rounded-xl bg-[#df7b4b] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#cc693a] disabled:opacity-40 whitespace-nowrap tabular-nums shrink-0 cursor-pointer"
                >
                  ขายทั้งหมด (สูงสุด +{totalBarnValue.toLocaleString()} เหรียญ)
                </button>
              </div>

              <Nursery state={state} claim={claim}/>
              {barnItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d7c1a3] py-12 text-center text-sm text-[#6b5749]">
                  ยังไม่มีผักในยุ้งฉาง ลองไปเก็บเกี่ยวผักที่โตเต็มที่ในสวนกันก่อนนะ!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {barnItems.map((item) => {
                    const crop = CROP_MAP[item.cropId];
                    if (!crop) return null;
                    const { price: unitPrice, capped } = sellBreakdown(crop, item.quality, state);
                    return (
                      <div
                        key={`${item.cropId}_${item.quality}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4] p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5ede0] shrink-0">
                            <CropIllustration cropId={crop.id} size={42} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-story text-sm font-bold text-[#46362c]">
                              {crop.nameTh}
                              {item.quality === 'golden' && (
                                <span className="ml-1.5 text-xs text-[#ad7312]">
                                  ★ เกรดดาว
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#665345] tabular-nums">
                              มี {item.count} ชิ้น · ชิ้นละ {unitPrice} เหรียญ
                              {capped && <strong className="block text-amber-900">ถึงเพดานแล้ว</strong>}
                              <button className="block min-h-11 text-sm underline text-emerald-900" onClick={() => showPrice(item)}>ดูที่มาราคา</button>
                              ขายรวมกันไว้ {sellAllPreview.nextHarvested[item.cropId]?.[item.quality]??0} ชิ้น
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={count(state,item.cropId)<=reserved(state,item.cropId)} onClick={() => onSellCrop(item.cropId, item.quality, 1)}
                            className="min-h-[44px] rounded-xl bg-[#549266] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#437c54] whitespace-nowrap tabular-nums cursor-pointer"
                          >
                            ขาย 1 (+{unitPrice})
                          </button>
                          {item.count > 1 && !reserved(state,item.cropId) && (
                            <button
                              type="button"
                              onClick={() =>
                                onSellCrop(item.cropId, item.quality, item.count)
                              }
                              className="min-h-[44px] rounded-xl border border-[#d7c1a3] bg-[#f8f0df] px-2.5 py-1.5 text-xs font-semibold text-[#46362c] hover:bg-[#eee0c6] whitespace-nowrap tabular-nums cursor-pointer"
                            >
                              ขายหมด ({unitPrice * item.count})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TOOL UPGRADES */}
          {tab === 'TOOLS' && (
            <div className="space-y-3">
              {(['hoe', 'water', 'basket'] as (keyof ToolLevels)[]).map((toolKey) => {
                const currentLv = state.tools[toolKey];
                const tiers = TOOL_UPGRADES[toolKey];
                const currentTier = tiers[currentLv - 1];
                const nextTier = tiers[currentLv];

                return (
                  <div
                    key={toolKey}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4] p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-story text-base font-bold text-[#46362c]">
                          {currentTier.nameTh}
                        </span>
                        <span className="text-xs font-semibold text-[#3f7a4f]">
                          · ระดับ {currentLv}/3
                        </span>
                      </div>
                      <p className="text-xs text-[#665345]">
                        ความสามารถปัจจุบัน: {currentTier.descTh}
                      </p>
                      {nextTier && (
                        <p className="text-xs font-medium text-[#a85527]">
                          ขั้นถัดไป ({nextTier.nameTh}): {nextTier.descTh}
                        </p>
                      )}
                    </div>

                    {nextTier ? (
                      <button
                        type="button"
                        disabled={state.coins < nextTier.price}
                        onClick={() => onUpgradeTool(toolKey)}
                        className="min-h-[44px] rounded-xl bg-[#df7b4b] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#cc693a] disabled:opacity-40 whitespace-nowrap tabular-nums shrink-0 cursor-pointer"
                      >
                        อัปเกรด ({nextTier.price} เหรียญ){balance(nextTier.price)}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3f7a4f] whitespace-nowrap">
                        <Check className="h-4 w-4" />
                        อัปเกรดสูงสุดแล้ว
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: LAND EXPANSION */}
          {tab === 'LAND' && (
            <div className="space-y-3">
              {LAND_ZONES.map((z) => {
                const unlocked = state.unlockedZones >= z.zone;
                const isNext = state.unlockedZones + 1 === z.zone;
                return (
                  <div
                    key={z.zone}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4] p-4"
                  >
                    <div>
                      <div className="font-story text-base font-bold text-[#46362c]">
                        {z.nameTh}
                      </div>
                      <p className="mt-0.5 text-xs text-[#665345]">{z.descTh}</p>
                    </div>
                    {unlocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3f7a4f] whitespace-nowrap">
                        <Check className="h-4 w-4" />
                        ปลดล็อกแล้ว
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isNext || state.coins < z.price}
                        onClick={() => onUnlockZone(z.zone)}
                        className="min-h-[44px] rounded-xl bg-[#549266] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#437c54] disabled:opacity-40 whitespace-nowrap tabular-nums shrink-0 cursor-pointer"
                      >
                        {isNext
                          ? `ซื้อขยายแปลง (${z.price} เหรียญ)`
                          : 'ต้องปลดล็อกโซนก่อนหน้า'}{isNext&&balance(z.price)}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab==='DECOR'&&<DecorShop state={state} claim={claim} edit={edit}/>}
          {/* TAB 6: ADORABLE FARM PETS */}
          {tab === 'PETS' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-2xl border border-[#e3d2ba] bg-[#fbf5e6] p-4">
                <ModelView kind="pet" id="mochi" label="น้องกระต่ายโมจิในสวนผักลูน่า" className="h-18 w-18 rounded-2xl border border-[#d7c1a3] object-cover shrink-0"/>
                <div>
                  <h3 className="font-story text-base font-bold text-[#46362c]">
                    เพื่อนรักสี่ขาแห่งสวนผักลูน่า
                  </h3>
                  <p className="text-xs text-[#665345] leading-relaxed">
                    น้องสัตว์เลี้ยงจะออกมาเดินเล่นในสวนทุกวัน ช่วยดูแลแปลงผักในตอนเช้า และอย่าลืมคลิกลูบหัวน้องวันละครั้งเพื่อรับโบนัสน่ารักๆ ด้วยนะ!
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {PETS.map((pet) => {
                  const pState = state.pets[pet.id];
                  return (
                    <div
                      key={pet.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4] p-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f5ede0] shrink-0">
                          <PetSprite petId={pet.id} size={52} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-story text-base font-bold text-[#46362c]">
                              {pet.nameTh}
                            </span>
                            <span className="text-xs text-[#6b5749]">
                              · {pet.speciesTh}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#5d4a3d]">
                            {pet.abilityTh}
                          </p>
                          <p className="mt-0.5 text-xs text-[#3f7a4f]">
                            {pet.petBonusTh} · ♥ +1
                            <br/>{skills[pet.id]} 1 แปลง · เมื่อรับหัวใจที่ 10 ช่วยได้ 2 แปลง
                            {pet.id==='pangpond'&&<><br/>ถ้าพรวนครบแล้ว จะหาเมล็ดพื้นฐานที่ขาด 1–2 ซอง</>}
                          </p>
                        </div>
                      </div>

                      {pState.owned ? (
                        <div className="text-right shrink-0">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3f7a4f]">
                            <Check className="h-4 w-4" />
                            อยู่ในสวนแล้ว
                          </span>
                          <div className="text-xs text-[#6b5749] tabular-nums">
                            ความสนิท Lv.{pState.affection}
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={state.coins < pet.price}
                          onClick={() => onAdoptPet(pet.id)}
                          className="min-h-[44px] rounded-xl bg-[#df7b4b] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#cc693a] disabled:opacity-40 whitespace-nowrap tabular-nums shrink-0 cursor-pointer"
                        >
                          รับเลี้ยง ({pet.price} เหรียญ){balance(pet.price)}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </ModalShell>

      {priceItem && <PriceDetails state={state} item={priceItem} close={() => showPrice(undefined)} />}

      {/* C-6: Sell-All Confirmation Nested Dialog with Smart Preservation Checkboxes */}
      {sellAllModalOpen && (
        <ModalShell
          onClose={() => setSellAllModalOpen(false)}
          ariaLabelledBy="sell-all-confirm-title"
          zIndexClass="z-[60]"
          maxWidthClass="max-w-md"
          panelClassName="rounded-3xl p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <h3
              id="sell-all-confirm-title"
              className="font-story text-xl font-bold text-[#46362c]"
            >
              ยืนยันการขายผักจากยุ้งฉาง
            </h3>
            <button
              type="button"
              data-modal-close
              onClick={() => setSellAllModalOpen(false)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] text-[#5e4a3d] hover:bg-[#efe3ce] cursor-pointer"
              aria-label="ปิดหน้าต่างยืนยันขายทั้งหมด"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5 rounded-2xl border border-[#e3d2ba] bg-[#faf4e8] p-4">
            <label className="flex items-center gap-2"><input type="checkbox" checked={trainingPair} onChange={e=>setTrainingPair(e.target.checked)}/>เก็บแครอทและสตรอว์เบอร์รีอย่างละ 1 สำหรับฝึกผสม</label>
            <label className="flex min-h-[44px] items-center gap-2.5 text-xs sm:text-sm text-[#46362c] cursor-pointer">
              <input
                type="checkbox"
                checked={keepOneForBreeding}
                onChange={(e) => setKeepOneForBreeding(e.target.checked)}
                className="h-4 w-4 accent-[#549266] rounded cursor-pointer"
              />
              <span>เก็บผักพื้นฐานไว้อย่างละ 1 ชิ้นสำหรับผสมพันธุ์</span>
            </label>

            <label className="flex min-h-[44px] items-center gap-2.5 text-xs sm:text-sm text-[#46362c] cursor-pointer">
              <input
                type="checkbox"
                checked={keepForOrders}
                onChange={(e) => setKeepForOrders(e.target.checked)}
                className="h-4 w-4 accent-[#549266] rounded cursor-pointer"
              />
              <span>ไม่ขายผักที่ออเดอร์ลูกค้าปัจจุบันต้องการ</span>
            </label>
          </div>

          <div className="mt-3.5 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4] px-4 py-3 text-xs sm:text-sm text-[#5d4a3d] space-y-1 tabular-nums">
            <div className="flex items-center justify-between">
              <span>จำนวนผักที่จะขาย:</span>
              <strong className="text-[#46362c]">{sellAllPreview.soldCount} ชิ้น</strong>
            </div>
            <div className="flex items-center justify-between">
              <span>จำนวนผักที่เก็บไว้ในยุ้งฉาง:</span>
              <strong className="text-[#3f7a4f]">{sellAllPreview.keptCount} ชิ้น</strong>
            </div>
            <div className="flex items-center justify-between border-t border-[#ece0ce] pt-1.5">
              <span>รายรับรวมที่จะได้:</span>
              <strong className="text-[#b87b1a]">
                +{sellAllPreview.totalEarned.toLocaleString()} เหรียญ
              </strong>
            </div>
          </div>

          <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            <button
              type="button"
              data-modal-initial-focus
              onClick={() => setSellAllModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] px-4 py-2.5 text-sm font-semibold text-[#46362c] hover:bg-[#f2e8d6] cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={sellAllPreview.soldCount <= 0}
              onClick={handleConfirmSellAll}
              className="min-h-[44px] rounded-xl bg-[#df7b4b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#cc693a] disabled:opacity-40 tabular-nums cursor-pointer"
            >
              {sellAllPreview.soldCount > 0
                ? `ยืนยันขาย (+${sellAllPreview.totalEarned.toLocaleString()} เหรียญ)`
                : 'ไม่มีผักส่วนเกินที่จะขาย'}
            </button>
          </div>
        </ModalShell>
      )}
    </>
  );
};

function PriceDetails({ state, item, close }: {
  state: GameState;
  item: { cropId: string; quality: 'normal' | 'golden' };
  close: () => void;
}) {
  const crop = CROP_MAP[item.cropId];
  const quote = sellBreakdown(crop, item.quality, state);
  return <ModalShell onClose={close} ariaLabelledBy="price-title" zIndexClass="z-[60]"
    maxWidthClass="max-w-sm" panelClassName="rounded-3xl p-6 text-[#46362c]">
    <h3 id="price-title" className="font-bold text-lg">ราคาขาย{crop.nameTh}</h3>
    <p className="my-2">ราคาพื้นฐาน {crop.sellPrice} เหรียญต่อชิ้น</p>
    {quote.bonuses.map(({label, amount}) => <div key={label} className="flex justify-between py-1">
      <span>{label}</span><span>+{Math.round(amount * 100)}%</span>
    </div>)}
    {!quote.bonuses.length && <p>ใช้ราคาพื้นฐาน</p>}
    <p className="mt-3 border-t pt-3">รวม ×{quote.total.toFixed(2)} · เพดาน ×{GAME_ECONOMY.maxSellMultiplier}</p>
    {quote.capped && <strong>ถึงเพดานแล้ว</strong>}
    <p>ขายจริง {crop.sellPrice} × {quote.multiplier.toFixed(2)} ≈ {quote.price} เหรียญ</p>
    <button className="mt-4 min-h-11 w-full rounded-xl bg-emerald-800 text-white" onClick={close}>ปิด</button>
  </ModalShell>;
}
