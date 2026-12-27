import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  Droplets,
  FlaskConical,
  Flower2,
  Hand,
  Menu,
  Shovel,
  Sparkles,
  Sprout,
  Store,
  X,
} from 'lucide-react';
import { CROP_MAP, CROPS } from '../game/data';
import {
  getCompletableOrderCount,
  getDiscoveredCount,
  getEffectiveGrowDays,
  getUnclaimedMilestoneCount,
  isCropInSeason,
} from '../game/engine';
import { GameState, ModalTab, ToolId } from '../game/types';
import { CropIllustration } from './StorybookArt';

interface ActionDockProps {
  onMenu:(open:boolean)=>void;
  state: GameState;
  hoveredPlotIndex: number | null;
  highlightTool?: ToolId | null;
  onSelectTool: (tool: ToolId) => void;
  onSelectSeed: (cropId: string) => void;
  onOpenModal: (tab: ModalTab) => void;
}

/**
 * A-1 & A-5: Floating Storybook ActionDock
 * - 6 Tool buttons (1-6, including DECOR) with >= 44x44px touch targets & >= 12px text
 * - Pop-up Seed Tray ONLY appears above the Dock when SEED tool is active
 * - Each seed chip shows explicit seasonal indicator: ประจำฤดู / นอกฤดู (+1 วัน)
 * - Desktop: 4 system buttons cleanly separated on the right
 * - Mobile (390px): Horizontal scrollable tools + "เมนู" button opening a clean bottom sheet
 */
export const ActionDock: React.FC<ActionDockProps> = ({
  state,
  hoveredPlotIndex,
  highlightTool = null,
  onSelectTool,
  onSelectSeed,
  onOpenModal,onMenu,
}) => {
  const [mobileMenuOpen, showMenu] = useState(false);
  function setMobileMenuOpen(open:boolean){showMenu(open);onMenu(open)}

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const ownedSeeds = CROPS.filter((c) => (state.seeds[c.id] ?? 0) > 0)
    .sort((a,b)=>Number(isCropInSeason(b,state.season))-Number(isCropInSeason(a,state.season)));
  const completableOrders = getCompletableOrderCount(state);
  const unclaimedMilestones = getUnclaimedMilestoneCount(state);
  const discoveredCount = getDiscoveredCount(state.almanac);
  const hasMenuAlert = completableOrders > 0 || unclaimedMilestones > 0;

  // Quiet single-line inspector for hovered plot (desktop only)
  const hoveredInfo = (() => {
    if (hoveredPlotIndex === null) return null;
    const plot = state.plots[hoveredPlotIndex];
    if (!plot || plot.zone > state.unlockedZones) return null;
    if (!plot.tilled) return 'พื้นหญ้า · ใช้จอบพรวนดินก่อนปลูกผัก';
    if (!plot.cropId) {
      return `แปลงดินพรวนแล้ว${plot.watered ? ' · รดน้ำแล้ว' : ''} · พร้อมปลูกเมล็ด`;
    }
    const crop = CROP_MAP[plot.cropId];
    if (!crop) return null;
    const effectiveGrowDays = getEffectiveGrowDays(plot, crop);
    const ready = plot.growthDays >= effectiveGrowDays;
    return `${crop.nameTh} · ${
      ready
        ? plot.quality === 'golden'
          ? 'สุกพร้อมเก็บ (★ เกรดดาว)'
          : 'สุกพร้อมเก็บแล้ว!'
        : `โต ${plot.growthDays}/${effectiveGrowDays} วัน${
            plot.seasonPenalty ? ' (นอกฤดู +1 วัน)' : ''
          }`
    } · ${plot.watered ? 'รดน้ำแล้ว' : 'ยังไม่รดน้ำ'}${
      plot.fertilized ? ' · ใส่ปุ๋ยแล้ว' : ''
    }`;
  })();

  const tools: {
    id: ToolId;
    keyNum: string;
    label: string;
    badge?: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'HOE',
      keyNum: '1',
      label: 'จอบ',
      badge: `Lv.${state.tools.hoe}`,
      icon: <Shovel className="h-5 w-5" />,
    },
    {
      id: 'SEED',
      keyNum: '2',
      label: 'ปลูกเมล็ด',
      badge: `${state.seeds[state.selectedSeedId] ?? 0}`,
      icon: <Sprout className="h-5 w-5" />,
    },
    {
      id: 'WATER',
      keyNum: '3',
      label: 'รดน้ำ',
      badge: `Lv.${state.tools.water}`,
      icon: <Droplets className="h-5 w-5" />,
    },
    {
      id: 'HARVEST',
      keyNum: '4',
      label: 'เก็บเกี่ยว',
      badge: `Lv.${state.tools.basket}`,
      icon: <Hand className="h-5 w-5" />,
    },
    {
      id: 'FERTILIZER',
      keyNum: '5',
      label: 'ปุ๋ย',
      badge: `${state.fertilizerCount}`,
      icon: <Sparkles className="h-5 w-5" />,
    },
    {
      id: 'DECOR',
      keyNum: '6',
      label: 'ตกแต่ง',
      badge: `${state.placedDecors.length}/${state.ownedDecors.length}`,
      icon: <Flower2 className="h-5 w-5" />,
    },
  ];

  const openFeature = (tab: ModalTab) => {
    setMobileMenuOpen(false);
    onOpenModal(tab);
  };

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 w-full px-2.5 sm:px-5 pb-2.5 sm:pb-4">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center gap-2">
          {/* Quiet hover readout (only when hovering a plot and seed tray is closed) */}
          {hoveredInfo && state.activeTool !== 'SEED' && (
            <div className="hidden md:block rounded-xl bg-[#fdfbf4]/92 border border-[#d7c1a3] px-3.5 py-1.5 text-xs font-medium text-[#46362c] shadow-sm">
              {hoveredInfo}
            </div>
          )}

          {/* Pop-up Seed Tray: Slides above Dock ONLY when SEED tool is selected */}
          {state.activeTool === 'SEED' && (
            <div className="pointer-events-auto storybook-panel animate-modal w-full max-w-5xl rounded-2xl px-3.5 py-2.5">
              <div className="flex items-center scroll-hint gap-2 overflow-x-auto pb-0.5">
                <span className="text-xs font-semibold text-[#756153] whitespace-nowrap shrink-0">
                  เมล็ดในกระเป๋า:
                </span>
                {ownedSeeds.length === 0 ? (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => openFeature('SHOP')}
                    className="min-h-[44px] rounded-xl bg-[#df7b4b] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#cc693a] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    เมล็ดหมดแล้ว — ซื้อที่ร้านค้า
                  </button>
                ) : (
                  ownedSeeds.map((crop) => {
                    const count = state.seeds[crop.id] ?? 0;
                    const active = state.selectedSeedId === crop.id;
                    const inSeason = isCropInSeason(crop, state.season);
                    const seasonLabel = crop.isHybrid
                      ? 'ทุกฤดู'
                      : inSeason
                      ? 'ประจำฤดู'
                      : 'นอกฤดู (+1 วัน)';

                    return (
                      <button
                        key={crop.id}
                        type="button"
                        onClick={() => onSelectSeed(crop.id)}
                        className={`flex min-h-[44px] items-center gap-1.5 sm:gap-2 rounded-xl border px-2.5 sm:px-3 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-[#549266] bg-[#e9f6ec] text-[#285c37] font-semibold'
                            : 'border-[#dfd0ba] bg-[#faf5e9] text-[#4e3d32] hover:bg-[#f2e7d3]'
                        }`}
                      >
                        <CropIllustration cropId={crop.id} size={24} />
                        <span className="font-semibold">{crop.rarity==='legendary'?'✦ ':''}{crop.nameTh}</span>
                        <span className="tabular-nums text-[#756153]">×{count}</span>
                        <span
                          className={`text-xs ${
                            inSeason ? 'text-[#488559]' : 'text-[#b56634]'
                          }`}
                        >
                          · {seasonLabel}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Main Floating Action Bar */}
          <div className="pointer-events-auto storybook-panel flex w-full items-center justify-between gap-2 rounded-2xl p-2 sm:px-3.5 sm:py-2.5">
            {/* Left: 6 Farming & Decor Tool Buttons (horizontal scroll on narrow mobile) */}
            <div className="flex flex-1 items-center gap-1.5 overflow-x-auto pb-0.5 md:pb-0">
              {tools.map((tool) => {
                const active = state.activeTool === tool.id;
                const isHighlighted = highlightTool === tool.id && !active;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onSelectTool(tool.id)}
                    className={`relative flex min-h-[48px] min-w-[60px] max-[420px]:w-[62px] max-[420px]:px-1 sm:min-w-[74px] flex-col items-center justify-center rounded-xl border px-2.5 py-1 transition-transform duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#df7b4b] bg-[#df7b4b] text-white shadow-sm -translate-y-0.5'
                        : isHighlighted
                        ? 'border-[#df7b4b] bg-[#fff5e8] text-[#46362c]'
                        : 'border-[#d7c1a3] bg-[#fdfbf4] text-[#46362c] hover:bg-[#f4ebdc]'
                    }`}
                    title={`${tool.label} (ปุ่มลัด ${tool.keyNum})`}
                  >
                    {isHighlighted && (
                      <span
                        className="pointer-events-none absolute -inset-0.5 rounded-xl border-2 border-[#df7b4b] animate-tutorial-pulse"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`dock-key hidden sm:inline absolute top-0 left-1 text-xs font-semibold tabular-nums ${
                        active ? 'text-white/80' : 'text-[#756153]'
                      }`}
                    >
                      {tool.keyNum}
                    </span>
                    <div className="flex items-center gap-1 sm:px-2">
                      {tool.icon}
                      {tool.badge && (
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            active ? 'text-white/95' : 'text-[#756153]'
                          }`}
                        >
                          {tool.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium leading-tight">
                      {tool.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right (Desktop): 4 Feature System Buttons */}
            <div className="hidden lg:flex items-center gap-1.5 shrink-0 border-l border-[#e3d2ba] pl-2.5">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('SHOP')}
                className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#d7c1a3] bg-[#f8f0df] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Store className="h-4 w-4 text-[#c97642]" />
                <span>ร้านค้า</span>
              </button>
              {state.unlockedZones===4&&(<button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('CREEK')}
                className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#d7c1a3] bg-[#f8f0df] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Store className="h-4 w-4 text-[#c97642]" />
                <span>ริมห้วย</span>
              </button>)}

              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('ORDERS')}
                className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#d7c1a3] bg-[#f8f0df] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardList className="h-4 w-4 text-[#549266]" />
                <span>ออเดอร์</span>
                {completableOrders > 0 && (
                  <span className="tabular-nums font-bold text-[#357346]">
                    ({completableOrders})
                  </span>
                )}
              </button>

              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('HYBRID')}
                className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#d7c1a3] bg-[#f8f0df] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FlaskConical className="h-4 w-4 text-[#8c64b0]" />
                <span>ผสมพันธุ์</span>
              </button>

              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('ALMANAC')}
                className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#d7c1a3] bg-[#f8f0df] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#c8922f]" />
                <span>สมุดภาพ</span>
                <span className="tabular-nums text-xs text-[#756153]">
                  {discoveredCount}/{CROPS.length}
                </span>
                {unclaimedMilestones > 0 && (
                  <span className="text-xs font-bold text-[#df7b4b]">★</span>
                )}
              </button>
            </div>

            {/* Right (Mobile & Tablet): Compact "เมนู" button opening Bottom Sheet */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={mobileMenuOpen}
              className="relative flex lg:hidden min-h-[48px] min-w-[68px] items-center justify-center gap-1.5 rounded-xl bg-[#549266] px-3 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#437c54] whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="เปิดเมนูระบบสวน"
            >
              <Menu className="h-4 w-4 shrink-0" />
              <span>เมนู</span>
              {hasMenuAlert && (
                <span
                  className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-white bg-[#df7b4b]"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet for the 4 Feature Systems */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#3a2d24]/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="เมนูสวนผักลูน่า"
            className="storybook-panel animate-modal w-full max-w-lg rounded-t-3xl border-b-0 p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e5d5be] pb-3">
              <h3 className="font-story text-lg font-bold text-[#46362c]">
                เมนูสวนผักลูน่า
              </h3>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] text-[#5e4a3d] cursor-pointer"
                aria-label="ปิดเมนู"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('SHOP')}
                className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[#d7c1a3] bg-[#faf4e8] px-4 py-3 text-left text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] cursor-pointer"
              >
                <Store className="h-5 w-5 text-[#c97642] shrink-0" />
                <span>ร้านค้าและยุ้งฉาง</span>
              </button>
              {state.unlockedZones===4&&(<button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('CREEK')}
                className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[#d7c1a3] bg-[#faf4e8] px-4 py-3 text-left text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] cursor-pointer"
              >
                <Store className="h-5 w-5 text-[#c97642] shrink-0" />
                <span>ริมห้วย</span>
              </button>)}

              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('ORDERS')}
                className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[#d7c1a3] bg-[#faf4e8] px-4 py-3 text-left text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] cursor-pointer"
              >
                <ClipboardList className="h-5 w-5 text-[#549266] shrink-0" />
                <div>
                  <div>ออเดอร์ลูกค้า</div>
                  {completableOrders > 0 && (
                    <div className="text-xs text-[#357346]">
                      พร้อมส่ง {completableOrders} ใบ
                    </div>
                  )}
                </div>
              </button>

              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('HYBRID')}
                className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[#d7c1a3] bg-[#faf4e8] px-4 py-3 text-left text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] cursor-pointer"
              >
                <FlaskConical className="h-5 w-5 text-[#8c64b0] shrink-0" />
                <span>ผสมพันธุ์ผัก</span>
              </button>

              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openFeature('ALMANAC')}
                className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[#d7c1a3] bg-[#faf4e8] px-4 py-3 text-left text-sm font-semibold text-[#46362c] hover:bg-[#efe2c8] cursor-pointer"
              >
                <BookOpen className="h-5 w-5 text-[#c8922f] shrink-0" />
                <div>
                  <div>สมุดภาพ ({discoveredCount}/{CROPS.length})</div>
                  {unclaimedMilestones > 0 && (
                    <div className="text-xs text-[#df7b4b]">มีรางวัลให้รับ!</div>
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
