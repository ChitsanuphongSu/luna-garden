import { InstallApp } from './PwaControls';
import {Account} from './Account';
import type {Cloud} from '../game/useCloud';
import {HYBRID_CROPS} from '../game/data';
import {changeOptions,levels,usePreferences,useReducedMotion,type Level} from '../game/preferences';
import React, { useState } from 'react';
import { BookOpen, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { GAME_ECONOMY } from '../game/data';
import { ModalShell } from './ModalShell';

interface SettingsModalProps {
  cloud: Cloud;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onReplayTutorial?: (step:import('../game/lessons').Step) => void;
  onExport: () => void;
  onWardrobe: () => void;
  onResetGame: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  cloud,
  soundEnabled,
  onToggleSound,
  onReplayTutorial,
  onExport, onResetGame, onWardrobe,
  onClose,
}) => {
  const [chapter,chapterSet]=useState<import('../game/lessons').Step>('harvest');
  const prefs=usePreferences();
  const reduced=useReducedMotion();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <ModalShell
      onClose={onClose}
      ariaLabelledBy="settings-modal-title"
      maxWidthClass="max-w-lg"
      backdropClassName="p-0 sm:p-4 bg-[#3a2d24]/45"
      panelClassName="h-dvh max-h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-3xl"
    >
      <div className="flex items-center justify-between border-b border-[#e5d5be] bg-[#f8f0e0] px-5 py-4">
        <h2
          id="settings-modal-title"
          className="font-story text-xl font-bold text-[#46362c]"
        >
          คู่มือคนสวนและการตั้งค่า
        </h2>
        <button
          type="button"
          data-modal-close
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7c1a3] bg-[#fdfbf4] text-[#5e4a3d] hover:bg-[#efe3ce] cursor-pointer shrink-0"
          aria-label="ปิดหน้าต่างตั้งค่า"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4 text-sm text-[#5a473b]">
        <InstallApp/>
        <Account cloud={cloud}/>
        <button onClick={onWardrobe} className="w-full rounded-2xl bg-[#557c48] text-white p-3 font-bold cursor-pointer">ตู้เสื้อผ้า · แต่งตัวฟรี</button>
        <section className="rounded-2xl border border-[#e3d2ba] bg-[#faf4e8] p-4 space-y-3">
          <label className="flex items-center justify-between font-bold">จอยเดินในสวน 3D
            <select className="rounded-xl bg-white p-2" value={prefs.stick}
              onChange={e=>changeOptions({stick:e.target.value as typeof prefs.stick})}>
              <option value="auto">อัตโนมัติ</option><option value="on">แสดงเสมอ</option><option value="off">ซ่อน</option>
            </select>
          </label>
          <label className="flex gap-2 items-center min-h-12"><input type="checkbox" checked={prefs.swap}
            onChange={e=>changeOptions({swap:e.target.checked})}/>สลับจอยไปมือขวา</label>
          <p>เดินด้วย WASD หรือปุ่มลูกศร · กด E เพื่อทำงานตรงกรอบสีทอง หรือแตะแปลงเพื่อเดินไปทำงาน</p>
          <label className="flex items-center justify-between font-bold">ภาพสวน 3D
            <select className="rounded-xl bg-white p-2" value={prefs.quality}
              onChange={e=>changeOptions({quality:e.target.value as Level})}>
              {levels.map((v,i)=><option key={v} value={v}>{['อัตโนมัติ','ต่ำ','กลาง','สูง'][i]}</option>)}
            </select>
          </label>
          <label className="flex gap-2 items-center min-h-12">
            <input type="checkbox" role="switch" checked={prefs.reduceMotion}
              onChange={e=>changeOptions({reduceMotion:e.target.checked})}/>
            ลดการเคลื่อนไหว
          </label>
          {reduced && !prefs.reduceMotion && <p>อุปกรณ์เปิดลดการเคลื่อนไหวอยู่ เกมจึงลดตามระบบ</p>}
          {(['music','ambient','effects'] as const).map((k,i)=>
            <label key={k} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2">
              {['ดนตรีสวน','บรรยากาศ','กิจกรรม'][i]}
              <input className="w-full accent-[#49866a]" type="range" min="0" max="100"
                value={prefs[k]} onChange={e=>changeOptions({[k]:Number(e.target.value)})}/>
              <span>{prefs[k]}%</span>
            </label>)}
          {!soundEnabled && <p>ปิดเสียงหลักอยู่</p>}
        </section>
        <div className="space-y-2 rounded-2xl border border-[#e3d2ba] bg-[#faf4e8] p-4 text-xs sm:text-sm leading-relaxed">
          <h3 className="font-story text-base font-bold text-[#46362c]">
            วิธีดูแลสวนผักลูน่า
          </h3>
          <p>
            1. ใช้ <strong>จอบ (1)</strong> พรวนดิน เลือก <strong>ปลูกเมล็ด (2)</strong> และใช้{' '}
            <strong>บัวรดน้ำ (3)</strong> ให้ชุ่มชื้นทุกวัน (ผักนอกฤดูปลูกได้ แต่เมล็ดราคา ×{GAME_ECONOMY.offSeasonSeedMultiplier} และโตช้าลง +1 วัน)
          </p>
          <p>
            2. แตะสภาพอากาศบนแถบด้านบนเพื่อจำลองแสงและเสียงทุกพื้นที่จนขึ้นวันใหม่ การจำลองไม่มีผลต่อการรดน้ำหรือกิจวัตรชาวบ้าน<br/>เมื่อทำสวนเสร็จหรือค่ำแล้ว กด <strong>เข้านอนข้ามวัน</strong> (หรือคลิกกระท่อมลูน่า) ผักที่รดน้ำไว้จะโตขึ้นในเช้าวันใหม่ วันฝนตกดินจะชุ่มน้ำอัตโนมัติ!
          </p>
          <p>
            3. ส่งผักตาม <strong>ออเดอร์ชาวบ้าน</strong> เพื่อรับโบนัส หรือนำผักพื้นฐาน 2 ชนิดเข้า{' '}
            <strong>เรือนกระจกผสมพันธุ์</strong> เพื่อไขปริศนาหาผักหายาก {HYBRID_CROPS.length} ชนิดลง <strong>สมุดภาพ</strong> รับรางวัลใหญ่
          </p>
          <p>
            4. อัปเกรดอุปกรณ์ในร้านค้า (บัวรดน้ำระดับ 3 รดฟรีไม่เสียพลังงานทุกครั้งที่ 3!) คลิกลูบหัวน้องสัตว์เลี้ยงวันละครั้ง และใช้ปุ่มลัด{' '}
            <strong className="tabular-nums">1–5</strong> สลับเครื่องมือ หรือ <strong>Esc</strong> เพื่อปิดหน้าต่าง
          </p>
          <p>
            5. เปิด <strong>กล่องของขวัญ</strong> รับของและแสตมป์ตามวันจริงเวลาไทย ไม่ต้องเล่นติดต่อกัน สัตว์แต่ละตัวรับหัวใจและช่วยแปลงที่มีงานให้ทำได้วันละครั้งในเกม
          </p>
          <p>
            6. ซื้อหรือแลกของแต่งเข้าคลัง กด <strong>ตกแต่ง (6)</strong> เลือกชิ้นงานและตำแหน่ง กดวางตรงนี้แล้วบันทึกผัง โบนัสทำงานเมื่อวางในสวน
          </p>
        </div>

        {/* Sound setting */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4] px-4 py-3">
          <div>
            <div className="font-semibold text-[#46362c]">เสียงประกอบน่ารักๆ</div>
            <div className="text-xs text-[#665345]">
              เสียงรดน้ำ เก็บเกี่ยว น้องสัตว์เลี้ยง และเสียงค้นพบพันธุ์ใหม่
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer ${
              soundEnabled
                ? 'bg-[#549266] text-white'
                : 'border border-[#d7c1a3] bg-[#f5ecdc] text-[#5e4a3d]'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span>{soundEnabled ? 'เปิดอยู่' : 'ปิดอยู่'}</span>
          </button>
        </div>

        {/* Replay Day-1 Tutorial */}
        {onReplayTutorial && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e3d2ba] bg-[#fdfbf4] px-4 py-3">
            <div>
              <div className="font-semibold text-[#46362c]">คำแนะนำเริ่มต้นจากน้องโมจิ</div>
              <div className="text-xs text-[#665345]">
                <select aria-label="เลือกบทเรียน" value={chapter} onChange={e=>chapterSet(e.target.value as typeof chapter)} className="mt-2 p-2 rounded-lg bg-white">
                  <option value="harvest">เริ่มจากสวน</option><option value="sell">ขายผัก</option><option value="breed">ผสมพันธุ์</option>
                </select><p>ฝึกซ้ำในสวนเดิมตามของที่มี</p>
              </div>
            </div>
            <button
              type="button"
              onClick={()=>onReplayTutorial(chapter)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#d7c1a3] bg-[#faf4e8] px-3.5 py-2 text-xs font-semibold text-[#46362c] hover:bg-[#efe3ce] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[#549266]" />
              <span>เปิดคำแนะนำ</span>
            </button>
          </div>
        )}

        <button className="w-full rounded-xl bg-[#416b51] text-white min-h-11" onClick={onExport}>
          ดาวน์โหลดเซฟสวนนี้ (.json)
        </button>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ecc9be] bg-[#fdf5f2] px-4 py-3">
          <div>
            <div className="font-semibold text-[#8c4028]">เริ่มสวนผักลูน่าใหม่ทั้งหมด</div>
            <div className="text-xs text-[#804838]">
              สำรองสวนนี้ไว้ก่อนเริ่มวันที่ 1 กู้คืนได้จากหน้าปก
            </div>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#df9f89] bg-white px-4 py-2 text-xs font-semibold text-[#a84525] hover:bg-[#fceae4] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>เริ่มใหม่</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onResetGame}
                className="min-h-[44px] rounded-xl bg-[#d65d3b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#be4d2d] cursor-pointer"
              >
                ยืนยันเริ่มใหม่
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-xl border border-[#d7c1a3] bg-white px-3.5 py-2 text-xs font-medium text-[#5e4a3d] cursor-pointer"
              >
                ยกเลิก
              </button>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};
