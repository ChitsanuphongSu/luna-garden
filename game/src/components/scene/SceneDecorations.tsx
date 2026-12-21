import React, { useState } from 'react';
import { Plus, Sparkles, X } from 'lucide-react';
import { DECORATIONS } from '../../game/data';
import { GameState } from '../../game/types';
import { ModalShell } from '../ModalShell';
import { DecorSprite } from '../StorybookArt';

interface SceneDecorationsProps {
  state: GameState;
  isNightOrEvening: boolean;
  onAssignDecorToSlot: (slotId: string, decorId: string | null) => void;
  onOpenDecorShop: () => void;
}

interface SlotConfig {
  slotId: string;
  labelTh: string;
  preferredDecorId: string;
  /** Positioned relative to the full scene container, carefully clear of HUD, Dock & PlotBoard */
  className: string;
  size: number;
}

/**
 * A-6: Real-world scene positions for all 6 garden decorations on every viewport size:
 * - slot_0 (white_fence): Border around PlotBoard (renders as fence upgrade + gate marker in Decor mode)
 * - slot_1 (flower_bed): Front border of PlotBoard
 * - slot_2 (scarecrow): Back-right corner of PlotBoard
 * - slot_3 (garden_lantern): Twin lantern posts flanking the garden path (glows at evening/night!)
 * - slot_4 (rose_arch): Framing the garden entrance along the dirt path
 * - slot_5 (mini_pond): Front-right meadow with gently bobbing duck
 */
const SCENE_SLOTS: SlotConfig[] = [
  {
    slotId: 'slot_0',
    labelTh: 'แนวรั้วรอบแปลง',
    preferredDecorId: 'white_fence',
    className: 'left-[8%] sm:left-[15%] top-[44%]',
    size: 52,
  },
  {
    slotId: 'slot_1',
    labelTh: 'ขอบหน้าแปลงผัก',
    preferredDecorId: 'flower_bed',
    className: 'left-[22%] sm:left-[32%] bottom-[17%] sm:bottom-[15%]',
    size: 54,
  },
  {
    slotId: 'slot_2',
    labelTh: 'มุมหลังขวาแปลง',
    preferredDecorId: 'scarecrow',
    className: 'right-[12%] sm:right-[18%] top-[27%] sm:top-[26%]',
    size: 58,
  },
  {
    slotId: 'slot_3',
    labelTh: 'สองข้างทางเดิน',
    preferredDecorId: 'garden_lantern',
    className: 'left-[10%] sm:left-[18%] bottom-[20%] sm:bottom-[18%]',
    size: 54,
  },
  {
    slotId: 'slot_4',
    labelTh: 'ทางเข้าสวนลูน่า',
    preferredDecorId: 'rose_arch',
    className: 'left-[48%] -translate-x-1/2 bottom-[14%] sm:bottom-[13%]',
    size: 62,
  },
  {
    slotId: 'slot_5',
    labelTh: 'มุมทุ่งหญ้าหน้าขวา',
    preferredDecorId: 'mini_pond',
    className: 'right-[6%] sm:right-[13%] bottom-[17%] sm:bottom-[16%]',
    size: 66,
  },
];

export const SceneDecorations: React.FC<SceneDecorationsProps> = ({
  state,
  isNightOrEvening,
  onAssignDecorToSlot,
  onOpenDecorShop,
}) => {
  const [pickingSlotId, setPickingSlotId] = useState<string | null>(null);
  const isDecorMode = state.activeTool === 'DECOR';

  const activeSlotConfig = SCENE_SLOTS.find((s) => s.slotId === pickingSlotId);
  const currentDecorInPicker = pickingSlotId
    ? state.decorSlots[pickingSlotId] ?? null
    : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {SCENE_SLOTS.map((slot) => {
        const placedDecorId = state.decorSlots[slot.slotId];
        const placedDef = placedDecorId
          ? DECORATIONS.find((d) => d.id === placedDecorId)
          : null;

        // If garden_lantern is placed at slot_3, render twin lamps flanking the dirt path!
        const isTwinLantern = placedDecorId === 'garden_lantern' && slot.slotId === 'slot_3';

        return (
          <React.Fragment key={slot.slotId}>
            <div className={`absolute ${slot.className}`}>
              {/* Render placed decoration visibly on all screen sizes */}
              {placedDecorId && !isDecorMode && (
                <div
                  className="pointer-events-none flex items-center justify-center"
                  title={placedDef ? `${placedDef.nameTh} · ${placedDef.buffTh}` : undefined}
                >
                  {/* White fence already transforms PlotBoard border; show an adorable small picket accent too */}
                  <DecorSprite
                    decorId={placedDecorId}
                    size={slot.size}
                    isNight={isNightOrEvening}
                  />
                </div>
              )}

              {/* Interactive translucent placement hotspot when Tool #6 (DECOR) is active */}
              {isDecorMode && (
                <button
                  type="button"
                  onClick={() => setPickingSlotId(slot.slotId)}
                  aria-haspopup="dialog"
                  aria-label={`จัดวางของตกแต่ง: ${slot.labelTh}`}
                  className={`pointer-events-auto group flex min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-1.5 shadow-sm transition-transform duration-150 hover:scale-105 cursor-pointer ${
                    placedDecorId
                      ? 'border-[#549266] bg-[#fdfbf4]/85'
                      : 'border-[#df7b4b] bg-[#fdfbf4]/75'
                  }`}
                  title={`จัดวางของตกแต่ง: ${slot.labelTh}`}
                >
                  {placedDecorId ? (
                    <DecorSprite
                      decorId={placedDecorId}
                      size={40}
                      isNight={isNightOrEvening}
                    />
                  ) : (
                    <Plus className="h-5 w-5 text-[#df7b4b]" />
                  )}
                  <span className="mt-0.5 rounded bg-[#46362c]/80 px-1.5 py-0.5 text-xs font-medium text-white whitespace-nowrap">
                    {slot.labelTh}
                  </span>
                </button>
              )}
            </div>

            {/* Companion right-side path lantern when garden_lantern is active */}
            {isTwinLantern && !isDecorMode && (
              <div className="pointer-events-none absolute right-[21%] sm:right-[24%] bottom-[20%] sm:bottom-[18%]">
                <DecorSprite
                  decorId="garden_lantern"
                  size={slot.size}
                  isNight={isNightOrEvening}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}

      {/* Inline Decor Slot Picker Popover when user clicks a slot in DECOR mode */}
      {isDecorMode && pickingSlotId && activeSlotConfig && (
        <ModalShell
          onClose={() => setPickingSlotId(null)}
          ariaLabelledBy="decor-picker-title"
          maxWidthClass="max-w-md"
          backdropClassName="pointer-events-auto bg-[#3a2d24]/35 p-4"
          panelClassName="rounded-3xl p-5"
        >
            <div className="flex items-center justify-between gap-2 border-b border-[#e5d5be] pb-3">
              <div>
                <h3
                  id="decor-picker-title"
                  className="font-story text-base font-bold text-[#46362c]"
                >
                  จุดตกแต่ง: {activeSlotConfig.labelTh}
                </h3>
                <p className="text-xs text-[#756153]">
                  เลือกของตกแต่งที่ซื้อแล้วมาวาง หรือเก็บเข้ากระเป๋า
                </p>
              </div>
              <button
                type="button"
                data-modal-close
                onClick={() => setPickingSlotId(null)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] text-[#5e4a3d] hover:bg-[#efe3ce] cursor-pointer shrink-0"
                aria-label="ปิดหน้าต่างจัดวาง"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 max-h-[55vh] overflow-y-auto">
              {state.ownedDecors.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d7c1a3] p-6 text-center space-y-3">
                  <Sparkles className="mx-auto h-6 w-6 text-[#d9a03b]" />
                  <p className="text-sm text-[#6b5749]">
                    ยังไม่มีของตกแต่งในกระเป๋า ลองแวะดูที่ร้านค้าสวนลูน่านะ!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPickingSlotId(null);
                      onOpenDecorShop();
                    }}
                    className="min-h-[44px] rounded-xl bg-[#df7b4b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#cc693a] cursor-pointer"
                  >
                    ไปร้านค้าของตกแต่ง
                  </button>
                </div>
              ) : (
                <>
                  {currentDecorInPicker && (
                    <button
                      type="button"
                      onClick={() => {
                        onAssignDecorToSlot(pickingSlotId, null);
                        setPickingSlotId(null);
                      }}
                      className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#d9a896] bg-[#fdf4f0] px-4 py-2 text-sm font-semibold text-[#a8492a] hover:bg-[#fae6dd] cursor-pointer"
                    >
                      เก็บของตกแต่งออกจากจุดนี้
                    </button>
                  )}

                  {state.ownedDecors.map((decorId) => {
                    const def = DECORATIONS.find((d) => d.id === decorId);
                    if (!def) return null;
                    const isHere = currentDecorInPicker === decorId;
                    const placedElsewhere = Object.entries(state.decorSlots).some(
                      ([sId, dId]) => dId === decorId && sId !== pickingSlotId
                    );
                    return (
                      <button
                        key={decorId}
                        type="button"
                        onClick={() => {
                          onAssignDecorToSlot(pickingSlotId, decorId);
                          setPickingSlotId(null);
                        }}
                        className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                          isHere
                            ? 'border-[#549266] bg-[#edf8f0]'
                            : 'border-[#e3d2ba] bg-[#fdfbf4] hover:bg-[#f6eee0]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <DecorSprite decorId={decorId} size={40} isNight={isNightOrEvening} />
                          <div className="min-w-0">
                            <div className="font-story text-sm font-bold text-[#46362c]">
                              {def.nameTh}
                            </div>
                            <div className="text-xs text-[#756153] truncate">
                              {def.buffTh}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#549266] whitespace-nowrap shrink-0">
                          {isHere ? 'วางอยู่แล้ว' : placedElsewhere ? 'ย้ายมาที่นี่' : 'เลือกวาง'}
                        </span>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
        </ModalShell>
      )}
    </div>
  );
};
