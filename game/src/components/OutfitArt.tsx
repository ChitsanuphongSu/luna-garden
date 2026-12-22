import {useId} from 'react';
import {colors, tones, type Avatar, type Part} from '../game/avatar';

const cream='#fff5d9',gold='#ffca52',red='#ed675c';
const sides=[-1,1];
const mirror=(i:number)=>i===1?'':'translate(100 0) scale(-1 1)';
const bangs=[
  'M17 54Q14 8 52 10Q86 11 83 54L71 48Q65 38 57 32Q48 49 28 48L22 57Z',
  'M17 53Q17 7 58 12Q86 17 83 55L70 44L66 33Q53 49 26 50L21 60Z',
  'M15 54Q13 9 50 10Q88 10 85 54L76 49L74 42L55 42L51 33L48 42H26L22 52Z',
  'M14 54Q9 36 21 31Q18 16 35 17Q43 3 58 13Q73 6 76 23Q92 26 84 49Q76 58 69 43Q59 51 48 42Q33 55 26 44L21 57Z'
];
function Hair({boy,n,skin}:{boy:boolean;n:number;skin:string}){
  return <>
    <rect x={n===2?13:17} y="15" width={n===2?74:66} height={!boy&&n===2?63:48} rx="26"/>
    {!boy&&sides.map(i=><g key={i} transform={mirror(i)}>
      {n===3&&<><ellipse cx="15" cy="57" rx="12" ry="22" transform="rotate(17 15 57)"/><circle cx="19" cy="39" r="6" fill={red}/></>}
      {n===0&&<>{[0,1,2,3].map(j=><ellipse key={j} cx={22-j*2} cy={56+j*9} rx={8-.6*j} ry="7"/>)}
        <path fill={red} d="M16 79Q3 67 5 84L16 81Q29 90 25 73Z"/></>}
    </g>)}
    <rect x="23" y="22" width="54" height="54" rx="24" fill={skin}/>
    <path d={boy&&n===0?'M16 58L10 28L21 30L17 14L34 18L43 5L58 14L76 10L76 20L91 22L82 57L68 39L62 49L52 34L38 48L36 39L24 51Z':bangs[boy?n:n===2?2:0]}/>
    <path d="M29 27Q34 19 43 19" stroke="#fff" strokeOpacity=".26" strokeWidth="5" fill="none"/>
    <g stroke="none">{sides.map(i=><g key={i}><ellipse cx={50+i*11} cy="56" rx="3" ry="4" fill="#442838"/>
      <ellipse cx={50+i*18} cy="61" rx="4" ry="2.6" fill="#fa9782"/></g>)}</g>
    <path d="M46 62q4 5 8 0" stroke="#733625" fill="none"/>
  </>;
}
function Hat({boy,n}:{boy:boolean;n:number}){
  if(n===3)return <g fill="none" stroke="#a18462" strokeWidth="5"><circle cx="50" cy="48" r="29"/><path d="M29 28l42 41"/></g>;
  if(n===2)return <>
    {!boy&&<circle cx="50" cy="16" r="11" fill={cream}/>}
    <path d="M17 65Q16 17 50 17Q84 17 83 65Z"/>
    <rect x="13" y="54" width="74" height="22" rx="7"/>
    {Array.from({length:9},(_,i)=><path key={i} d={`M${22+7*i} 58v14`} strokeOpacity=".22"/>)}
    {boy&&<rect x="59" y="57" width="17" height="14" rx="3" fill="#f8d3a3"/>}
  </>;
  if(n===1&&!boy)return <g transform="rotate(-10 50 50)">
    <rect x="19" y="49" width="62" height="19" rx="7"/>
    <path d="M13 57Q-1 32 36 26Q82 14 92 47Q92 61 76 59Q53 53 13 57Z"/>
    <circle cx="55" cy="23" r="5" fill={gold}/></g>;
  return <>
    {(!boy||n===1)&&<ellipse cx="50" cy="61" rx="46" ry="13"/>}
    <path d="M17 58Q17 20 50 20Q83 20 83 58Q52 67 17 58Z"/>
    {boy&&n===0?<><path d="M17 56Q57 44 81 56Q68 69 31 73Q-4 78 17 56Z"/>
      <circle cx="50" cy="19" r="4"/><path fill={cream} d="M48 46Q31 47 33 34Q43 34 48 46Q46 31 59 29Q62 40 48 46Z"/></>:
      <path fill={boy?'#77432e':red} d="M17 47Q50 54 83 47V57Q53 64 17 57Z"/>}
    {!boy&&<><path fill={red} d="M26 53Q3 33 9 59L25 55Q43 72 43 43Z"/><circle cx="25" cy="54" r="5" fill={gold}/></>}
    {boy&&n===1&&<rect x="55" y="50" width="12" height="10" rx="2" fill={gold}/>}
  </>;
}
function ShirtArt({boy,n,denim}:{boy:boolean;n:number;denim:string}){
  return <>
    <path d="M36 15L19 21L6 43L22 52L28 42L25 81Q50 87 75 81L72 42L78 52L94 43L81 21L64 15Q50 32 36 15Z"/>
    <path d="M10 38l16 9M90 38L74 47M28 75q22 5 44 0" stroke={cream} strokeWidth="4" opacity=".7" fill="none"/>
    {n===0&&<>
      <path d="M28 18l9-3 5 27h16l5-27 9 3-4 26 6 15v23H26V59l6-15Z" fill={denim}/>
      <path d="M39 55h22v11l-11 5-11-5Z" fill={boy?'#aa6441':denim} stroke={cream} strokeDasharray="3 2"/>
      <circle cx="36" cy="43" r="4" fill={gold}/><circle cx="64" cy="43" r="4" fill={gold}/>
    </>}
    {boy&&n===1&&<path d="M29 47h42M29 61h42" stroke={cream} strokeWidth="6"/>}
    {n===2&&<><path d="M36 14L50 24L64 14L72 23L60 38L50 24L40 38L28 23Z" fill={cream}/>
      {boy?<path d="M50 34V73" stroke={cream} strokeWidth="4" strokeDasharray="4 8"/>:<path d="M50 37Q28 17 31 46L49 39Q73 56 68 26Z" fill={red}/>}</>}
    {n===3&&<><path d="M27 22L35 15L50 39L65 15L73 21L75 81L53 85L50 76L47 85L25 81Z" fill={boy?'inherit':'#855131'}/>
      <path d="M50 39V78" stroke={cream} strokeOpacity=".96" strokeWidth={boy?9:2}/><circle cx="60" cy="50" r="3" fill={gold}/><circle cx="60" cy="62" r="3" fill={gold}/></>}
  </>;
}
function Bottom({boy,n}:{boy:boolean;n:number}){
  const short=n===1;
  return <>
    <path d={!boy&&n===2?'M26 20H74L92 73Q50 87 8 73Z':short?'M22 24H78L85 69H54L50 47L46 69H15Z':'M22 14H78L82 84H55L50 44L45 84H18Z'}/>
    <path d={short?'M22 31H78':n===2&&!boy?'M25 28H75':'M22 22H78'} fill="none"/>
    <circle cx="50" cy={short?27:19} r="3" fill={gold}/>
    {sides.map(i=><g key={i} transform={mirror(i)}>
      {n!==2&&<path d={short?'M16 63H45':'M19 77H45'} stroke={cream} opacity=".56" strokeWidth="7"/>}
      {n===2&&(boy?<><rect x="14" y="39" width="23" height="22" rx="4"/><path d="M15 45h21"/><circle cx="25" cy="48" r="2" fill={gold}/></>:<path d="M39 29L28 74" strokeOpacity=".24" strokeWidth="4"/>)}
    </g>)}
  </>;
}
function Shoes({boy,n}:{boy:boolean;n:number}){
  return <>{[0,1].map(i=><g key={i} transform={i?'translate(30 8)':'translate(0 -5)'}>
    <path d={n===0?'M10 21H43V47Q67 49 62 68Q46 75 9 69Z':n===1?'M8 36L37 32L46 46Q69 52 63 69H8Z':'M8 45Q26 58 38 43Q70 47 62 68H8Z'}/>
    <path d="M10 66Q37 71 62 66V73H10Z" fill={n?'#fff9e8':'#774529'}/>
    {n===0&&<rect x="6" y="18" width="40" height="10" rx="3"/>}
    {(n===1||boy&&n===0)&&<path d="M31 41l9-4M35 48l9-4M40 54l9-4" stroke={cream} strokeWidth="4"/>}
    {!boy&&n===2&&<path d="M29 48L36 59" stroke={gold} strokeWidth="6"/>}
  </g>)}</>;
}
export function OutfitArt({avatar,part,index}:{avatar:Avatar;part:Part;index:number}){
  const id=useId(),color=colors[avatar.paletteIds[part]];
  const options={boy:avatar.bodyId==='boy',n:index};
  return <svg viewBox="0 0 100 94" aria-hidden="true" className="outfit-art" fill={`url(#${id})`}
    stroke="#603b28" strokeOpacity=".47" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <defs><linearGradient id={id} x2="24%" y2="100%">
      <stop stopColor={color} style={{stopColor:`color-mix(in srgb,${color} 68%,white)`}}/>
      <stop offset=".48" stopColor={color}/>
      <stop offset="1" stopColor={color} style={{stopColor:`color-mix(in srgb,${color} 79%,#462314)`}}/>
    </linearGradient></defs>
    {part==='hair'?<Hair {...options} skin={tones[avatar.paletteIds.skin]}/>:
      part==='hat'?<Hat {...options}/>:part==='top'?<ShirtArt {...options} denim={colors[avatar.paletteIds.bottom]}/>:
      part==='bottom'?<Bottom {...options}/>:<Shoes {...options}/>}
  </svg>;
}
