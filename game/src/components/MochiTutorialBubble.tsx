import React from 'react';
import { PetSprite } from './StorybookArt';

interface MochiTutorialBubbleProps {
  step: number;
  onSkip: () => void;
}

const TUTORIAL_STEPS: { title: string; body: string }[] = [
  {
    title: 'เก็บเกี่ยวหัวไชเท้าที่สุกแล้ว',
    body: 'คลิกแปลงหัวไชเท้าที่มีประกายวิบวับ (หรือเลือกปุ่ม 4 เก็บเกี่ยว) เพื่อเก็บผักเข้ายุ้งฉางกัน!',
  },
  {
    title: 'พรวนดินเตรียมแปลงใหม่',
    body: 'เลือกจอบ (ปุ่ม 1) แล้วคลิกบนแปลงหญ้าสีเขียวเพื่อพรวนดินให้พร้อมปลูกนะ',
  },
  {
    title: 'ปลูกเมล็ดผักลงแปลง',
    body: 'เลือกปลูกเมล็ด (ปุ่ม 2) เลือกเมล็ดจากถาดด้านล่าง แล้วคลิกลงแปลงดินที่พรวนไว้',
  },
  {
    title: 'รดน้ำให้ชุ่มฉ่ำ',
    body: 'เลือกบัวรดน้ำ (ปุ่ม 3) แล้วคลิกรดน้ำแปลงที่ปลูกไว้ ผักจะได้เติบโตในคืนนี้!',
  },
  {
    title: 'เข้านอนข้ามวัน',
    body: 'ทำสวนวันแรกครบแล้ว! กดปุ่มเข้านอนข้ามวันด้านบน (หรือคลิกกระท่อมลูน่า) เพื่อรับเช้าวันใหม่กันเถอะ',
  },
];

export const MochiTutorialBubble: React.FC<MochiTutorialBubbleProps> = ({
  step,
  onSkip,
}) => {
  const info = TUTORIAL_STEPS[step];
  if (!info) return null;

  return (
    <aside
      aria-label="คำแนะนำเริ่มต้นจากน้องโมจิ"
      className="pointer-events-none fixed inset-x-0 top-[94px] sm:top-[76px] z-30 flex justify-center px-3"
    >
      <div className="pointer-events-auto storybook-panel animate-modal flex w-full max-w-md items-center gap-3 rounded-2xl px-3.5 py-2.5 shadow-md">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#e3d2ba] bg-[#fbf4e4]">
          <PetSprite petId="mochi" size={40} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-story text-xs font-bold text-[#549266]">
              น้องโมจิแนะนำ · ขั้นที่ {step + 1}/{TUTORIAL_STEPS.length}
            </span>
            <div className="flex items-center gap-1" aria-hidden="true">
              {TUTORIAL_STEPS.map((_, idx) => (
                <span
                  key={idx}
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      idx < step
                        ? '#549266'
                        : idx === step
                        ? '#df7b4b'
                        : '#dccab3',
                  }}
                />
              ))}
            </div>
          </div>
          <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#46362c] leading-snug">
            {info.title}
          </p>
          <p className="mt-0.5 text-xs text-[#665345] leading-snug">
            {info.body}
          </p>
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="min-h-[44px] shrink-0 rounded-xl border border-[#d7c1a3] bg-[#faf4e8] px-2.5 py-1.5 text-xs font-semibold text-[#635042] hover:bg-[#efe3ce] whitespace-nowrap cursor-pointer"
        >
          ข้ามบทเรียน
        </button>
      </div>
    </aside>
  );
};
