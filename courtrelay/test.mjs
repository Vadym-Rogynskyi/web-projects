import {surface,calendar,rank,venues} from './site-actions.js'
import assert from 'node:assert/strict'
let count=0
for(const rain of [true,false])for(const late of [true,false])for(const duration of [60,90,120])for(const cheapest of [true,false])for(let budget=0;budget<=60;budget+=2){
 const s={rain,late,duration,cheapest,budget}
 const pick=rank(s,surface(s),calendar(s)).best
 const valid=[]
 for(const v of venues)for(const start of v.slots){
  if(rain&&!v.indoor||start<(late?1050:960)||start+duration>1140||v.rate*duration>budget*60)continue
  valid.push({id:v.id,slot:start,price:v.rate*duration/60})
 }
 valid.sort((a,b)=>cheapest?a.price-b.price||a.slot-b.slot:a.slot-b.slot||a.price-b.price)
 assert.deepEqual(pick&&[pick.id,pick.slot,pick.price],valid.length?[valid[0].id,valid[0].slot,valid[0].price]:null)
 count++
}
console.log(count+' scenario checks passed')
