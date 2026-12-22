import type {Avatar,FaceIds} from './avatar';
import {starter} from './avatar';

// Eyes, brows, mouth, cheeks and iris indices use the same rig as the player.
function outfit([eyes,brows,mouth,cheeks,iris]:number[],bodyId:Avatar['bodyId'],hair:number,hat:number,top:number,bottom:number,
  skin:number,hairColor:number,hatColor:number,shirt:number,cloth:number):Avatar{
  const faceIds:FaceIds={eyes,brows,mouth,cheeks,iris};
  return {bodyId,faceIds,partIds:{hair,hat,top,bottom,shoes:0},
    paletteIds:{...starter.paletteIds,skin,hair:hairColor,hat:hatColor,top:shirt,bottom:cloth}};
}

export const residents={
  may:['เมย์','ช่างเย็บผ้า','scissors',outfit([1,0,1,1,4],'girl',2,1,2,2,1,1,6,4,6)],
  ruang:['รวง','คนเลี้ยงผึ้ง','honey',outfit([0,1,0,2,5],'boy',1,0,0,0,3,0,3,4,3)],
  rose:['โรส','คนจัดดอกไม้','flower',outfit([1,0,0,1,2],'girl',3,3,2,2,0,5,4,6,10)],
  muang:['ม่วง','แม่ครัว','soup',outfit([2,0,1,0,1],'girl',2,2,0,0,4,1,4,4,7)],
  ton:['ต้น','นักเพาะพันธุ์','sprout',outfit([0,2,1,2,2],'boy',1,0,3,1,2,0,10,10,0)],
  saithan:['สายธาร','คนหาปลา','fish',outfit([2,1,0,3,3],'girl',0,2,1,1,3,1,8,11,8)],
  win:['วิน','ช่างโรงสี','wheat',outfit([2,2,1,3,0],'boy',1,1,0,0,5,1,2,3,0)],
  shopkeeper:['ลูน่า','เจ้าของร้าน','moon',outfit([0,0,0,0,0],'girl',0,0,0,2,1,0,3,4,9)]
} as const;
