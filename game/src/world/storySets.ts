import {Batch,bloom,glow,lantern} from './models';

export function backdrop(b:Batch,venue:string,night:boolean){
  const wood='#915233',gold='#f5ae42',ivory='#ffe9c6';
  if(venue==='plaza'){
    b.add('tube',ivory,0,.37,-2.52,4,.64,2.6);
    b.add('tube','#5bceda',0,.72,-2.52,3.7,.16,2.34);
    b.add('tube',gold,0,1,-2.52,.36,.77,.36);
    b.add('crescent',gold,0,1.55,-2.52,.8,.8,.9,.37,0,0,glow);
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=side*(1.4+i*.7);
      b.add('tube',wood,x,.83,-2,.08,1.66,.08);
      lantern(b,x,1.66,-2,night);
    }
    return;
  }
  if(venue==='saithan'){
    b.add('block','#6ed2dc',0,.028,-1.75,13,.06,2.5);
    for(let i=-7;i<=7;i++)b.add('soft','#bc7646',i*.58,.01,.5,.55,.09,3.1);
    for(const x of [-3,-2,2,3])b.add('tube',wood,x,.53,-1,.15,1.1,.15);
    b.add('soft',wood,0,.93,-1,7,.12,.12);
    return;
  }
  if(['garden','rose','ton','ruang'].includes(venue)){
    for(const side of [-1,1]){
      const x=side*2.66;
      if(venue==='ruang'){
        for(let i=0;i<4;i++)b.add('soft',i%2?gold:ivory,x,.22+i*.32,-.78,1.08,.31,.76);
        b.add('ball','#573544',x,.48,-.36,.25,.22,.08);
      }else if(venue!=='garden'){
        b.add('soft',wood,x,.47,-.54,1.48,.16,.82);
        for(const d of [-.44,0,.44]){
          b.add('pot','#d97c49',x+d,.67,-.54,.38,.37,.38);
          b.add('tube','#508652',x+d,.99,-.54,.07,.49,.07);
          bloom(b,x+d,1.18+d*.29,-.54,venue==='rose'?'#ff85a7':gold,.22);
        }
      }
    }
    return;
  }
  b.add('block',venue==='door'?'#805054':'#fbd595',0,1.2,-2.3,12,5,.28);
  b.add('block','#c78352',0,0,0,12,.02,6);
  for(let i=-6;i<=6;i++)b.add('soft','#b1673f',i,.2,-2.1,.96,.85,.2);
  if(venue==='door'){
    b.add('soft',wood,0,1,-1.85,2.26,2.82,.4);
    b.add('soft','#ffe08a',1.07,1,-1.58,.16,2.78,.1,0,0,0,glow);
    b.add('ball',gold,.77,1,-1.55,.18,.18,.18);
    for(const side of [-1,1])lantern(b,side*1.66,1.53,-1.65,true);
    return;
  }
  b.add('soft',wood,0,1.37,-2,2.56,1.55,.15);
  for(const x of [-.58,.58])for(const y of [1.08,1.75])b.add('soft',night?'#524789':'#88dce7',x,y,-1.88,1.1,.59,.13);
  for(const x of [-2.38,2.38]){
    b.add('soft',wood,x,.5,-1.39,2.22,1,.98);
    if(venue==='win'){
      b.add('tube','#844325',x,1.17,-1.89,1.55,.25,1.55,0,Math.PI/2);
      for(let i=0;i<4;i++)b.add('soft','#e3ab5d',x,1.17,-1.7,1.39,.095,.09,i*Math.PI/4);
      b.add('ball',gold,x,1.17,-1.63,.32,.32,.32);
      b.add('round',ivory,x+.44,1.17,-.86,.62,.53,.54);
    }else if(venue==='muang'){
      b.add('pot','#cc5837',x,1.27,-1.32,1.11,.55,.9);
      b.add('tube',gold,x,1.55,-1.32,.99,.11,.87);
      b.add('tube',wood,x+.28,1.69,-1.32,.07,.77,.07,-.6);
    }else for(let i=-1;i<=1;i++){
      const px=x+.51*i;
      if(venue==='may'){
        for(const y of [1.03,1.55])b.add('tube',ivory,px,y,-1.34,.46,.08,.46);
        b.add('tube',['#df6077','#408a84',gold][i+1],px,1.29,-1.34,.39,.49,.39);
      }else{
        b.add('soft',ivory,px,1.3,-1.36,.46,.66,.24);
        bloom(b,px,1.3,-1.2,i?gold:'#e75779',.15);
      }
    }
  }
}
