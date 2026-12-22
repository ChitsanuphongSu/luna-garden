import React, { useState } from 'react';
import { CROPS,BASE_CROPS,HYBRID_CROPS } from '../../game/data';
import { CropIllustration } from '../StorybookArt';
import { CROP_ART } from './index';

type FilterKind = 'all' | 'base' | 'hybrid';

const SIZES = [18, 42, 58] as const;

export const CropGallery: React.FC = () => {
  const [filter, setFilter] = useState<FilterKind>('all');

  const filtered = CROPS.filter((crop) => {
    if (filter === 'base') return !crop.isHybrid;
    if (filter === 'hybrid') return crop.isHybrid;
    return true;
  });

  const goBackToGame = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('gallery');
    window.location.href = url.toString();
  };

  return (
    <div className="min-h-screen bg-[#fbf5ec] text-[#5c4738] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#e5d5bf] bg-[#fffcf7] px-5 py-4 shadow-sm">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#5c4738]">
              แกลเลอรีตรวจภาพผัก สวนผักลูน่า
            </h1>
            <p className="mt-0.5 text-sm text-[#8a6a55]">
              แสดงครบ {CROPS.length} ชนิด × 4 ระยะการเติบโต + เงาสมุดสะสม × 3 ขนาด (18 / 42 / 58px)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', `ทั้งหมด (${CROPS.length})`],
                ['base', `ผักพื้นฐาน (${BASE_CROPS.length})`],
                ['hybrid', `พันธุ์ผสมหายาก (${HYBRID_CROPS.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[40px] rounded-xl border px-3.5 text-sm font-medium transition ${
                  filter === key
                    ? 'border-[#8a6a55] bg-[#8a6a55] text-[#fffcf7]'
                    : 'border-[#dfd0bc] bg-[#faf2e6] text-[#6d5544] hover:bg-[#f2e6d5]'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={goBackToGame}
              className="min-h-[40px] rounded-xl border border-[#84b876] bg-[#95cc86] px-4 text-sm font-semibold text-[#2f4b28] hover:bg-[#86bf76]"
            >
              กลับไปเล่นเกม
            </button>
          </div>
        </header>

        {/* Silhouette comparison strip */}
        <section className="rounded-2xl border-2 border-[#e5d5bf] bg-[#fffcf7] p-5 shadow-sm">
          <h2 className="font-display text-lg font-bold text-[#5c4738]">
            ตรวจรูปทรงเงา (Silhouette Check — {CROPS.length} ชนิด)
          </h2>
          <p className="mt-0.5 text-xs text-[#8a6a55]">
            ใช้ตรวจว่าไม่มีผัก 2 ชนิดที่มีโครงร่างเหมือนกันจนแยกไม่ออก
          </p>
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-11">
            {CROPS.map((crop) => (
              <div
                key={crop.id}
                className="flex flex-col items-center gap-1 rounded-xl border border-[#ede1d0] bg-[#faf4eb] p-2 text-center"
              >
                <CropIllustration cropId={crop.id} size={46} silhouette />
                <span className="text-[11px] leading-tight text-[#7b6250]">{crop.nameTh}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Detailed 22 × 4 × 3 matrix */}
        <section className="space-y-4">
          {filtered.map((crop, index) => {
            const art = CROP_ART[crop.id];
            if (!art) return null;
            const stages = [
              { key: 'Seed', label: '0. เมล็ด', Comp: art.Seed },
              { key: 'Sprout', label: '1. ต้นอ่อน', Comp: art.Sprout },
              { key: 'Growing', label: '2. กำลังโต', Comp: art.Growing },
              { key: 'Mature', label: '3. โตเต็มวัย', Comp: art.Mature },
            ] as const;

            return (
              <article
                key={crop.id}
                className="rounded-2xl border-2 border-[#e5d5bf] bg-[#fffcf7] p-4 shadow-sm"
              >
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#f0e4d4] pb-2">
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-xs font-semibold text-[#9a7d68]">
                      #{String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="font-display text-base font-bold text-[#5c4738]">
                      {crop.nameTh}
                    </h3>
                    <code className="rounded bg-[#f4eadc] px-1.5 py-0.5 text-[11px] text-[#8a6a55]">
                      {crop.id}
                    </code>
                  </div>
                  <span className="text-xs font-medium text-[#8a6a55]">
                    {crop.isHybrid ? 'พันธุ์ผสมหายาก (ออร่า)' : 'ผักพื้นฐาน'} · โต {crop.growDays} วัน
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-5">
                  {stages.map(({ key, label, Comp }) => (
                    <div
                      key={key}
                      className="flex flex-col items-center rounded-xl border border-[#eee2d2] bg-[#faf4eb] p-3"
                    >
                      <span className="mb-2 text-xs font-semibold text-[#7b614e]">{label}</span>
                      <div className="flex items-end justify-center gap-2.5">
                        {SIZES.map((sz) => (
                          <div key={sz} className="flex flex-col items-center gap-1">
                            <div
                              className="flex items-center justify-center rounded-lg border border-[#e7d9c6] bg-[#fffdf9]"
                              style={{ width: Math.max(sz + 8, 28), height: Math.max(sz + 8, 28) }}
                            >
                              <Comp size={sz} label={`${crop.nameTh} ${label}`} />
                            </div>
                            <span className="tabular-nums text-[10px] text-[#9b806c]">{sz}px</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Silhouette column at 3 sizes */}
                  <div className="flex flex-col items-center rounded-xl border border-[#eee2d2] bg-[#f5ede1] p-3">
                    <span className="mb-2 text-xs font-semibold text-[#7b614e]">เงาสมุดสะสม</span>
                    <div className="flex items-end justify-center gap-2.5">
                      {SIZES.map((sz) => (
                        <div key={sz} className="flex flex-col items-center gap-1">
                          <div
                            className="flex items-center justify-center rounded-lg border border-[#e4d5c1] bg-[#fffdf9]"
                            style={{ width: Math.max(sz + 8, 28), height: Math.max(sz + 8, 28) }}
                          >
                            <CropIllustration cropId={crop.id} size={sz} silhouette />
                          </div>
                          <span className="tabular-nums text-[10px] text-[#9b806c]">{sz}px</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
};
