import { useEffect, useRef } from 'react';
import { downloadSave, parseSave } from '../game/storage';
import type { Cloud } from '../game/useCloud';

const button = 'min-h-11 rounded-xl px-3 py-2 font-semibold cursor-pointer disabled:opacity-60 ';
const primary = button + 'bg-[#386448] hover:bg-[#30553d] text-white';
const secondary = button + 'bg-white border border-[#d7c1a3] text-[#59402e]';

export function Account({cloud}: {cloud: Cloud}) {
  if (!cloud.enabled) return <p className="mt-3 text-sm text-[#604c38]">โหมดผู้เยี่ยมชม · ยังไม่ได้เชื่อมคลาวด์</p>;
  return <section data-account aria-label="บัญชีผู้เล่น" className="mt-3 rounded-2xl bg-[#f7f2e6] border border-[#decfb5] p-3 text-sm text-center text-[#503c30] space-y-2 [overflow-wrap:anywhere]">
    {cloud.account ? <>
      <bdi className="font-semibold">{cloud.account}</bdi>
      <p role="status">{cloud.view.message}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button className={primary} onClick={cloud.sync}>ซิงก์ตอนนี้</button>
        <button className={secondary} onClick={cloud.authenticate}>ออกจากระบบ</button>
      </div>
    </> : <>
      <p>สำรองสวนขึ้นคลาวด์ เล่นข้ามเครื่องได้</p>
      <button disabled={!cloud.ready} className={primary} onClick={cloud.authenticate}>เข้าสู่ระบบด้วย Google</button>
    </>}
    {cloud.error && <p role="alert">{cloud.error}</p>}
  </section>;
}

export function Conflict({cloud}: {cloud: Cloud}) {
  const ref = useRef<HTMLDialogElement>(null);
  const pair = cloud.view.conflict;
  const open = !!pair;
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);
  if (!pair) return null;
  return <dialog ref={ref} aria-labelledby="choose-save" onCancel={e => e.preventDefault()}
    className="m-auto w-[94vw] max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl p-4 text-center text-sm text-[#503c30] bg-[#fffcf4] backdrop:bg-black/50">
    <h2 className="font-bold text-lg" id="choose-save">พบเซฟต่างกัน เลือกสวนที่จะใช้</h2>
    <p className="[overflow-wrap:anywhere]">{cloud.account}</p>
    <p>เซฟที่เลือกจะแทนที่อีกฝั่ง สำรองไว้ก่อนได้</p>
    {(['cloud', 'local'] as const).map(side => {
      const remote = side === 'cloud';
      const raw = remote ? pair.remote.raw : pair.local;
      const parsed = parseSave(raw);
      if (parsed.status !== 'ok') return null;
      const label = remote ? 'คลาวด์' : 'ในเครื่อง';
      return <section key={side} className="my-3 rounded-2xl bg-[#f5eddf] p-3">
        <h3 className="font-bold">{label} · วันที่ {parsed.state.day} · {parsed.state.coins.toLocaleString('th-TH')} เหรียญ</h3>
        {remote && <p>อัปเดต {new Date(pair.remote.updatedAt).toLocaleString('th-TH')}</p>}
        <div className="mt-2 grid gap-2">
          <button className={secondary} aria-label={'ดาวน์โหลดเซฟสำรอง (.json) ' + label}
            onClick={() => downloadSave(raw, 'luna-garden-' + side)}>ดาวน์โหลดเซฟสำรอง (.json)</button>
          <button className={primary} onClick={() => cloud.choose(side)}>
            {remote ? 'ใช้เซฟจากคลาวด์' : 'ใช้เซฟในเครื่องแล้วอัปขึ้นคลาวด์'}
          </button>
        </div>
      </section>;
    })}
    <button className={secondary} onClick={cloud.authenticate}>ออกจากระบบ</button>
    {cloud.error && <p role="alert">{cloud.error}</p>}
  </dialog>;
}
