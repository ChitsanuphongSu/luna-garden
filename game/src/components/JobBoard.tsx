import {current,jobs,jobIds,count,tip,type JobHandler} from '../game/lessons';
import type {GameState} from '../game/types';
import {residents} from '../game/residents';
import type {Villager} from '../game/village';
import {CROP_MAP} from '../game/data';

export function JobBoard({state,job,owner}:{state:GameState;job:JobHandler;owner?:Villager}){
  return <>
    {!owner && state.lesson.status==='active' && <p className="coach-inline">📌 โมจิ · {tip(state).message}</p>}
    {jobIds.map(id=>{
      const entry=current(state,id),j=jobs[id];
      if(owner && (owner!==j.owner || !entry || entry.claimed))return null;
      const have=j.crop?count(state,j.crop):0;
      const amount=Math.min(j.goal,entry?.progress??0);
      const ok=amount+have>=j.goal || (id==='mill' && have>0);
      return <article className="coach-inline my-2" key={id}>
        <b>{j.title} · {residents[j.owner][0]}</b>
        <p>{j.crop?CROP_MAP[j.crop].nameTh+' ในตะกร้า '+have+' · ':''}{amount}/{j.goal} · +{j.reward} เหรียญ · สนิท +5</p>
        {entry?<>{entry.claimed?'รับรางวัลแล้ว':<>
          <small>{entry.end?'ส่งภายในวัน '+entry.end:'สะสมข้ามฤดู'} · ส่งที่ศาลาหรือกับเจ้าของงาน </small>
          <button className="coach-go disabled:opacity-50" disabled={!ok} onClick={()=>job(id,'deliver',entry.start)}>
            {id==='mill'&&amount+have<j.goal?'สมทบแครอท':'ส่งงาน'}</button></>}</>:
          <button className="coach-go" onClick={()=>job(id,'accept',state.day)}>รับงาน · {id==='mill'?'ไม่หมดอายุ':id==='daily'?'วันนี้':'7 วัน'}</button>}
      </article>
    })}
  </>
}
