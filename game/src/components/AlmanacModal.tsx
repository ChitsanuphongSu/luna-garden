import React, { useState } from 'react';
import {
  Award,
  Check,
  Flower2,
  Gift,
  Leaf,
  Snowflake,
  Sun,
  X,
} from 'lucide-react';
import {ModelView} from './ModelView';

import {
  ALMANAC_MILESTONES,
  CROPS,BASE_CROPS,HYBRID_CROPS,originalIds,
  SEASON_INFO,
} from '../game/data';
import { getDiscoveredCount,milestoneCount } from '../game/engine';
import { GameState, Season } from '../game/types';
import { ModalShell } from './ModalShell';
import { CropIllustration } from './StorybookArt';

const CropStudy=React.lazy(()=>import('../world/CropStudy'));

interface AlmanacModalProps {
  state: GameState;
  onClose: () => void;
  onClaimMilestone: (milestoneId: string) => void;
}

const SeasonBadge: React.FC<{ season: Season }> = ({ season }) => {
  const info = SEASON_INFO[season];
  if (season === 'SPRING') {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-medium text-[#b84f70]"
        title={info.nameTh}
      >
        <Flower2 className="h-3.5 w-3.5 shrink-0" />
        <span>ใบไม้ผลิ</span>
      </span>
    );
  }
  if (season === 'SUMMER') {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-medium text-[#b57314]"
        title={info.nameTh}
      >
        <Sun className="h-3.5 w-3.5 shrink-0" />
        <span>ร้อน</span>
      </span>
    );
  }
  if (season === 'AUTUMN') {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-medium text-[#ad5326]"
        title={info.nameTh}
      >
        <Leaf className="h-3.5 w-3.5 shrink-0" />
        <span>ใบไม้ร่วง</span>
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium text-[#346e99]"
      title={info.nameTh}
    >
      <Snowflake className="h-3.5 w-3.5 shrink-0" />
      <span>หนาว</span>
    </span>
  );
};

export const AlmanacModal: React.FC<AlmanacModalProps> = ({
  state,
  onClose,
  onClaimMilestone,
}) => {
  const [focus,inspect]=useState<string>();
  const specimen=CROPS.find(c=>c.id===focus&&state.almanac[c.id]?.discovered);
  const [filter, setFilter] = useState<'ALL' | 'BASE' | 'HYBRID' | 'RARE' | 'READY' | 'SEASON'>('ALL');
  const discoveredCount = getDiscoveredCount(state.almanac);
  const pct = Math.round((discoveredCount / CROPS.length) * 100);

  const visibleCrops = CROPS.filter((c) => {
    if (filter==='RARE')return c.rarity==='rare'||c.rarity==='legendary';
    if (filter==='READY')return state.seeds[c.id]>0;
    if (filter==='SEASON')return c.isHybrid||c.seasons.includes(state.season);
    if (filter === 'BASE') return !c.isHybrid;
    if (filter === 'HYBRID') return c.isHybrid;
    return true;
  });

  return (
    <>
    <ModalShell
      onClose={onClose}
      ariaLabelledBy="almanac-modal-title"
      maxWidthClass="max-w-5xl"
      backdropClassName="p-0 sm:p-5 bg-[#3a2d24]/45"
      panelClassName="h-dvh max-h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-3xl"
    >
      {/* Header with Storybook Botanical Crest */}
      <div className="flex items-center justify-between gap-4 border-b border-[#e5d5be] bg-[#f8f0e0] px-5 py-4">
        <div className="flex items-center gap-3.5">
          <ModelView kind="crest" label="ตราสมุดภาพพันธุ์พืชแห่งสวนผักลูน่า" className="h-14 w-14 rounded-2xl border-2 border-[#d7c1a3] object-cover shrink-0"/>
          <div>
            <h2
              id="almanac-modal-title"
              className="font-story text-xl font-bold text-[#46362c]"
            >
              สมุดภาพพันธุ์พืชแห่งสวนผักลูน่า {ALMANAC_MILESTONES.filter(m=>m.targetCount>originalIds.size&&state.claimedMilestones.includes(m.id)).map(m=>
                <span key={m.id} title={m.titleTh}>{m.rewardLabelTh.split(' ').pop()}</span>)}
            </h2>
            <p className="text-xs sm:text-sm text-[#665345] tabular-nums">
              สะสมแล้ว {discoveredCount} จาก {CROPS.length} พันธุ์ ({pct}%) ·
              เก็บเกี่ยวหรือผสมพันธุ์ให้ครบเพื่อรับรางวัลพิเศษ
            </p>
          </div>
        </div>

        <button
          type="button"
          data-modal-close
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] text-[#5e4a3d] hover:bg-[#efe3ce] cursor-pointer shrink-0"
          aria-label="ปิดสมุดภาพ"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* C-8: Milestone Progress Bar & Rewards Strip */}
        <section className="rounded-2xl border border-[#e3d2ba] bg-[#fbf5e6] p-4">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 font-story text-base font-bold text-[#46362c]">
              <Award className="h-4 w-4 text-[#c88f24]" />
              <span>ความคืบหน้าและรางวัลสมุดภาพ</span>
            </div>
            <span className="text-xs font-bold tabular-nums text-[#549266]">
              {discoveredCount}/{CROPS.length} พันธุ์ ({pct}%)
            </span>
          </div>

          <p className="mb-2 text-sm leading-relaxed text-[#655038]">
            ชุดเดิม {milestoneCount(state.almanac,originalIds.size)}/{originalIds.size} · ชุดเสริม {discoveredCount-milestoneCount(state.almanac,originalIds.size)}/{CROPS.length-originalIds.size}
          </p>
          {/* Visual Progress Bar */}
          <div
            className="relative mb-4 h-3 w-full overflow-hidden rounded-full bg-[#e8dcc6]"
            role="progressbar"
            aria-valuenow={discoveredCount}
            aria-valuemin={0}
            aria-valuemax={CROPS.length}
            aria-label="ความคืบหน้าการสะสมสมุดภาพพันธุ์ผัก"
          >
            <div
              className="h-full origin-left rounded-full bg-[#549266] transition-transform duration-300"
              style={{
                transform: `scaleX(${Math.max(0, Math.min(1, discoveredCount / CROPS.length))})`,
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {ALMANAC_MILESTONES.map((m) => {
              const collected=milestoneCount(state.almanac,m.targetCount);
              const reached = collected >= m.targetCount;
              const claimed = state.claimedMilestones.includes(m.id);
              return (
                <div
                  key={m.id}
                  className={`flex flex-col justify-between rounded-xl border p-3 text-xs ${
                    claimed
                      ? 'border-[#c8decb] bg-[#f2f9f3]'
                      : reached
                      ? 'border-[#e6b368] bg-[#fff9eb]'
                      : 'border-[#e5d6c0] bg-[#fdfbf4]'
                  }`}
                >
                  <div>
                    <div className="font-bold text-[#46362c] tabular-nums">
                      {m.targetCount<=originalIds.size?'ชุดเดิม':'ทั้งสมุด'} · {Math.min(collected,m.targetCount)}/{m.targetCount}
                    </div>
                    <div className="mt-0.5 font-medium text-[#5e4a3d]">
                      {m.titleTh}
                    </div>
                    <div className="mt-1 text-xs text-[#73563a]">
                      {m.rewardLabelTh}
                    </div>
                  </div>

                  <div className="mt-2.5">
                    {claimed ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#3f7a4f]">
                        <Check className="h-3.5 w-3.5" />
                        รับแล้ว
                      </span>
                    ) : reached ? (
                      <button
                        type="button"
                        onClick={() => onClaimMilestone(m.id)}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-lg bg-[#df7b4b] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#cc693a] cursor-pointer"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>รับรางวัล</span>
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-[#635042] tabular-nums">
                        อีก {m.targetCount - collected} พันธุ์
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'ALL', label: `ทั้งหมด (${CROPS.length})` },
              { id: 'BASE', label: `ผักพื้นฐาน (${BASE_CROPS.length})` },
              { id: 'HYBRID', label: `ลูกผสม (${HYBRID_CROPS.length})` },
              {id:'SEASON',label:'ปลูกตามฤดู'},
              {id:'READY',label:'พร้อมปลูก'},
              {id:'RARE',label:'หายากขึ้นไป'},
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filter === t.id
                  ? 'bg-[#549266] text-white'
                  : 'border border-[#dfd0ba] bg-[#faf4e8] text-[#5c4a3d] hover:bg-[#efe3ce]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* C-8: Botanical Field-Notebook Specimen Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {!visibleCrops.length&&<p>ยังไม่มีเมล็ดตรงกับตัวกรองนี้</p>}
          {visibleCrops.map((crop) => {
            const entry = state.almanac[crop.id];
            const discovered = Boolean(entry?.discovered);

            return (
              <article
                key={crop.id}
                className={`relative flex gap-3.5 rounded-2xl border p-3.5 ${
                  discovered
                    ? crop.isHybrid
                      ? 'border-[#d6c2e8] bg-[#faf7fd]'
                      : 'border-[#dfd0ba] bg-[#fdfbf4]'
                    : 'border-[#e2d4bf] bg-[#f7f2e7]/85'
                }`}
              >
                {/* Botanical Mounted Specimen Frame */}
                <div
                  className={`relative flex h-18 w-18 items-center justify-center rounded-2xl border-2 shrink-0 ${
                    discovered
                      ? crop.isHybrid
                        ? 'border-[#dfd0ee] bg-[#f3ebfa]'
                        : 'border-[#e5d6be] bg-[#f6eee0]'
                      : 'border-dashed border-[#d4c3aa] bg-[#ece3d4]'
                  }`}
                >
                  <span
                    className="pointer-events-none absolute -top-1.5 left-1/2 h-2.5 w-7 -translate-x-1/2 rounded-xs bg-[#e9d8b8]/85 border border-[#d6c09d]"
                    aria-hidden="true"
                  />
                  {discovered&&<button type="button" className="absolute inset-0 z-10 cursor-zoom-in rounded-xl"
                    aria-label={'ชมโมเดล '+crop.nameTh} onClick={()=>inspect(crop.id)}>
                    <span aria-hidden className="absolute bottom-0 right-0 rounded-full bg-white text-[#674482] px-1">＋</span>
                  </button>}
                  <CropIllustration
                    cropId={crop.id}
                    size={52}
                    silhouette={!discovered}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap border-b border-dashed border-[#e5d8c5] pb-1">
                    <h3 className="font-story text-sm font-bold text-[#46362c]">
                      {discovered ? crop.nameTh : '??? (ยังไม่ค้นพบ)'}
                    </h3>
                    {crop.rarity!=='common' && (
                      <span className="text-xs font-semibold text-[#6e3e9e]">
                        · {({uncommon:"พิเศษ",rare:"หายาก",legendary:"ตำนาน"})[crop.rarity]}
                      </span>
                    )}
                  </div>

                  {/* Season icons for base crops (both discovered and undiscovered) */}
                  {!crop.isHybrid && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {crop.seasons.map((s) => (
                        <SeasonBadge key={s} season={s} />
                      ))}
                    </div>
                  )}

                  {discovered ? (
                    <>
                      <p className="mt-1 text-xs text-[#5e4a3d] leading-snug">
                        {crop.description}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#665345] tabular-nums">
                        <span>ราคา ~{crop.sellPrice}</span>
                        <span>·</span>
                        <span>เก็บแล้ว {entry.harvestedCount} ครั้ง</span>
                        {entry.bestQuality === 'golden' && (
                          <>
                            <span>·</span>
                            <span className="font-semibold text-[#ad7312]">
                              ★ เกรดดาว
                            </span>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#665345] leading-snug">
                      {crop.isHybrid
                        ? crop.riddle
                        : `ปลูกได้ทุกฤดู (ประจำฤดูโตใน ${crop.growDays} วัน)`}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </ModalShell>
    {specimen&&<ModalShell onClose={()=>inspect(undefined)} ariaLabel={'ชมโมเดล '+specimen.nameTh}
      maxWidthClass="max-w-md" zIndexClass="z-[70]">
      <section className="text-center text-white rounded-2xl overflow-hidden"
        style={{background:'radial-gradient(ellipse at 50% 48%, #665681, #322d52 75%)'}}>
        <div className="flex items-center justify-between px-4 pt-3">
          <span className="text-sm text-amber-200">{({common:'ทั่วไป',uncommon:'พิเศษ',rare:'หายาก',legendary:'ตำนาน'})[specimen.rarity]}</span>
          <button className="p-3" aria-label="กลับสมุดภาพ" onClick={()=>inspect(undefined)}><X size={21}/></button>
        </div>
        <h3 className="text-2xl font-bold">{specimen.nameTh}</h3>
        <React.Suspense fallback={<p className="p-10">กำลังเปิดโมเดล…</p>}>
          <CropStudy id={specimen.id}/>
        </React.Suspense>
      </section>
    </ModalShell>}
    </>
  );
};
