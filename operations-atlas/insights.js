function explain(kind,a,b){
  const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-US');
  switch(kind){
    case 'service-desk':return a*8+' service slots for '+b+' visitors. '+(a*8>=b?(a*8-b)+' slots remain unused.':'Clearing the group requires '+Math.ceil(b/8)+' desks in total.');
    case 'line-balance':{
      const times=[a,b,60],slow=Math.max(...times);
      return ['Cutting','Assembly','Packing'].filter((_,i)=>times[i]===slow).join(' and ')+' at '+slow+' s sets the pace. Each completed unit uses '+(a+b+60)+' seconds of total station time.';
    }
    case 'batch-clock':return a*b+' minutes go to setup and '+a*35+' minutes to running. Setup accounts for '+fmt(100*b/(35+b))+'% of scheduled time.';
    case 'dock-window':return 'Each bay completes '+Math.floor(240/b)+' unloads with '+(240%b)+' minutes left. One additional unload per bay would require service in '+fmt(240/(Math.floor(240/b)+1))+' minutes or less.';
    case 'stock-signal':return a*b+' units cover the lead time and 30 units cover the buffer. One extra day of lead time raises the trigger by '+a+' units.';
    case 'return-loop':return 'Of 200 containers, '+fmt(2*a)+' return. Inspection removes an expected '+fmt(2*a*(1-b/100))+' from the returned group.';
    case 'court-sheet':{
      const n=Math.floor(370/(b+10));return n+' matches per court use '+n*b+' playing minutes and '+(n-1)*10+' turnover minutes. Each court has '+(360-n*b-(n-1)*10)+' minutes left.';
    }
    case 'pick-path':return a*b+' metres inside aisles plus '+3*(a-1)+' metres crossing between them. Visiting one more aisle of the same length adds '+(b+3)+' metres.';
    case 'refill-bench':return a>b?'The tank gains '+(a-b)+' litres each minute. The first 300 litres of free space fill in '+fmt(300/(a-b))+' minutes.':a===b?'The two flows balance. The water level stays constant.':'Outflow exceeds inflow by '+(b-a)+' litres each minute. The level falls while water remains.';
    case 'seat-release':return a*b+' seats are installed. The twelve held places account for '+fmt(1200/(a*b))+'% of the room. A new row adds '+b+' public places.';
  }
}
