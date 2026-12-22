// Small local models, with the same parts projected into the light garden and shop.
type Shape='soft'|'tube'|'ball'|'pot'|'tip'|'crescent';
export type Piece={shape:Shape;color:string;x:number;y:number;z:number;w:number;h:number;d:number;a:number};
export function pieces(id:string,night=false){
 const list:Piece[]=[];
 const wood='#965c44',cream='#ffedbc',pink='#f08ba1',berry='#d65169',green='#64a275',blue='#7f9ed1',lilac='#af84de',gold=night?'#fff195':'#ffc354';
 function part(shape:Shape,color:string,x:number,y:number,w:number,h:number,z=0,d=w,a=0){
   list.push({shape,color,x,y,z,w,h,d,a});
 }
 const box=(x:number,y:number,w:number,h:number,color=wood,z=0,d=.15,a=0)=>part('soft',color,x,y,w,h,z,d,a);
 const orb=(x:number,y:number,r:number,color:string,z=0)=>part('ball',color,x,y,r,r,z);
 const sides=[-1,1];
 function legs(width:number,h=.46){
   for(const s of sides)for(const t of sides)box(s*width,h/2,.09,h,wood,t*.2,.1);
 }
 function flowers(x:number,y:number,col:string){
   for(let i=0;i<5;i++)orb(x+.13*Math.sin(1.257*i),y+.13*Math.cos(1.257*i),.17,col,.2);
   orb(x,y,.15,gold,.29);
 }
 switch(id){
   case 'tea':
     part('tube',wood,0,.28,.16,.55);part('tube',cream,0,.56,.95,.12);
     part('pot',pink,0,.74,.32,.24);orb(0,.89,.1,berry);orb(.23,.77,.16,pink);
     for(const s of sides)part('tube',cream,s*.31,.7,.14,.16,.18);break;
   case 'bunny_seat':
     legs(.23);box(0,.45,.64,.18,pink,0,.58);box(0,.72,.58,.46,cream,-.23);
     for(const s of sides){box(s*.15,1,.17,.46,cream,-.23,.13,-s*.18);box(s*.15,1,.08,.34,pink,-.15,.04,-s*.18);orb(s*.11,.75,.06,wood,-.12)}break;
   case 'dessert':case 'cart':
     for(const s of sides){orb(.29*s,.19,.35,wood,.19);orb(.29*s,.19,.13,gold,.35)}
     box(0,.46,id==='cart'?.86:1.24,.32,id==='cart'?blue:pink,0,.52);
     if(id==='cart'){box(.41,.67,.57,.09,wood,0,.11,.55);orb(-.17,.66,.34,green)}
     else{
       for(const s of sides)box(.54*s,.94,.07,.82,wood);
       for(let i=-3;i<=3;i++)box(i*.2,1.34,.2,.19,i%2?pink:cream,0,.76);
       for(let i=-2;i<=2;i++){orb(i*.21,.75,.21,cream);orb(i*.21,.86,.09,berry)}
     }break;
   case 'cake':case 'cat_mail':
     box(0,.43,.12,.86);box(0,.95,.77,.56,id==='cake'?cream:pink,0,.43);
     if(id==='cake'){box(0,.91,.46,.22,pink,.24);orb(0,1.1,.18,berry,.24)}
     else{for(const s of sides)part('tip',pink,.23*s,1.31,.24,.28);box(0,.99,.47,.09,wood,.24)}break;
   case 'rug':
     for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++)box(i*.22,.055,.23,.055,(i+j)%2?pink:cream,j*.23,.24);break;
   case 'berry_pot':
     part('pot','#c8774d',0,.27,.67,.54);
     for(let i=-2;i<=2;i++){orb(i*.17,.62,.32,green);orb(i*.14,.55+.09*(i%2),.22,berry,.24)}break;
   case 'umbrella':
     box(0,.68,.09,1.36);part('tube',cream,0,.06,.53,.1);
     for(let i=0;i<8;i++)orb(.32*Math.sin(i*.785),1.23,.54,i%2?pink:cream,.32*Math.cos(i*.785));
     orb(0,1.4,.42,gold);break;
   case 'swing':case 'wisteria':
     for(const s of sides)box(.65*s,.78,.12,1.56,id==='swing'?cream:green);
     box(0,1.53,1.58,.15,cream,0,.24);
     if(id==='swing'){
       for(const s of sides)box(.41*s,.96,.04,1.1,wood);
       box(0,.43,.95,.15,pink,0,.52);flowers(.54,1.48,pink);
     }else for(let i=-4;i<=4;i++)for(let j=0;j<2+Math.abs(i)%3;j++)orb(i*.17,1.57-j*.14,.24,j%2?lilac:'#e8caff',.1);
     break;
   case 'moon_seat':case 'log':case 'bench':
     legs(.55);box(0,.48,1.44,.21,id==='moon_seat'?blue:wood,0,.58);
     if(id==='log')for(const s of sides)part('tube',cream,.72*s,.47,.24,.06,0,.24,Math.PI/2);
     if(id==='moon_seat'){box(0,.82,1.36,.52,blue,-.23);part('crescent',gold,0,1,.58,.58,.02,.5)}
     if(id==='bench'){box(-.25,.72,.61,.08,cream,.1);box(.32,.76,.45,.34,blue);box(.32,.92,.13,.22,wood)}
     break;
   case 'star_light':case 'camp_light':
     part('tube',wood,0,.43,.12,.86);part('tube',wood,0,.08,.47,.14);
     if(id==='star_light'){
       orb(0,1,.4,gold);
       for(let i=0;i<5;i++){const a=i*Math.PI*.4;part('tip',gold,-.24*Math.sin(a),1+.24*Math.cos(a),.28,.4,0,.24,a)}
     }
     else{part('tube',gold,0,.94,.43,.51);part('tip',green,0,1.3,.65,.34)}break;
   case 'lotus':case 'cloud':
     part('tube',id==='cloud'?cream:green,0,.16,1.56,.29,0,.82);
     part('tube','#78dcdf',0,.32,1.4,.08,0,.72);
     if(id==='lotus'){flowers(.27,.42,pink);orb(-.31,.35,.31,green)}
     else for(const i of [-1,0,1]){box(i*.25,.73,.06,.85,'#9ce7ff');orb(i*.31,1.22-.18*Math.abs(i),.55,'#fff9e3')}
     break;
   case 'mushroom':
     part('pot',cream,0,.42,.7,.84);box(0,.26,.27,.48,wood,.32);
     part('tip',berry,0,1,.99,.73);for(let i=-1;i<=1;i++)orb(i*.26,.91-i*i*.11,.14,cream,.29);break;
   case 'windmill':case 'pinwheel':
     part(id==='windmill'?'pot':'tube',wood,0,.55,id==='windmill'?.48:.08,1.1);
     for(let i=0;i<4;i++){const a=i*Math.PI/2+.6;box(.31*Math.sin(a),1.1+.31*Math.cos(a),.17,.53,id==='windmill'?cream:i%2?pink:blue,.28,.07,-a)}
     orb(0,1.1,.24,gold,.36);break;
   case 'tent':
     for(const s of sides){box(.36*s,.55,.14,1.36,green,0,.95,s*.6);box(.36*s,.55,.07,1.36,cream,.5,.09,s*.6)}
     for(let j=0;j<8;j++)box(0,.08+j*.13,1.28-j*.16,.16,'#476457',-.41);
     orb(0,1.15,.15,gold);break;
   case 'campfire':
     for(let i=0;i<8;i++)orb(.37*Math.sin(i*.785),.13,.26,'#978982',.37*Math.cos(i*.785));
     for(let i=-1;i<=1;i++)part('tip',i?'#ff823f':gold,i*.14,.47,.33,i?.51:.84,.12);break;
   case 'wall':
     for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)box(i*.51+j%2*.08,.13+j*.25,.5,.24,['#988d87','#bbb0a0','#8c9a82'][j],0,.35);break;
   case 'ribbon':
     box(0,.45,.12,.9);for(const s of sides){box(s*.21,.81,.38,.36,pink,0,.23,s*.4);box(s*.12,.51,.12,.43,berry,0,.11,s*.38)}
     orb(0,.75,.24,gold,.15);break;
   case 'basket':
     part('pot','#bb8049',0,.27,.8,.49);for(let i=0;i<9;i++)orb(.36*Math.cos(i*.393),.48+.43*Math.sin(i*.393),.12,cream);
     for(let i=-1;i<=1;i++)orb(i*.2,.48,.26,i?berry:gold,.1);break;
   default:{
     const colors:Record<string,string>={may:pink,win:gold,saithan:blue,ton:green,rose:berry,muang:lilac,ruang:'#df8b39',shopkeeper:'#7d7dc9'};
     const npc=id.slice(7),col=colors[npc];
     part('tube',wood,0,.12,.69,.24);part('pot',col,0,.37,.51,.36);
     if(npc==='shopkeeper')part('crescent',gold,0,.94,.8,.8,0,.5);
     if(npc==='rose')flowers(0,.78,berry);
     if(npc==='ton'||npc==='win'){box(0,.83,.05,.74,green);for(let i=0;i<5;i++)box(i%2?.12:-.12,.69+i*.1,.14,.31,col,0,.12,i%2?-.85:.85)}
     if(npc==='saithan'){orb(0,.83,.52,blue);part('tip',blue,-.27,.83,.32,.33,0,.22,-1.57);orb(.14,.87,.07,wood,.2)}
     if(npc==='muang'){part('pot',col,0,.69,.72,.48);part('tube',cream,0,.94,.77,.08);orb(0,1.04,.16,wood)}
     if(npc==='may'||npc==='ruang')for(let i=0;i<5;i++)part('tube',i%2?col:cream,0,.62+i*.12,npc==='may'?(i===0||i===4?.66:.49):.68-.026*(i-1)**2,.13);
   }
 }
 return list;
}
