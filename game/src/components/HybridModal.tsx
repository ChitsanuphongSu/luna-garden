import React, { useEffect, useRef, useState } from 'react';
import { FlaskConical, Plus, Sparkles, X } from 'lucide-react';
import {ModelView} from './ModelView';

import {
  BASE_CROPS,
  CROP_MAP,
  HYBRID_CROPS,
  findHybridRecipe,
} from '../game/data';
import { unreserved } from '../game/lessons';
import { getPairKey, firstRefundRate } from '../game/engine';
import {readyRecipe} from '../game/goals';
import { GameState } from '../game/types';
import { ModalShell } from './ModalShell';
import { CropIllustration } from './StorybookArt';

interface HybridModalProps {
  reveal:()=>void;
  state: GameState;
  onClose: () => void;
  onBreed: (cropA: string, cropB: string, useFertilizerBoost: boolean) => number;
  onDismissBanner: () => void;
}

export const HybridModal: React.FC<HybridModalProps> = ({
  state,
  onClose,
  reveal,onBreed,
  onDismissBanner,
}) => {
  const [slotA, setSlotA] = useState<string | null>(null);
  const [slotB, setSlotB] = useState<string | null>(null);
  const [useFertilizerBoost, setUseFertilizerBoost] = useState(false);
  const [refund, setRefund] = useState(0);
  const [isBreeding, setIsBreeding] = useState(false);
  const [breedingPair, setBreedingPair] = useState<[string, string] | null>(null);
  const breedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (breedTimerRef.current !== null) {
        window.clearTimeout(breedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (state.fertilizerCount < 1 && useFertilizerBoost) {
      setUseFertilizerBoost(false);
    }
  }, [state.fertilizerCount, useFertilizerBoost]);

  const availableBaseCrops = BASE_CROPS.filter(
    (c) => unreserved(state, c.id) > 0
  );

  const handleSelectCrop = (cropId: string) => {
    if (isBreeding) return;
    onDismissBanner();
    if (slotA === cropId) {
      setSlotA(null);
      return;
    }
    if (slotB === cropId) {
      setSlotB(null);
      return;
    }
    if (!slotA) {
      setSlotA(cropId);
    } else if (!slotB) {
      setSlotB(cropId);
    } else {
      setSlotB(cropId);
    }
  };

  const canBreed =
    !isBreeding &&
    Boolean(slotA && slotB && slotA !== slotB) &&
    unreserved(state, slotA!) >= 1 &&
    unreserved(state, slotB!) >= 1;

  const matchedRecipe = slotA && slotB ? findHybridRecipe(slotA, slotB) : null;
  const knownRecipe =
    matchedRecipe && state.almanac[matchedRecipe.id]?.discovered
      ? matchedRecipe
      : null;

  const selectedPairKey =
    slotA && slotB ? getPairKey(slotA, slotB) : null;
  const isSelectedPairTried = Boolean(
    selectedPairKey && state.triedPairs.includes(selectedPairKey)
  );

  const discoveredHybrids = HYBRID_CROPS.filter(
    (h) => state.almanac[h.id]?.discovered
  );

  // Pick 1 undiscovered hybrid for the 3-tier clue card (NEVER reveals parent names!)
  const ready=readyRecipe(state);
  const nextUndiscovered = ready??HYBRID_CROPS.find(
    (h) => !state.almanac[h.id]?.discovered
  );
  const clueTier =
    state.breedFailCount >= 6 ? 3 : state.breedFailCount >= 3 ? 2 : 1;

  const handleRunBreed = () => {
    if (!canBreed || !slotA || !slotB) return;
    const cropA = slotA;
    const cropB = slotB;
    const boost = useFertilizerBoost && state.fertilizerCount >= 1;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const durationMs = prefersReduced ? 250 : 1200;

    // Fetch the viewer during the existing mixing animation.
    if(matchedRecipe&&!knownRecipe)void import('../world/CropStudy').catch(()=>{});
    setRefund(0);
    setIsBreeding(true);
    setBreedingPair([cropA, cropB]);

    breedTimerRef.current = window.setTimeout(() => {
      breedTimerRef.current = null;
      setIsBreeding(false);
      setBreedingPair(null);
      setSlotA(null);
      setSlotB(null);
      setRefund(onBreed(cropA, cropB, boost));
    }, durationMs);
  };

  const banner = state.hybridDiscoveryBanner;
  const bannerCrop = banner ? CROP_MAP[banner.cropId] : null;
  const bannerTotalSeeds =
    banner?.totalSeeds ??
    (banner ? 2 + (banner.bonusSeed ? 1 : 0) + (banner.fertilizerBonus ? 1 : 0) : 2);

  return (
    <ModalShell
      onClose={onClose}
      closeOnBackdrop={!isBreeding}
      closeOnEsc={!isBreeding}
      ariaLabelledBy="hybrid-modal-title"
      maxWidthClass="max-w-4xl"
      backdropClassName="p-0 sm:p-5 bg-[#3a2d24]/45"
      panelClassName="h-dvh max-h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-3xl"
    >
      {/* Header with Greenhouse Illustration Banner */}
      <div className="relative overflow-hidden border-b border-[#e5d5be] bg-[#f8f0e0]">
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-4">
            <ModelView kind="greenhouse" label="ภายในเรือนกระจกผสมพันธุ์สวนผักลูน่า" className="h-16 w-24 rounded-2xl border-2 border-[#d7c1a3] object-cover shrink-0 hidden sm:block"/>
            <div>
              <h2
                id="hybrid-modal-title"
                className="font-story text-xl font-bold text-[#46362c]"
              >
                เรือนกระจกผสมพันธุ์ผักหายาก
              </h2>
              <p className="text-xs sm:text-sm text-[#665345]">
                นำผักที่เก็บเกี่ยวแล้ว 2 ชนิดมาผสมกันเพื่อค้นพบเมล็ดพันธุ์ลูกผสมหายาก (ค้นพบแล้ว{' '}
                <span className="tabular-nums font-semibold text-[#6e4c94]">
                  {discoveredHybrids.length}/{HYBRID_CROPS.length}
                </span>{' '}
                ชนิด)
              </p>
            </div>
          </div>
          <button
            type="button"
            data-modal-close
            disabled={isBreeding}
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] text-[#5e4a3d] hover:bg-[#efe3ce] disabled:opacity-40 cursor-pointer shrink-0"
            aria-label="ปิดเรือนกระจก"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {(discoveredHybrids.length === 0 || (state.lesson.status==='active' && !state.lesson.proof.breed)) && <div className="coach-inline">
          โมจิ · ลูกผสมแรก ลองจับคู่ผักรากสีส้มกับผลไม้สีแดงที่มีเมล็ดอยู่ด้านนอก อย่างละ 1 ชิ้น
          {state.lesson.hint || state.breedFailCount > 0 ? <p>แครอท + สตรอว์เบอร์รี → แครอทสายรุ้ง 2 เมล็ดก่อนโบนัส</p>:<button onClick={reveal}>เฉลยคู่ฝึก</button>}
          {state.breedFailCount>0 && <p>คู่ที่ไม่สำเร็จจะได้ปุ๋ย 1 ถุง ถ้าของหมด ลองปลูกเพิ่มหรือซื้อเมล็ดที่ร้านนะ</p>}
        </div>}
        {!state.firstBreedRefundUsed && <p className="text-sm">ผสมพลาดครั้งแรก รับเงินคืน {firstRefundRate * 100}% ของราคาเมล็ดพื้นฐานทั้งคู่ ครั้งเดียวต่อสวน</p>}
        {refund > 0 && <p role="status">ผสมพลาดครั้งแรก ได้ปุ๋ย 1 ถุงและเงินคืน {refund} เหรียญ</p>}
        {/* Celebration Banner after successful breed */}
        {banner && bannerCrop && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#c6a7e0] bg-[#f7f1fc] p-4 animate-modal">
            <div className="flex items-center gap-3.5">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white border border-[#decbf0] shrink-0">
                <CropIllustration cropId={bannerCrop.id} size={52} />
              </div>
              <div>
                <div className="text-xs font-bold text-[#6e3e9e]">
                  {banner.isNew
                    ? 'ค้นพบพันธุ์ผักหายากชนิดใหม่! บันทึกลงสมุดภาพแล้ว'
                    : 'ผสมพันธุ์สำเร็จ!'}
                </div>
                <div className="font-story text-lg font-bold text-[#46362c]">
                  {bannerCrop.nameTh}
                </div>
                <p className="text-xs text-[#5d4a3d]">
                  ได้รับเมล็ดพันธุ์ ×<span className="tabular-nums font-bold">{bannerTotalSeeds}</span>{' '}
                  เข้ากระเป๋าแล้ว
                  {banner.bonusSeed && ' · โบนัสน้องมาร์มาเลด +1'}
                  {banner.fertilizerBonus && ' · โบนัสปุ๋ยวิเศษ +1'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissBanner}
              className="min-h-[44px] rounded-xl bg-[#8c64b0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#775199] whitespace-nowrap cursor-pointer"
            >
              ยอดเยี่ยมเลย!
            </button>
          </div>
        )}

        {/* Breeding Workbench */}
        <div className="rounded-2xl border border-[#e3d2ba] bg-[#fbf5e6] p-5">
          {isBreeding && breedingPair ? (
            /* C-2: 1.2s Compositor-Only Breeding Swirl Animation */
            <div className="flex flex-col items-center justify-center py-5 text-center">
              <div className="relative flex h-32 w-32 items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#b995dc] bg-[#f4ebfc]/80 animate-breed-pulse" />
                <div className="relative flex h-24 w-24 items-center justify-center animate-breed-orbit">
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2">
                    <CropIllustration cropId={breedingPair[0]} size={40} />
                  </div>
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
                    <CropIllustration cropId={breedingPair[1]} size={40} />
                  </div>
                </div>
                <Sparkles className="pointer-events-none absolute h-6 w-6 text-[#9c6ad1] animate-sparkle" />
              </div>
              <p className="font-story mt-3 text-base font-bold text-[#5e3d85]">
                กำลังผสมเกสรในโหลเรือนกระจก...
              </p>
              <p className="mt-0.5 text-xs text-[#6e5a4d]">
                ลุ้นกันว่าจะเกิดพันธุ์ผักหายากชนิดไหนนะ!
              </p>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {/* Slot A */}
              <button
                type="button"
                onClick={() => setSlotA(null)}
                className={`flex h-28 w-36 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-2 transition-colors cursor-pointer ${
                  slotA
                    ? 'border-[#8c64b0] bg-white'
                    : 'border-[#cbb497] bg-[#f5ecdc] hover:bg-[#efe3ce]'
                }`}
              >
                {slotA ? (
                  <>
                    <CropIllustration cropId={slotA} size={48} />
                    <span className="mt-1 text-xs font-semibold text-[#46362c] truncate max-w-full">
                      {CROP_MAP[slotA]?.nameTh}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[#6b5749]">เลือกผักชนิดที่ 1</span>
                )}
              </button>

              <Plus className="h-6 w-6 text-[#856d5c] shrink-0" />

              {/* Slot B */}
              <button
                type="button"
                onClick={() => setSlotB(null)}
                className={`flex h-28 w-36 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-2 transition-colors cursor-pointer ${
                  slotB
                    ? 'border-[#8c64b0] bg-white'
                    : 'border-[#cbb497] bg-[#f5ecdc] hover:bg-[#efe3ce]'
                }`}
              >
                {slotB ? (
                  <>
                    <CropIllustration cropId={slotB} size={48} />
                    <span className="mt-1 text-xs font-semibold text-[#46362c] truncate max-w-full">
                      {CROP_MAP[slotB]?.nameTh}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[#6b5749]">เลือกผักชนิดที่ 2</span>
                )}
              </button>

              <div className="flex flex-col items-center sm:items-start gap-2 sm:pl-4 max-w-xs">
                <button
                  type="button"
                  disabled={!canBreed}
                  onClick={handleRunBreed}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#8c64b0] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#775199] disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  <FlaskConical className="h-4 w-4" />
                  <span>เริ่มผสมพันธุ์</span>
                </button>

                {isSelectedPairTried && !knownRecipe && (
                  <p className="rounded-lg border border-[#e6b8a2] bg-[#fdf1ea] px-2.5 py-1 text-xs font-semibold text-[#9c4223]">
                    ลองแล้ว ✗ เคยลองคู่นี้แล้วไม่เกิดพันธุ์ใหม่
                  </p>
                )}

                <p className="text-xs text-[#665345] text-center sm:text-left">
                  {knownRecipe
                    ? `สูตรที่รู้จัก: ${knownRecipe.nameTh}`
                    : slotA && slotB
                    ? 'สูตรปริศนา! หากไม่ตรงสูตรจะได้ปุ๋ยวิเศษ ×1 กลับคืน'
                    : 'เลือกผักจากยุ้งฉางด้านล่าง 2 ชนิดที่ไม่ซ้ำกัน'}
                </p>
              </div>
            </div>
          )}

          {/* C-2: Optional Fertilizer Boost Toggle */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eadcc8] pt-3.5">
            <label
              className={`flex min-h-[44px] items-center gap-2.5 text-xs sm:text-sm ${
                state.fertilizerCount < 1
                  ? 'text-[#756153] opacity-65 cursor-not-allowed'
                  : 'text-[#46362c] cursor-pointer'
              }`}
            >
              <input
                type="checkbox"
                checked={useFertilizerBoost}
                disabled={isBreeding || state.fertilizerCount < 1}
                onChange={(e) => setUseFertilizerBoost(e.target.checked)}
                className="h-4 w-4 accent-[#8c64b0] rounded cursor-pointer"
              />
              <span>
                ใส่ปุ๋ยวิเศษ <strong>×1 ถุง</strong> เพื่อรับเมล็ดเพิ่ม <strong>+1</strong> เมื่อผสมสำเร็จ{' '}
                <span className="text-[#665345] tabular-nums">
                  (มี {state.fertilizerCount} ถุง · หักเฉพาะตอนสำเร็จ)
                </span>
              </span>
            </label>
          </div>

          {/* C-2: 3-Tier Clue Card (NEVER displays parent names!) */}
          {nextUndiscovered && (
            <div className="mt-3 rounded-2xl border border-[#decbf0] bg-[#f8f3fc] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#6b4394]">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>บันทึกปริศนาจากสมุดนักพฤกษศาสตร์</span>
                </span>
                <span className="tabular-nums font-semibold text-[#755794]">
                  เบาะแสระดับ {clueTier}/3
                  {state.breedFailCount > 0 && ` · ลองผิดสะสม ${state.breedFailCount} ครั้ง`}
                </span>
              </div>

              {ready&&<p className="mt-2 text-sm leading-relaxed text-emerald-800">มีวัตถุดิบครบสำหรับปริศนานี้ แม้กันผักส่งงานบนกระดานไว้แล้ว</p>}
              {/* Tier 1: Poetic Riddle */}
              <p className="mt-1.5 text-xs sm:text-sm text-[#4e3866] leading-relaxed">
                &ldquo;{nextUndiscovered.riddle}&rdquo;
              </p>

              {/* Tier 2 (>=3 fails) & Tier 3 (>=6 fails): Parent silhouettes ONLY — zero names */}
              {clueTier >= 2 && nextUndiscovered.parents ? (
                <div className="mt-2.5 flex flex-wrap items-center gap-2.5 border-t border-[#e5d8f2] pt-2.5">
                  <span className="text-xs font-semibold text-[#6b4394]">
                    {clueTier === 3
                      ? 'เงาคู่พ่อแม่ปริศนา:'
                      : 'เงาพ่อแม่ปริศนา 1 ชนิด:'}
                  </span>
                  <div className="inline-flex items-center gap-2">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d6c2e8] bg-[#efe7f8]"
                      aria-label="เงาผักปริศนาชนิดที่ 1"
                    >
                      <CropIllustration
                        cropId={nextUndiscovered.parents[0]}
                        size={34}
                        silhouette
                      />
                    </div>
                    <span className="font-bold text-[#755794]">+</span>
                    {clueTier >= 3 ? (
                      <div
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d6c2e8] bg-[#efe7f8]"
                        aria-label="เงาผักปริศนาชนิดที่ 2"
                      >
                        <CropIllustration
                          cropId={nextUndiscovered.parents[1]}
                          size={34}
                          silhouette
                        />
                      </div>
                    ) : (
                      <div
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-dashed border-[#c8b2df] bg-white/70 font-story text-base font-bold text-[#755794]"
                        aria-label="ผักปริศนาอีกชนิดยังไม่เปิดเผย"
                      >
                        ?
                      </div>
                    )}
                  </div>
                  {clueTier === 2 && (
                    <span className="text-xs text-[#6e568a] tabular-nums">
                      (ลองผิดอีก {6 - state.breedFailCount} ครั้งเพื่อเปิดเงาอีกชนิด)
                    </span>
                  )}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-[#6e568a] tabular-nums">
                  ลองผสมอีก {Math.max(1, 3 - state.breedFailCount)} ครั้งหากยังไม่เจอ จะช่วยเปิดเงาปริศนาให้ 1 ชนิด
                </p>
              )}
            </div>
          )}
        </div>

        {/* Selectable Harvested Base Crops */}
        <div>
          <h3 className="font-story mb-2.5 text-base font-bold text-[#46362c]">
            ผักที่พร้อมผสมพันธุ์ (หักส่วนที่จองให้งานแล้ว)
          </h3>
          {availableBaseCrops.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d7c1a3] py-8 text-center text-sm text-[#6b5749]">
              ยังไม่มีผักพื้นฐานที่ใช้ได้ ลองเก็บเกี่ยวเพิ่มหรือส่งงานที่จองผักไว้ก่อนนะ
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {availableBaseCrops.map((crop) => {
                const total = unreserved(state, crop.id);
                const selected = slotA === crop.id || slotB === crop.id;
                const pairAnchor = slotA && !slotB ? slotA : !slotA && slotB ? slotB : null;
                const triedWithAnchor = Boolean(
                  pairAnchor &&
                    pairAnchor !== crop.id &&
                    state.triedPairs.includes(getPairKey(pairAnchor, crop.id))
                );
                return (
                  <button
                    key={crop.id}
                    type="button"
                    disabled={isBreeding}
                    onClick={() => handleSelectCrop(crop.id)}
                    className={`relative flex min-h-[44px] flex-col items-center rounded-2xl border p-3 text-center transition-all cursor-pointer disabled:opacity-60 ${
                      selected
                        ? 'border-[#8c64b0] bg-[#f3ebfa] -translate-y-0.5 shadow-xs'
                        : triedWithAnchor
                        ? 'border-[#dfc5b6] bg-[#faf3ee] hover:bg-[#f5e9e1]'
                        : 'border-[#e3d2ba] bg-[#fdfbf4] hover:bg-[#f6eee0]'
                    }`}
                  >
                    <CropIllustration cropId={crop.id} size={42} />
                    <span className="mt-1.5 text-xs font-semibold text-[#46362c] leading-tight">
                      {crop.nameTh}
                    </span>
                    <span className="mt-0.5 text-xs tabular-nums text-[#6b5749]">
                      มี {total} ชิ้น
                    </span>
                    {triedWithAnchor && (
                      <span className="mt-1 text-xs font-semibold text-[#9c4223]">
                        ลองแล้ว ✗
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Discovered Hybrid Recipes Quick Log */}
        {discoveredHybrids.length > 0 && (
          <div>
            <h3 className="font-story mb-2 text-sm font-bold text-[#5d4a3d]">
              สูตรผสมพันธุ์ที่ค้นพบแล้ว
            </h3>
            <div className="flex flex-wrap gap-2">
              {discoveredHybrids.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center gap-2 rounded-xl border border-[#dfd0ee] bg-[#faf7fd] px-3 py-1.5 text-xs text-[#543c70]"
                >
                  <CropIllustration cropId={h.id} size={22} />
                  <span className="font-semibold">{h.nameTh}</span>
                  {h.parents && (
                    <span className="text-[#6d5885]">
                      ({CROP_MAP[h.parents[0]]?.nameTh} +{' '}
                      {CROP_MAP[h.parents[1]]?.nameTh})
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
