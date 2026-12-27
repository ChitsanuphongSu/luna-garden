import React from 'react';
import {
  ClipboardCheck,
  Coins,
  Gift,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Sun,
} from 'lucide-react';
import { SEASON_INFO, WEATHER_INFO } from '../game/data';
import { DaySummaryReport } from '../game/types';
import { ModalShell } from './ModalShell';
import { WeatherIcon } from './StorybookArt';

interface DaySummaryModalProps {
  nextGoal?:string;
  summary: DaySummaryReport;
  onWakeUp: () => void;
}

export const DaySummaryModal: React.FC<DaySummaryModalProps> = ({
  summary,
  nextGoal,onWakeUp,
}) => {
  const newSeasonInfo = SEASON_INFO[summary.newSeason];
  const newWeatherInfo = WEATHER_INFO[summary.newWeather];
  const tomorrowWeatherInfo = WEATHER_INFO[summary.nextTomorrowWeather];
  const unlockNotes = summary.unlockNotes ?? [];

  return (
    <ModalShell
      onClose={onWakeUp}
      closeOnBackdrop={false}
      closeOnEsc={false}
      ariaLabelledBy="day-summary-title"
      maxWidthClass="max-w-lg"
      backdropClassName="bg-[#2e2636]/65 p-0 sm:p-4 backdrop-blur-[3px]"
      panelClassName="notebook-paper max-h-[100dvh] sm:max-h-[90vh] rounded-none sm:rounded-3xl"
    >
      <div className="relative flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-7">
        {/* Curled Storybook Page Corner Accent */}
        <div
          className="pointer-events-none absolute top-0 right-0 h-10 w-10 overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-10 w-10"
            style={{
              background:
                'linear-gradient(225deg, #e5d4b7 0%, #f1e5cd 48%, #c9b08b 50%, rgba(253,249,236,0) 52%)',
            }}
          />
        </div>

        {/* Diary Header */}
        <div className="text-center pl-4 sm:pl-5">
          <div className="mx-auto mb-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fdf1cf] border border-[#e6cf98] shadow-xs">
            <Sun className="h-6 w-6 text-[#d18a1d]" />
          </div>

          <p className="font-story text-xs font-bold text-[#755e4d]">
            สมุดบันทึกสวนผักลูน่า · จบวันที่ {summary.completedDay}
          </p>
          <h2
            id="day-summary-title"
            className="font-story mt-0.5 text-2xl sm:text-3xl font-bold text-[#46362c]"
          >
            อรุณสวัสดิ์ วันที่ {summary.newDay}!
          </h2>
        </div>

        {/* Season Change Announcement */}
        {summary.seasonChanged && (
          <div className="mt-4 ml-4 sm:ml-5 rounded-2xl border border-[#d6c2e8] bg-[#f7f1fc]/95 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#5f3b85] text-center">
            เข้าสู่ {newSeasonInfo.nameTh} แล้ว! — {newSeasonInfo.descTh}
          </div>
        )}

        {/* Today's Weather + Tomorrow Forecast */}
        <div className="mt-4 ml-4 sm:ml-5 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4]/92 p-4 text-left space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-story text-sm font-bold text-[#46362c]">
              <WeatherIcon weather={summary.newWeather} size={22} />
              <span>อากาศวันนี้: {newWeatherInfo.nameTh}</span>
            </span>
            <span className="text-xs font-medium text-[#6b5749]">
              พรุ่งนี้: {tomorrowWeatherInfo.nameTh}
            </span>
          </div>
          <p className="text-xs text-[#5d4a3d] leading-relaxed">
            {summary.weatherNote}
          </p>
        </div>

        {/* Day's Journal Metrics: Coins, Harvested, Orders, Grew, Matured */}
        <div className="mt-4 ml-4 sm:ml-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4]/92 p-2.5">
            <Coins className="mx-auto h-4 w-4 text-[#c88f24]" />
            <div className="mt-1 text-base sm:text-lg font-bold tabular-nums text-[#46362c]">
              +{summary.coinsEarnedToday}
            </div>
            <div className="text-xs text-[#665345]">รายได้วันนี้</div>
          </div>
          <div className="rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4]/92 p-2.5">
            <ShoppingBasket className="mx-auto h-4 w-4 text-[#549266]" />
            <div className="mt-1 text-base sm:text-lg font-bold tabular-nums text-[#46362c]">
              {summary.harvestedCountToday ?? 0}
            </div>
            <div className="text-xs text-[#665345]">ผักที่เก็บเกี่ยว</div>
          </div>
          <div className="rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4]/92 p-2.5">
            <ClipboardCheck className="mx-auto h-4 w-4 text-[#8c64b0]" />
            <div className="mt-1 text-base sm:text-lg font-bold tabular-nums text-[#46362c]">
              {summary.ordersCompletedToday}
            </div>
            <div className="text-xs text-[#665345]">ออเดอร์สำเร็จ</div>
          </div>
        </div>

        {!!summary.businessNotes?.length&&<section className="mt-3 ml-4 rounded-2xl border border-[#dfbf85] bg-[#fff2cd] p-3 text-sm text-[#63412d]">
          <strong>บัญชีสวนริมห้วย</strong>
          {summary.businessNotes.map((line,i)=><p className="mt-1" key={i}>{line}</p>)}
        </section>}
        {/* Overnight Crop Growth Row */}
        <div className="mt-2.5 ml-4 sm:ml-5 grid grid-cols-2 gap-2 text-center">
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4]/92 px-3 py-2.5">
            <Sprout className="h-4 w-4 text-[#549266] shrink-0" />
            <span className="text-xs text-[#5d4a3d]">
              แปลงที่โตขึ้น{' '}
              <strong className="tabular-nums text-sm text-[#46362c]">
                {summary.cropsGrewCount}
              </strong>{' '}
              แปลง
            </span>
          </div>
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4]/92 px-3 py-2.5">
            <Sparkles className="h-4 w-4 text-[#df7b4b] shrink-0" />
            <span className="text-xs text-[#5d4a3d]">
              สุกพร้อมเก็บใหม่{' '}
              <strong className="tabular-nums text-sm text-[#46362c]">
                {summary.cropsMaturedCount}
              </strong>{' '}
              แปลง
            </span>
          </div>
        </div>

        {/* Pet Morning Notes */}
        {summary.petNotes.length > 0 && (
          <div className="mt-4 ml-4 sm:ml-5 rounded-2xl border border-[#cde0c5] bg-[#f3faf0]/95 p-3.5 text-left space-y-1">
            <div className="font-story text-xs font-bold text-[#356340]">
              บันทึกจากน้องสัตว์เลี้ยง
            </div>
            {summary.petNotes.map((note, idx) => (
              <p key={idx} className="text-xs text-[#375f40] leading-relaxed">
                • {note}
              </p>
            ))}
          </div>
        )}

        {/* Unlock & Milestone Notes */}
        {unlockNotes.length > 0 && (
          <div className="mt-3 ml-4 sm:ml-5 rounded-2xl border border-[#e8cf9d] bg-[#fff9eb]/95 p-3.5 text-left space-y-1">
            <div className="inline-flex items-center gap-1.5 font-story text-xs font-bold text-[#945e16]">
              <Gift className="h-3.5 w-3.5 shrink-0" />
              <span>ข่าวดีประจำเช้านี้</span>
            </div>
            {unlockNotes.map((note, idx) => (
              <p key={idx} className="text-xs text-[#694a1c] leading-relaxed">
                • {note}
              </p>
            ))}
          </div>
        )}

        <div className="mt-6 pl-4 sm:pl-5">
          {nextGoal && <p className="mb-2 text-sm text-green-900">โมจิ · เมื่อตื่นมา {nextGoal}</p>}
          <button
            type="button"
            data-modal-initial-focus
            onClick={onWakeUp}
            className="min-h-[48px] w-full rounded-2xl bg-[#549266] px-6 py-3.5 text-sm sm:text-base font-semibold text-white shadow-sm hover:bg-[#437c54] transition-colors cursor-pointer"
          >
            ตื่นรับเช้าวันใหม่ (พลังงานเต็มแล้ว!)
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
