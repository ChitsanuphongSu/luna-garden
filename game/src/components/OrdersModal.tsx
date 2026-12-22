import {JobBoard} from './JobBoard';
import {patron} from '../game/village';
import {residents} from '../game/residents';
import React from 'react';
import { CheckCircle2, Coins, RefreshCw, Sparkles, X } from 'lucide-react';
import { CROP_MAP, GAME_ECONOMY } from '../game/data';
import { getTotalHarvestedOfCrop } from '../game/engine';
import { GameState } from '../game/types';
import { ModalShell } from './ModalShell';
import { CropIllustration, CustomerAvatar } from './StorybookArt';

interface OrdersModalProps {
  job:import('../game/lessons').JobHandler;
  state: GameState;
  onClose: () => void;
  onDeliverOrder: (orderId: string) => void;
  onRefreshOrder: (orderId: string) => void;
}

export const OrdersModal: React.FC<OrdersModalProps> = ({
  state,
  onClose,
  onDeliverOrder,
  job,onRefreshOrder,
}) => {
  const hasFenceBonus = state.placedDecors.includes('white_fence');

  return (
    <ModalShell
      onClose={onClose}
      ariaLabelledBy="orders-modal-title"
      maxWidthClass="max-w-3xl"
      backdropClassName="p-0 sm:p-5 bg-[#3a2d24]/45"
      panelClassName="h-dvh max-h-[100dvh] sm:h-auto sm:max-h-[88vh] rounded-none sm:rounded-3xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-[#e5d5be] bg-[#f8f0e0] px-5 py-4">
        <div>
          <h2
            id="orders-modal-title"
            className="font-story text-xl font-bold text-[#46362c]"
          >
            กระดานออเดอร์ชาวบ้าน
          </h2>
          <p className="text-xs sm:text-sm text-[#665345]">
            ส่งผักตามคำขอของเพื่อนบ้านเพื่อรับเหรียญโบนัสและของแถม · ส่งสำเร็จแล้ว{' '}
            <span className="tabular-nums font-semibold text-[#46362c]">
              {state.ordersCompletedTotal}
            </span>{' '}
            ออเดอร์
          </p>
        </div>
        <button
          type="button"
          data-modal-close
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] text-[#5e4a3d] hover:bg-[#efe3ce] cursor-pointer shrink-0"
          aria-label="ปิดกระดานออเดอร์"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Orders List */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        <JobBoard state={state} job={job}/>
        {state.orders.map((order) => {
          const canFulfill = order.items.every(
            (it) => getTotalHarvestedOfCrop(state.harvested, it.cropId) >= it.count
          );
          const finalCoins = hasFenceBonus
            ? Math.round(order.rewardCoins * (1 + GAME_ECONOMY.whiteFenceOrderBonus))
            : order.rewardCoins;
          const bonusSeed = order.rewardSeedId
            ? CROP_MAP[order.rewardSeedId]
            : null;

          return (
            <div
              key={order.id}
              className={`rounded-2xl border p-4 transition-colors ${
                canFulfill
                  ? 'border-[#7bb389] bg-[#f4fbf5]'
                  : 'border-[#e3d2ba] bg-[#fdfbf4]'
              }`}
            >
              {/* C-10: Enlarged Villager Portrait + Storybook Speech Bubble */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-[#e3d2ba] bg-[#fbf4e4]">
                    <CustomerAvatar avatarKey={order.avatarKey} size={56} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-story text-base font-bold text-[#46362c]">
                        {order.customerName} · {residents[patron(order)][0]} ฝากส่ง +5 ♥
                      </h3>
                      <span className="text-xs font-medium text-[#6b5749]">
                        · {order.customerRole}
                      </span>
                    </div>
                    <div className="relative mt-1.5 rounded-2xl rounded-tl-xs border border-[#e3d2ba] bg-[#faf4e8] px-3.5 py-2 text-xs sm:text-sm text-[#4f3e33] leading-snug">
                      {order.requestText}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={state.coins < GAME_ECONOMY.orderRefreshCost}
                  onClick={() => onRefreshOrder(order.id)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#d7c1a3] bg-[#faf4e8] px-3 py-2 text-xs font-semibold text-[#5e4a3d] hover:bg-[#efe3ce] disabled:opacity-40 whitespace-nowrap tabular-nums cursor-pointer shrink-0"
                  title={`เปลี่ยนเป็นออเดอร์ใบใหม่ (${GAME_ECONOMY.orderRefreshCost} เหรียญ)`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>เปลี่ยนออเดอร์ ({GAME_ECONOMY.orderRefreshCost})</span>
                </button>
              </div>

              {/* Required Items with explicit "ขาดอีก Y ชิ้น" vs "ครบแล้ว ✓" */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2.5 border-t border-[#ebe0cf] pt-3">
                {order.items.map((item) => {
                  const crop = CROP_MAP[item.cropId];
                  if (!crop) return null;
                  const have = getTotalHarvestedOfCrop(state.harvested, item.cropId);
                  const missing = Math.max(0, item.count - have);
                  const met = missing === 0;
                  return (
                    <div
                      key={item.cropId}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                        met
                          ? 'border-[#8bc299] bg-[#e9f7ec] text-[#285e37]'
                          : 'border-[#e2d2bc] bg-[#faf5ea] text-[#4f3e33]'
                      }`}
                    >
                      <CropIllustration cropId={crop.id} size={28} />
                      <div>
                        <div className="font-semibold">{crop.nameTh}</div>
                        <div className="tabular-nums text-xs">
                          มี {have}/{item.count} ชิ้น ·{' '}
                          {met ? (
                            <span className="font-semibold text-[#285e37]">ครบแล้ว ✓</span>
                          ) : (
                            <span className="font-semibold text-[#a85527]">
                              ขาดอีก {missing} ชิ้น
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Rewards & Deliver Button */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#5e4a3d]">
                  <span className="inline-flex items-center gap-1 font-bold text-[#a86e14] tabular-nums">
                    <Coins className="h-3.5 w-3.5 text-[#d9a03b]" />
                    +{finalCoins} เหรียญ
                    {hasFenceBonus && (
                      <span className="font-normal text-[#3f7a4f]">
                        (รวมโบนัสรั้ว +{Math.round(GAME_ECONOMY.whiteFenceOrderBonus * 100)}%)
                      </span>
                    )}
                  </span>
                  {order.rewardFertilizer > 0 && (
                    <span className="inline-flex items-center gap-1 text-[#825918]">
                      <Sparkles className="h-3.5 w-3.5" />
                      ปุ๋ยวิเศษ ×{order.rewardFertilizer}
                    </span>
                  )}
                  {bonusSeed && order.rewardSeedCount && (
                    <span className="text-[#3f7a4f]">
                      · แถมเมล็ด{bonusSeed.nameTh} ×{order.rewardSeedCount}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!canFulfill}
                  onClick={() => onDeliverOrder(order.id)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    canFulfill
                      ? 'bg-[#549266] text-white hover:bg-[#437c54] cursor-pointer'
                      : 'bg-[#ebe2d2] text-[#5e4b3d] cursor-not-allowed'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{canFulfill ? 'ส่งออเดอร์รับรางวัล' : 'ผักยังไม่ครบ'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
};
