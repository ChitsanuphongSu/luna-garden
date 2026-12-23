import {fitKitchen} from './kitchen';
import {Batch,bloom,glow,lantern,woodGrain} from './models';
import {doors,type Door} from '../game/village';

const oak='#995338',walnut='#64353a',cream='#fff0bd',gold='#ffbd44',pi=Math.PI;
const fabrics=['#eb7e86','#ffd688','#74c4bb','#9081c7'];
const walls:Record<Door,string>={
  rose:'#ffced5',may:'#d4e1ff',ruang:'#ffd481',muang:'#ffdfc2',ton:'#c7efcb',
  saithan:'#abe4e5',win:'#f7d698',shop:'#ffdeb1',hall:'#bdd9b4',library:'#d7c6fa',
  glass:'#c9f6da',home:'#ffdda5',garden:'#d3ed9b'
};

function plant(b:Batch,x:number,y:number,z:number,color:string,h=.6){
  b.add('pot',color,x,y+.22,z,.53,.44,.53);
  b.add('tube',cream,x,y+.41,z,.57,.075,.57);
  b.add('tube','#644533',x,y+.448,z,.47,.02,.47);
  for(let i=-1;i<=1;i++){
    const a=i*.22,top=y+.45+h-.14*Math.abs(i);
    b.add('tube','#649647',x+a*.5,y+.45+(top-y-.45)*.5,z,.036,h,.036,-a*1.8);
    b.add('bud','#84b84a',x+a,top-.23,z+.06,.22,.36,.16,i*.97);
    if(color==='#488f6b')b.add('bud','#aace49',x+a,top,z,.23,.45,.22,-i*.8);
    else bloom(b,x+a,top,z+.1,i?color:'#fff5cd',.155);
  }
}
function desk(b:Batch,x:number,w:number,tint:string){
  b.add('soft',oak,x,.58,-2.41,w,1.04,1.24,0,0,0,woodGrain);
  b.add('soft',tint,x,.61,-1.77,w-.14,.83,.06);
  for(const h of [.23,.91])b.add('soft',cream,x,h,-1.72,w,.065,.05);
  for(const s of [-1,1])b.add('ball',gold,x+s*w*.24,.59,-1.7,.13,.13,.12);
  b.add('soft','#f8bf7c',x,1.12,-2.39,w+.13,.14,1.38);
}
function book(b:Batch,x:number,y:number,z:number){
  for(const s of [-1,1]){
    b.add('soft',walnut,x+s*.252,y,z,.53,.09,.68,s*.12);
    b.add('soft',cream,x+s*.24,y+.065,z,.47,.09,.62,s*.12);
    for(let k=-1;k<2;k++)b.add('block',oak,x+s*.24,y+.118,z+k*.128,.29,.012,.021,s*.12);
  }
}
function wheel(b:Batch,x:number,y:number,z:number){
  b.add('ring',oak,x,y,z,1.48,1.48,1.8);
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    b.add('soft',oak,x+.42*Math.sin(a),y+.42*Math.cos(a),z,.094,.99,.09,-a);
  }
  b.add('tube',gold,x,y,z,.32,.22,.32,0,pi/2);
}

export function room(id:Door|'kitchen',night:boolean){
  const b=new Batch(),accent=id==='kitchen'?'#649d72':doors.find(d=>d.id===id)!.color;
  const oval=['rose','ruang','library','win','saithan'].includes(id);
  const wall=id==='kitchen'?'#ffe6b6':walls[id],lit=night?glow:undefined;
  b.add('soft',walnut,0,-.28,0,9,.48,7.8);
  for(let i=0;i<18;i++)b.add('soft',i%2?'#d89865':'#edae75',0,0,-3.4+i*.4,8.45,.12,.39,0,0,0,woodGrain);
  b.add('block',wall,0,1.72,-3.5,8.6,3.44,.25);
  for(let i=-9;i<=9;i++)b.add('soft',oak,i*.446,.54,-3.31,.43,1.08,.13);
  for(const y of [1.09,3.49])b.add('soft',oak,0,y,-3.37,8.89,.18,.43);
  for(const s of [-1,1]){
    b.add('block',oak,s*4.17,.72,0,.24,1.45,7.2);
    b.add('soft',accent,s*4.17,1.46,0,.32,.11,7.32);
    b.add('soft',oak,s*4.14,1.78,-3.25,.29,3.58,.36);
    const x=s*2.43;
    b.add('arch',oak,x,2.14,-3.25,1.59,2.29,.26);
    b.add('arch',night?'#465299':'#94e3f2',x,2.14,-3.09,1.35,2,.09,0,0,0,glow);
    for(let k=0;k<7;k++)b.add('ball',night?cream:'#fff9ee',x+.52*Math.sin(3*k),2+.72*Math.cos(k),-3.02,night?.056:.23,night?.056:.13,.05,0,0,0,glow);
    b.add('block',cream,x,2.14,-2.99,.081,2,.1);
    b.add('block',cream,x,2.24,-2.99,1.4,.084,.1);
    b.add('soft',oak,x,1.12,-3,1.86,.14,.41);
    for(const side of [-1,1]){
      b.add('soft',accent,x+side*.73,2.21,-2.92,.27,1.98,.21,side*.09);
      b.add('soft',gold,x+side*.75,1.99,-2.79,.29,.13,.06);
    }
    for(let k=-2;k<=2;k++)b.add('bud',accent,x+k*.34,3.16,-2.93,.53,.46,.33);
    lantern(b,s*3.76,2.62,-2.85,night);
    if(night)b.light(s*3.76,2.59,-2.68,2.39,'#ffac58');
    for(const z of [-1.05,2.36]){
      b.add('soft',oak,s*3.86,.48,z,.42,.86,.67);
      b.add('soft',cream,s*3.86,.93,z,.48,.1,.69);
      if(z>0)lantern(b,s*3.87,1.22,z,night);
      else plant(b,s*3.86,.97,z,accent,.36);
    }
    if(!oval)for(let i=0;i<8;i++)b.add('block',cream,s*2.41,.1,-.44+i*.31,.28,.043,.105);
  }
  if(oval){
    for(const [size,c,y] of [[4.66,cream,.092],[4.47,accent,.12],[3.89,wall,.139]] as const)
      b.add('tube',c,0,y,.65,size,.034,size*.68);
    for(let j=0;j<18;j++){
      const a=j*pi/9;
      b.add('bud',cream,2.08*Math.cos(a),.144,.65+1.42*Math.sin(a),.17,.021,.114);
    }
  }else{
  b.add('soft',cream,0,.089,.65,4.65,.045,2.83);
  b.add('soft',accent,0,.115,.65,4.41,.04,2.62);
  b.add('soft',wall,0,.14,.65,3.94,.02,2.19);
  for(let j=-3;j<=3;j++)for(const s of [-1,1])
    b.add('soft',accent,j*.5,.156,.65+s*.86,.22,.012,.22,0,0,pi/4);
  }
  // Leave the playable floor and the door return position free.
  if(id==='kitchen')fitKitchen(b);
  else if(id==='home'){
    b.add('crescent',gold,0,2.44,-3,.55,.55,.4,.3,0,0,lit);
    b.add('soft',cream,-1.9,.45,-2.26,2.3,.77,1.72);
    b.add('pillow','#ea8688',-1.49,.79,-2.26,1.54,.32,1.76);
    b.add('pillow','#fffdfa',-2.62,.93,-2.23,.61,.33,1.22);
    for(const s of [-1,1]){
      b.add('soft',oak,1.9+s*.53,1.25,-2.55,1.05,2.42,1.14,0,0,0,woodGrain);
      b.add('arch','#c88050',1.9+s*.53,1.38,-1.97,.82,1.78,.06);
      b.add('ball',gold,1.9+s*.21,1.32,-1.9,.17,.17,.16);
    }
    plant(b,0,.06,-2.5,'#ff9276',.8);
  }else if(id==='hall'){
    b.add('soft',oak,0,1.55,-2.55,3.01,2.43,.36);
    for(let j=-1;j<=1;j++){
      b.add('block',cream,j*.84,1.83,-2.33,.69,1.04,.05,.09*j);
      b.add('ball',accent,j*.84,2.24,-2.25,.13,.13,.1);
      for(let k=0;k<3;k++)b.add('block',oak,j*.84,1.97-k*.19,-2.28,.45,.036,.025);
      b.add('ball','#d54c40',j*.84+.14,1.52,-2.25,.18,.18,.06);
    }
    for(const s of [-1,1]){
      desk(b,s*2.57,1.55,accent);
      book(b,s*2.57,1.23,-2.25);
    }
  }else if(id==='library'){
    for(const x of [-2.68,2.68]){
      b.add('soft',walnut,x,1.48,-2.37,2.06,2.89,.89);
      for(let i=0;i<4;i++){
        b.add('block',oak,x,.24+i*.65,-1.89,2.1,.11,.57);
        for(let j=0;j<9;j++){
          const px=x-.85+j*.21;
          b.add('soft',fabrics[(i+j)%4],px,.53+i*.65,-1.87,.19,.48+.1*Math.cos(j),.36);
          b.add('block',gold,px,.44+i*.65,-1.68,.16,.032,.025);
        }
      }
    }
    desk(b,0,2.22,accent);book(b,0,1.25,-2.29);
    b.add('round','#464185',0,2.59,-2.92,1.36,1.36,.32);
    b.add('ring',gold,0,2.59,-2.81,1.84,.83,.88,.49);
    b.add('crescent',gold,0,2.59,-2.68,.39,.39,.19,.29,0,0,glow);
  }else if(id==='glass'){
    desk(b,0,6.56,accent);
    for(let i=-4;i<=4;i++)plant(b,i*.68,1.19,-2.25,fabrics[(i+4)%4],.46+.26*Math.cos(i));
    for(const s of [-1,1])b.add('blade','#689f3a',s*.33,2.74,-3,.6,1.07,.38,-s*.84);
  }else{
    desk(b,0,1.57,accent);
    book(b,0,1.24,-2.18);
    for(const s of [-1,1])desk(b,s*2.33,2.58,accent);
    if(id==='shop'){
      b.add('crescent',gold,0,2.6,-3,.42,.42,.44,.39,0,0,lit);
      for(let i=-3;i<=3;i++){
        const c=i%2?'#fff6dc':'#ff6148';
        b.add('soft',c,i*.36,2.24,-2.29,.37,.09,1.4,0,.36);
        b.add('bud',c,i*.36,1.99,-1.64,.41,.36,.16);
      }
      for(const s of [-1,1]){
        b.add('tube',oak,s*1.19,1.52,-1.8,.08,1.03,.08);
        for(let k=0;k<3;k++)for(let i=0;i<5;i++){
          const x=s*(1.43+.39*i),z=-2.01-.28*k;
          b.add('ball',['#eb4938','#ffbc35','#91bd45'][i%3],x,1.34+k*.076,z,.37,.37,.37);
          b.add('blade','#478651',x+.07,1.55+k*.076,z,.13,.19,.1,-.74);
        }
      }
    }else if(id==='may'){
      b.add('soft',walnut,-2.4,1.27,-2.3,1.91,.16,.81);
      b.add('soft','#397277',-1.92,1.81,-2.3,.49,1.03,.53);
      b.add('soft','#397277',-2.43,2.18,-2.3,1.48,.41,.51);
      b.add('soft',gold,-3,1.99,-2.3,.24,.45,.3);
      b.add('tube',walnut,-3,1.58,-2.3,.044,.46,.044);
      b.add('ring',gold,-1.62,2.03,-2.3,.73,.73,1.75,0,0,pi/2);
      b.add('soft','#ff9fb3',-2.91,1.37,-2.1,.72,.04,.71);
      for(let i=0;i<4;i++){
        const s=1;
        const x=s*(1.46+i*.55);
        for(const y of [1.26,2.18])b.add('tube',cream,x,y,-2.42,.55,.1,.55);
        for(let j=0;j<7;j++)b.add('tube',fabrics[i],x,1.37+j*.12,-2.42,.47,.13,.47);
      }
      b.add('tube','#f98993',0,2.54,-2.93,1.23,.16,1.23,0,pi/2);
      for(const x of [-.17,.17])for(const y of [-.17,.17])b.add('ball',cream,x,2.54+y,-2.82,.18,.18,.08);
      for(let i=-2;i<=2;i++)for(let k=-1;k<=1;k++)b.add('block',fabrics[(i+k+4)%4],i*.57,.16,.65+k*.44,.54,.01,.41);
    }else if(id==='ruang'){
      for(let j=0;j<5;j++)b.add('round',j%2?gold:'#e58022',2.36,1.31+j*.21,-2.4,1.81-j*.23,.46,1.53-j*.18);
      b.add('arch',walnut,2.36,1.52,-1.68,.43,.52,.12);
      for(let i=0;i<4;i++){
        const s=-1;
        const x=s*(1.45+i*.56);
        b.add('pillow','#ffaf25',x,1.54,-2.29,.51,.69,.54);
        b.add('tube',cream,x,1.87,-2.29,.46,.12,.46);
        b.add('soft',cream,x,1.53,-2.02,.32,.24,.04);
      }
      for(let i=0;i<7;i++){
        const a=i*pi/3,r=i?.54:0;
        b.add('tube',i?gold:oak,r*Math.cos(a),2.43+r*Math.sin(a),-2.91,.54,.17,.54,0,pi/2);
      }
    }else if(id==='rose'||id==='ton'){
      for(const s of [-1,1])for(let i=0;i<3;i++){
        const x=s*(1.5+i*.82);
        plant(b,x,1.2,-2.35,id==='ton'?'#488f6b':['#ef4671','#ff9460','#c286f1'][i],.51+i*.21);
        if(id==='ton'){
          b.add('block',oak,x,1.56,-1.93,.04,.71,.04);
          b.add('soft',cream,x,1.84,-1.92,.32,.17,.06);
          b.add('ball',fabrics[i],x,1.84,-1.88,.11,.1,.03);
        }
      }
      if(id==='ton')for(const x of [-3.52,-1.15]){
        b.add('soft',oak,x,1.94,-1.92,.07,1.5,.07);
        b.add('soft',cream,x,2.72,-2.38,.085,.09,1.15);
        b.add('soft','#68afa8',x,2.94,-2.36,.08,.085,1.26,0,.38);
      }
      if(id==='ton')b.add('soft','#7cd4c1',-2.34,2.94,-2.36,2.57,.09,1.31,0,.38);
      if(id==='rose')for(let i=0;i<14;i++)bloom(b,.61*Math.sin(i*.449),2.39+.61*Math.cos(i*.449),-2.94,i%2?'#ff527a':cream,.22);
      else for(const s of [-1,1])b.add('bud','#89bb46',s*.35,2.59,-2.89,.56,1.13,.37,-s*.92);
    }else if(id==='muang'){
      b.add('soft',oak,-2.3,1.26,-2.36,2.04,.12,1.07);
      for(let i=0;i<3;i++){
        const x=-2.92+i*.61;
        b.add('pillow','#db8738',x,1.53,-2.36,.57,.44,1.02);
        for(let j=-1;j<=1;j++)b.add('soft',cream,x,1.747,-2.36+j*.19,.33,.03,.058,0,0,.35);
      }
      {
        const x=2.32;
        b.add('pot','#be4936',x,1.57,-2.34,1.43,.76,1.34);
        b.add('tube',gold,x,1.97,-2.34,1.45,.09,1.45);
        for(let i=0;i<9;i++)b.add('bud',i%2?'#87bc55':cream,x+.49*Math.cos(i*4),2.03,-2.34+.37*Math.sin(i),.19,.14,.19);
        b.add('soft',oak,x+.41,2.22,-2.33,.12,1.06,.12,-.47);
      }
      for(let i=-1;i<=1;i++){
        b.add('tube',oak,i*.49,2.74,-2.98,.083,.88,.083);
        b.add('bud',oak,i*.49,2.25,-2.98,.33,.5,.17);
      }
    }else if(id==='saithan'){
      wheel(b,0,2.42,-2.98);
      for(let j=0;j<3;j++){
        b.add('tube',oak,-3+j*.53,2.16,-2.34,.074,2.19,.074,-.34);
        b.add('tube',cream,-2.65+j*.53,2.4,-2.34,.019,1.47,.019);
        b.add('ball','#e65443',-2.65+j*.53,1.66,-2.34,.16,.27,.16);
      }
      for(let i=0;i<3;i++){
        const s=1;
        const x=s*(1.55+i*.77);
        b.add('pot',oak,x,1.5,-2.31,.75,.59,.74);
        b.add('tube','#72d8e4',x,1.8,-2.31,.71,.04,.71);
        b.add('bud',i%2?'#ff9854':'#329bba',x,1.96,-2.3,.6,.31,.33,.43);
        b.add('tip',gold,x-.31,1.82,-2.29,.28,.25,.19,-1.15);
        b.add('ball',walnut,x+.14,2.05,-2.15,.061,.061,.051);
      }
    }else if(id==='win'){
      wheel(b,0,2.42,-2.98);
      for(let k=0;k<2;k++)b.add('tube',k?'#ad9890':'#786773',-2.32,1.39+k*.34,-2.36,1.47,.33,1.41);
      b.add('tube',oak,-2.32,1.99,-2.36,.22,.42,.22);
      b.add('soft',walnut,-1.94,2.2,-2.36,.94,.11,.12);
      b.add('tube',gold,-1.54,2.37,-2.36,.14,.42,.14);
      for(let i=0;i<3;i++){
        const s=1;
        const x=s*(1.55+i*.77);
        b.add('pillow',cream,x,1.64,-2.35,.75,.95,.81);
        b.add('tube',oak,x,2.08,-2.35,.53,.13,.54);
        for(let j=-1;j<=1;j++)b.add('bud',gold,x+j*.155,2.37,-2.35,.18,.81,.19,-j*.37);
      }
    }
  }
  return b.build();
}
