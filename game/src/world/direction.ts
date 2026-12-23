import type {Target} from './gardenInteraction';
export class Direction {
  pin?:Target['id'];
  use?:Target['id'];
  interrupt=false;
  x=0;
  z=0;
  keys=new Set<string>();
  pointer:number|null=null;
  knob:HTMLSpanElement|null=null;
  stop(){
    this.keys.clear();
    this.use=this.pin=undefined;
    this.pointer=null;
    this.x=this.z=0;
    if(this.knob)this.knob.style.transform='';
  }
}
