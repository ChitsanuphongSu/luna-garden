// Fixed demand experiment. Replenish produce to isolate value added over a fresh sale.
import assert from 'node:assert/strict';
import {operate,quote,rates,stock,capacity,raw,recipes,price,margin} from '../src/game/business';
import {createNewGameState,advanceToNextDay} from '../src/game/engine';

for(const id of ['soup','jam','cake'] as const){
  for(const rate of rates){
    const seed=createNewGameState();
    seed.coins=5000;
    seed.unlockedZones=4;
    let s=operate(seed,'land');
    for(const crop of recipes[id].crops)s.harvested[crop]={normal:10,golden:0};
    for(let i=0;i<3;i++){
      const {lot,reason}=quote(s,id,false);
      assert.equal(reason,'');
      s=operate(s,{cook:id,gold:false,jobId:lot.jobId});
    }
    s=advanceToNextDay({...s,screen:'PLAYING'});
    s.screen='PLAYING';
    for(const l of s.business.lots)s=operate(s,{claim:l.jobId});
    const first=stock(s.business,id)[0];
    s=operate(s,{list:id,qty:3,rate,first:first.jobId});
    const withoutSale=advanceToNextDay({...s,business:{...s.business,lots:[]}});
    const sold=advanceToNextDay(s);
    const units=capacity(rate),revenue=sold.coins-withoutSale.coins;
    assert.equal(revenue,price(first,rate)*units);
    assert.equal(stock(sold.business,id).length,3-units);
    console.log(id,rate+'%', 'raw',raw(first),'fee',first.fee,'sold',units,'returned',3-units,'revenue',revenue,'net vs fresh',margin(first,rate)*units);
  }
}
