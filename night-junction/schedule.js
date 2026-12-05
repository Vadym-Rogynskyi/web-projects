function buildSchedule(h,m,rule){
 const trains=[];
 for(const [line,first,interval] of [['harbor',0,h],['market',1,m]]){
  for(let t=first,i=1;t<30;t+=interval,i++)trains.push({line,arrival:t,id:(line==='harbor'?'H':'M')+String(i).padStart(2,'0')});
 }
 trains.sort((a,b)=>a.arrival-b.arrival||(a.line==='harbor'?-1:1));
 const pending=[...trains];let time=0;
 while(pending.length){
   time=Math.max(time,pending[0].arrival);
   const preferred=pending.findIndex(t=>t.arrival<=time&&t.line===rule);
   const [train]=pending.splice(preferred<0?0:preferred,1);
   train.start=time;train.end=time+2;time=train.end;
 }
 return trains;
}
