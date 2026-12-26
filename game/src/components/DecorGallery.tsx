import {DECORATIONS} from '../game/data';
import {collections} from '../game/furnishings';
import {DecorSprite} from './StorybookArt';
import './gardenGifts.css';

export function DecorGallery(){
 return <main className="keepsakes catalog mx-auto max-w-6xl p-4">
  <h2>ของตกแต่งสวนผักลูน่า · {DECORATIONS.length} ชิ้น</h2>
  {collections.map((label,i)=><section key={label}>
    <h3>{label}</h3>
    <div className="grid grid-cols-3 sm:grid-cols-8 gap-2">
      {DECORATIONS.filter(d=>(d.collection??0)===i).map(d=><div key={d.id} data-art={d.id} className="grid justify-items-center rounded-2xl bg-white py-2 text-center">
       <DecorSprite decorId={d.id} size={68}/><small>{d.nameTh}</small>
      </div>)}
    </div>
  </section>)}
 </main>
}
