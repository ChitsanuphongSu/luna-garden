import { useState } from 'react';
import { downloadSave, parseSave, type Saves } from '../game/storage';
import type { GameState } from '../game/types';

const style = 'rounded-xl bg-[#f3e7d5] min-h-11 px-4 text-sm font-semibold text-[#543b2a] hover:bg-[#ead5b7] cursor-pointer';
const describe = (s: GameState) => `วันที่ ${s.day} · ${s.coins.toLocaleString('th-TH')} เหรียญ`;

export function SavePanel({ library, restore }: {
  library: Saves;
  restore: (state: GameState) => string | null;
}) {
  const [preview, setPreview] = useState<GameState>();
  const [message, setMessage] = useState('');
  const { status, raw, copies, damagedRaw } = library;
  const locked = status === 'future';
  const warning = status === 'future' ? 'เซฟนี้สร้างด้วยเกมรุ่นใหม่กว่า โปรดเปิดด้วยรุ่นที่รองรับ'
    : status === 'invalid' ? 'อ่านเซฟหลักไม่ได้ เลือกสำเนาหรือนำเข้าไฟล์เพื่อกู้สวน'
    : status === 'blocked' ? 'เล่นแบบชั่วคราว • บันทึกลงเครื่องไม่ได้ ส่งออกเซฟก่อนปิดหรือโหลดหน้าใหม่' : '';
  return <details open={!!warning || copies.some(copy => copy.key === 'recovery')} className="mt-4 border-t border-[#ddccb5] pt-3 text-sm text-[#554537]">
    <summary className="cursor-pointer font-semibold py-2">จัดการเซฟและสำเนาสำรอง</summary>
    {warning && <p role="alert" className="my-3 text-[#974029]">{warning}</p>}
    <div className="flex flex-wrap justify-center gap-2 mt-2">
      {raw !== undefined && <button className={style} onClick={() => downloadSave(raw)}>
        {status === 'ok' || status === 'blocked' ? 'ดาวน์โหลดเซฟ' : 'ดาวน์โหลดไฟล์เดิม'}
      </button>}
      {damagedRaw !== undefined && <button className={style}
        onClick={() => downloadSave(damagedRaw, 'luna-garden-damaged')}>
        ดาวน์โหลดสำเนาเซฟที่เสียหาย
      </button>}
      {!locked && <label className={style + ' inline-flex items-center focus-within:ring-2'}>
        นำเข้า JSON
        <input className="sr-only" type="file" accept=".json,application/json" onChange={async e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          setPreview(undefined);
          setMessage('');
          try {
            if (file.size > 2_000_000) throw Error();
            const result = parseSave(await file.text());
            if (result.status === 'ok') setPreview(result.state);
            else setMessage(result.status === 'future' ? 'ไฟล์นี้มาจากเกมรุ่นใหม่กว่า' : 'ไฟล์เซฟไม่สมบูรณ์');
          } catch { setMessage('อ่านไฟล์ไม่ได้ หรือไฟล์ใหญ่กว่า 2 MB'); }
        }}/>
      </label>}
    </div>
    {copies.map(({key,state}) => <button key={key} className={style + ' mt-2 w-full'}
      onClick={() => { setPreview(state); setMessage(''); }}>
      {key === 'recovery' ? 'โหลดสวนเดิมก่อนรีเซ็ต' : key.endsWith('backup') ? 'ก่อนเปลี่ยนสวน' : key.endsWith('previous') ? 'สำเนารายวัน' :
        key.endsWith('v2') ? 'สำเนา v2' : 'สำเนา v1'} · {describe(state)}
    </button>)}
    {preview && <div className="mt-3 rounded-xl bg-[#f5eddf] p-3">
      <p>สวนที่จะใช้ · {describe(preview)}</p>
      <p className="text-xs my-2">{status === 'blocked' ? 'ส่งออกสวนเดิมก่อนแทนที่' : 'ระบบจะสำรองข้อมูลเดิมก่อนแทนที่'}</p>
      <button className="rounded-xl min-h-11 px-4 bg-[#40694e] text-white" onClick={() => {
        const error = restore(preview);
        if (error) setMessage(error);
        else {
          setPreview(undefined);
          setMessage(status === 'blocked' ? 'เปิดสวนชั่วคราวแล้ว' : 'บันทึกสวนแล้ว');
        }
      }}>ยืนยันใช้สวนนี้</button>
      <button className={style} onClick={() => { setPreview(undefined); setMessage(''); }}>ยกเลิก</button>
    </div>}
    {message && <p className="mt-2 text-[#974029]" role="alert">{message}</p>}
  </details>;
}
