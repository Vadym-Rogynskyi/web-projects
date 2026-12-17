export const venues=[
 {id:1,name:'Parkside',indoor:false,rate:0,slots:[960,990,1020,1080]},
 {id:2,name:'Ridge Club',indoor:true,rate:24,slots:[990,1050,1110]},
 {id:3,name:'West Hall',indoor:true,rate:16,slots:[1050,1080,1140]},
 {id:4,name:'Lakeside',indoor:false,rate:8,slots:[1020,1080]}]
export const roster=[['Alex',960,1170],['Sam',930,1200],['Mika',960,1140],['Jules',960,1200]]
export const time=t=>Math.floor(t/60)%12+':'+String(t%60).padStart(2,'0')+' PM'
export function surface({rain}){
 return venues.map(v=>({court:v.name,open:v.indoor||!rain,reason:v.indoor?'Indoor':rain?'Rain closure':'Dry surface'}))
}
export function calendar({late,duration}){
 const players=roster.map(([name,a,b],i)=>[name,i===3&&late?1050:a,b])
 const from=Math.max(...players.map(p=>p[1])),until=Math.min(...players.map(p=>p[2]))
 return {from,until,window:time(from)+' – '+time(until),players,slots:venues.map(v=>v.slots.filter(t=>t>=from&&t+duration<=until))}
}
export function rank(s,weather,availability){
 const options=venues.map((v,i)=>{
   const price=v.rate*s.duration/60,slot=availability.slots[i][0]
   const reason=!weather[i].open?'Rain closure':!slot?'No shared slot':price>s.budget?'$'+(price-s.budget)+' over budget':'Available'
   return {...v,price,slot,end:slot?slot+s.duration:null,reason}
 })
 const valid=options.filter(v=>v.reason==='Available').sort((a,b)=>s.cheapest?a.price-b.price||a.slot-b.slot:a.slot-b.slot||a.price-b.price)
 const alt=options.filter(v=>v.reason.includes('over budget')).sort((a,b)=>a.price-b.price)[0]
 return {best:valid[0]||null,options,alternative:alt?'Raise the team budget to $'+alt.price+' for '+alt.name+'.':'Try a shorter practice or change the arrival window.'}
}
export const session={state:null}
export function registerActions(actions){
 const run=(name,description,fn)=>actions.register({name,description,effect:'read',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>{
  const value=fn(session.state)
  session[name]=value
  session.report?.(name,value)
  return value
 }})
 run('check_surface','Read simulated court closures and playable surfaces.',surface)
 run('check_calendar','Intersect all four calendars with the court inventory. Times are minutes after midnight.',calendar)
 run('rank_options','Combine current availability and surface reports with the budget. Return the preferred court and exclusions.',s=>{
  if(!session.check_surface||!session.check_calendar)throw Error('Run surface and calendar first')
  return rank(s,session.check_surface,session.check_calendar)
 })
}
