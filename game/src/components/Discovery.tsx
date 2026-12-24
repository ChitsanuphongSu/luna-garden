import {Component,lazy,Suspense,useEffect,type ReactNode} from 'react';
import {CROP_MAP} from '../game/data';
import {CropIllustration} from './StorybookArt';
import {ModalShell} from './ModalShell';

const Study=lazy(()=>import('../world/CropStudy'));
class PreviewBoundary extends Component<{children:ReactNode;fallback:ReactNode}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?this.props.fallback:this.props.children}
}

export function Discovery({id,finish}:{id:string;finish:()=>void}){
  const crop=CROP_MAP[id];
  const legendary=crop.rarity==='legendary';
  const special=legendary||crop.rarity==='rare';
  useEffect(()=>{
    const timer=window.setTimeout(finish,legendary?5200:special?3800:2100);
    return ()=>clearTimeout(timer);
  },[finish,special,legendary]);
  if(!special)return <div role="status" data-discovery={id}
    className="pointer-events-none absolute z-[45] left-1/2 top-[28%] -translate-x-1/2 rounded-3xl bg-[#fffaef] px-5 py-2 shadow-xl flex gap-3 items-center w-max max-w-[95vw] text-[#643c32]">
    <div className="new-specimen"><CropIllustration cropId={id} size={70}/></div>
    <div>ค้นพบพันธุ์ใหม่<br/><strong>{crop.nameTh}</strong></div>
  </div>;
  const still=<div className="grid place-items-center h-[min(42dvh,340px)]"><CropIllustration cropId={id} size={160}/></div>;
  return <ModalShell ariaLabel={'ค้นพบ '+crop.nameTh} onClose={finish} zIndexClass="z-[95]" maxWidthClass="max-w-md"
    panelClassName="rounded-3xl">
    <section data-discovery={id} className="text-center overflow-y-auto text-white py-4"
      style={{background:legendary?'radial-gradient(ellipse,#99644f,#493153 57%,#251c42)':'radial-gradient(ellipse,#78578d,#342e59 72%)'}}>
      <div className="text-sm text-amber-200">✦ {legendary?'ค้นพบพันธุ์ระดับตำนาน':'ค้นพบพันธุ์หายาก'} ✦</div>
      <h2 className="text-2xl font-bold pt-1">{crop.nameTh}</h2>
      <PreviewBoundary fallback={still}><Suspense fallback={still}>
        <Study id={id} reveal={legendary?'legendary':'rare'}/>
      </Suspense></PreviewBoundary>
      <p className="text-sm mb-3">บันทึกในสมุดภาพสวนผักลูน่าแล้ว</p>
      <button onClick={finish} className="rounded-full bg-amber-100 text-[#643c32] px-6 min-h-11 font-bold">ข้ามฉากค้นพบ</button>
    </section>
  </ModalShell>;
}
