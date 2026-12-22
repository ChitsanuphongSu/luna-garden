import type {CropDef} from './types';

// Local coordinates in hundredths of a tile, y up. SVG and instanced meshes share the same plant.
export type Part={x:number;y:number;z:number;w:number;h:number;d:number;color:string;angle:number};
export function botanicalParts(c:CropDef,stage:number){
 const id=c.modelId,{primary:p,secondary:q,leaf:l,accent:a}=c.palette;
 const parts:Part[]=[];
 function oval(color:string,x:number,y:number,w:number,h:number,angle=0,z=0,d=w){
   parts.push({color,x,y,z,w,h,d,angle});
 }
 function fan(n:number,color:string,x:number,y:number,r:number,w:number,h:number,z=0){
   for(let i=0;i<n;i++){
     const t=i*Math.PI*2/n;
     oval(color,x-Math.sin(t)*r,y+Math.cos(t)*r,w,h,t,z,Math.min(w,13));
   }
 }
 if(stage===0){
   oval('#926144',0,7,52,12);
   oval(a,0,13,19,14,.4,3,13);
   oval(l,7,22,11,21,-.8,1);
   return parts;
 }
 const flower=id.includes('lavender')||id==='sunflower'||id==='solar_corn';
 const stem=stage===1?24:flower?60:37;
 oval(l,0,stem/2,6,stem);
 for(const s of [-1,1]){
   oval(l,14*s,stem*.56,15,36,-s*.99,0,15);
   oval('#a9cc57',9*s,stem*.38,9,20,-s*1.2,6,12);
 }
 if(stage===1){oval(p,0,26,11,17);return parts}
 switch(id){
   case 'pea': case 'pearl_pea':
     oval(q,0,40,81,32,.4,0,25);
     oval(p,0,43,79,25,.4,6,20);
     for(let i=-1;i<=1;i++)oval(a,i*20,42+i*8,20,20,0,15);
     if(id==='pearl_pea')fan(5,'#ffffef',30,61,7,7,16,9);
     break;
   case 'cucumber':
     oval(q,0,43,33,83,-.51);
     oval(p,1,43,25,77,-.51,8,22);
     for(let i=-3;i<=3;i++)oval(a,i*5+(i%2?4:-4),43+i*9,5,5,0,19);
     break;
   case 'watermelon': case 'jade_melon':
     oval(p,0,37,78,64,0,0,69);
     if(id==='watermelon'){
       for(const i of [-2,-1,0,1,2])oval(q,i*14,37,7,60-i*i*6,0,32-i*i*2.8,8);
     }else{
       fan(6,q,0,38,19,20,32,21);
       fan(4,a,0,40,9,9,25,34);
     }
     oval(l,6,73,7,17,-.6);
     break;
   case 'lavender': case 'star_lavender':
     for(let i=-1;i<=1;i++){
       const y=83-15*Math.abs(i);
       oval(l,11*i,37,4,68,-i*.35);
       for(let j=0;j<5;j++)oval(j%2?p:q,i*23+(j%2?3:-3),y-j*6,15,13,0,j);
       if(id==='star_lavender')fan(5,a,23*i,y+3,5,6,14,10);
     }
     break;
   case 'sunflower': case 'solar_corn':
     fan(13,p,0,57,27,15,26);
     oval(q,0,57,43,id==='solar_corn'?65:43,0,7,24);
     if(id==='solar_corn')for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++)oval(a,i*11,57+j*11,10,11,0,19);
     else fan(8,a,0,57,12,5,6,19);
     break;
   case 'chili': case 'comet_chili':
     for(let i=0;i<7;i++)oval(i<4?p:q,12-i*i*1.28,68-i*9,31-i*4,27-i*2,-i*.21,1);
     oval(l,12,78,33,14,0,0,18);
     if(id==='comet_chili'){fan(5,a,12,65,11,11,25,18);oval(a,-30,22,8,29,-1,6)}
     break;
   case 'eggplant':
     oval(p,6,52,38,52,-.27);
     oval(p,-5,32,55,52,-.27);
     oval(l,13,76,47,17,-.2,0,22);
     oval(a,-17,39,8,21,-.4,23);
     break;
   case 'dusk_lantern': case 'garlic':
     for(let i=-2;i<=2;i++)oval(i%2?q:p,13*i,34,26,64-i*i*6,i*.14,12-i*i*3,49);
     if(id==='garlic')oval(p,0,64,17,39);
     else{oval(l,0,68,43,13,0,0,24);fan(4,a,0,36,9,9,21,39);oval(a,0,7,12,14)}
     break;
   case 'shiitake': case 'cloud_cap':
     oval(a,0,25,28,49);
     oval(q,0,44,77,32);
     oval(p,0,54,83,41,0,2,72);
     if(id==='cloud_cap')for(let i=-1;i<=1;i++)oval(p,i*25,67-i*i*12,38,42,0,14);
     else fan(4,a,0,59,9,5,21,35);
     break;
   case 'broccoli': case 'tiny_forest':
     oval(a,0,24,22,47);
     for(let i=-1;i<=1;i++)oval(q,i*22,47,34,38);
     for(let i=-1;i<=1;i++)oval(p,i*19,63-i*i*7,35,34,0,10);
     if(id==='tiny_forest'){oval(q,0,73,42,28);oval(a,0,84,23,21)}
     break;
   default:throw new Error('Missing model '+id);
 }
 return parts.sort((a,b)=>a.z-b.z);
}
