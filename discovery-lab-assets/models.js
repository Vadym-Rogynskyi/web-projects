"use strict";
const deg=Math.PI/180;
const fmt=(x,d=1)=>Number(x.toFixed(d)).toLocaleString("en-US",{maximumFractionDigits:d});
const usd=x=>"$"+fmt(x,0);
const labs={
 "qubit-compass":{
  name:"Qubit Compass",tag:"QUANTUM COMPUTING",color:"#a9b8ff",kind:"bloch",
  title:"A compass for one qubit.",summary:"Rotate a pure qubit state on the Bloch sphere and see which changes affect a measurement.",
  inputs:[["Polar angle",0,180,1,62,"°"],["Phase angle",0,360,1,35,"°"]],
  notes:"The state is cos(θ/2)|0⟩ + e^(iφ) sin(θ/2)|1⟩. The probability of measuring |1⟩ in the computational basis is sin²(θ/2). Changing phase rotates the vector without changing that probability. Phase can matter in other measurement bases.",
  source:"https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/single-systems/quantum-information",
  run:(theta,phi)=>({metric:fmt(100*Math.sin(theta*deg/2)**2)+"%",label:"Probability of measuring |1⟩",detail:"The state vector rotates with phase; the measurement probability shown depends only on the polar angle.",theta,phi})
 },
 "refraction-room":{
  name:"Refraction Room",tag:"OPTICS",color:"#84f4e6",kind:"ray",
  title:"Bend a beam of light.",summary:"Send a ray from water into another medium and find the point where refraction gives way to total internal reflection.",
  inputs:[["Angle from the normal",0,80,1,37,"°"],["Second refractive index",1,1.6,.01,1,""]],
  notes:"The incident medium has refractive index 1.333. Snell’s law gives n₁ sin θ₁ = n₂ sin θ₂. When the required sine exceeds 1, there is no propagating transmitted ray. The drawing shows paths only and omits their relative intensities.",
  source:"https://openstax.org/books/university-physics-volume-3/pages/1-3-refraction",
  run:(angle,index)=>{
   const ratio=1.333*Math.sin(angle*deg)/index;
   const transmitted=ratio>1?null:Math.asin(ratio)/deg;
   return {metric:transmitted===null?"Total reflection":fmt(transmitted)+"°",label:transmitted===null?"No transmitted ray":"Transmitted angle from the normal",detail:index<1.333?"Critical angle: "+fmt(Math.asin(index/1.333)/deg)+"°.":"No critical angle for this direction of travel.",angle,transmitted};
  }
 },
 "thermal-bridge":{
  name:"Thermal Bridge",tag:"HEAT TRANSFER",color:"#ffab76",kind:"heat",
  title:"Follow heat through a wall.",summary:"Change insulation thickness and outdoor temperature to see where the temperature drops in a two-layer wall.",
  inputs:[["Insulation thickness",0,200,5,80," mm"],["Outdoor temperature",-20,19,1,-5," °C"]],
  notes:"The indoor surface stays at 20 °C. Steady one-dimensional conduction is modeled through 100 mm of brick (0.72 W/m·K) and exterior insulation (0.04 W/m·K). The layers are in series. Air films, moisture, framing, and gaps are excluded.",
  source:"https://openstax.org/books/university-physics-volume-2/pages/1-6-mechanisms-of-heat-transfer",
  run:(thick,out)=>{
   const brick=.1/.72, ins=thick/1000/.04, flux=(20-out)/(brick+ins);
   return {metric:fmt(flux)+" W/m²",label:"Heat flowing through the wall",detail:"At the brick–insulation interface: "+fmt(20-flux*brick)+" °C.",thick,out,interface:20-flux*brick};
  }
 },
 "gear-ratio-lab":{
  name:"Gear Ratio Lab",tag:"MECHANICAL ENGINEERING",color:"#ffd280",kind:"gear",
  title:"Trade speed for torque.",summary:"Mesh two gears and watch the output spin faster or slower as you change the number of teeth.",
  inputs:[["Drive gear teeth",12,36,1,16,""],["Driven gear teeth",12,48,1,32,""]],
  notes:"The gears share a tooth pitch and are shown as schematic pitch circles with teeth. The input speed is fixed at 120 rpm. The driven gear turns in the opposite direction at 120 × drive teeth / driven teeth. Ideal torque scales by the inverse speed ratio.",
  source:"https://www.cs.cmu.edu/~rapidproto/mechanisms/chpt7.html",
  run:(a,b)=>({metric:fmt(120*a/b)+" rpm",label:"Driven gear speed",detail:"Ideal torque multiplier: "+fmt(b/a,2)+"×. The gears rotate in opposite directions.",a,b})
 },
 "echo-mapper":{
  name:"Echo Mapper",tag:"SENSING TECHNOLOGY",color:"#95f4ae",kind:"lidar",
  title:"Measure with a pulse.",summary:"Watch a simplified time-of-flight sensor turn the delay of a returning light pulse into distance.",
  inputs:[["Target range",5,100,1,54," m"],["Timing increment",.1,5,.1,1," ns"]],
  notes:"The pulse travels to the target and back. Distance is cΔt/2, using c = 299,792,458 m/s. The sensor rounds the round-trip delay to the nearest selected timing increment. Playback is slowed for viewing. Real systems also account for signal strength and sensor noise.",
  source:"https://oceanservice.noaa.gov/facts/lidar.html",
  run:(distance,resolution)=>{
   const time=2*distance/299792458*1e9, measured=Math.round(time/resolution)*resolution*299792458/2e9;
   return {metric:fmt(measured,2)+" m",label:"Range inferred from the rounded delay",detail:"True round-trip time: "+fmt(time,2)+" ns. Range error: "+fmt(measured-distance,3)+" m.",distance};
  }
 },
 "signal-repair":{
  name:"Signal Repair",tag:"ERROR-CORRECTING CODES",color:"#ffc2e2",kind:"bits",
  title:"Recover a noisy signal.",summary:"Send a bit through a noisy channel and see how repeating it changes the chance of a decoding error.",
  inputs:[["Bit flip probability",0,50,1,18," %"],["Repetition copies",1,9,2,5,""]],
  notes:"Each copy flips independently with probability p. Majority decoding fails when more than half the copies flip. The percentage sums those terms of the binomial distribution. Repetition adds redundancy and reduces the information sent per channel use.",
  source:"https://en.wikipedia.org/wiki/Repetition_code",
  run:(p,n)=>{
   const q=p/100;let c=1,error=0;
   for(let k=0;k<=n;k++){if(k>n/2)error+=c*q**k*(1-q)**(n-k);c=c*(n-k)/(k+1);}
   return {metric:fmt(100*error,3)+"%",label:"Probability of a wrong majority decision",detail:"One information bit uses "+n+" channel use"+(n===1?"":"s")+". The display draws one example transmission at a time.",p:q,n};
  }
 },
 "claim-cascade":{
  name:"Claim Cascade",tag:"CAPITAL STRUCTURE",color:"#ffc998",kind:"stack",
  title:"Watch claims get paid.",summary:"Allocate an enterprise’s recovery value to senior debt, subordinated debt, and equity in order of priority.",
  inputs:[["Value to distribute",0,200,1,110," $m"],["Senior claim",20,100,1,65," $m"]],
  notes:"This simplified priority waterfall pays the senior claim first, then a fixed $35 million subordinated claim, then equity. It assumes a single pool, no expenses, no competing priority classes, and no deviations from the modeled order.",
  source:"https://www.uscourts.gov/court-programs/bankruptcy/bankruptcy-basics",
  run:(value,senior)=>{
   const s=Math.min(value,senior), junior=Math.min(35,value-s), equity=value-s-junior;
   return {metric:usd(equity)+"m",label:"Residual distribution to equity",detail:"Senior: "+usd(s)+"m. Subordinated: "+usd(junior)+"m. Equity receives the remainder.",parts:[["Senior",s],["Subordinated",junior],["Equity",equity]]};
  }
 },
 "checkout-stock":{
  name:"Checkout Stock",tag:"INVENTORY ANALYTICS",color:"#bbecab",kind:"stock",
  title:"Order before demand arrives.",summary:"Set inventory for a single selling season and balance the cost of leftovers against missed sales.",
  inputs:[["Units to stock",0,220,1,118,""],["Salvage per leftover",0,9,.25,3," USD"]],
  notes:"Demand is uniformly distributed over the integers 60 through 180. Each unit costs $10, sells for $18, and earns the selected salvage value if unsold. Expected profit is averaged across all 121 demand outcomes. The illustration assumes no stockout penalties beyond missed revenue.",
  source:"https://en.wikipedia.org/wiki/Newsvendor_model",
  run:(n,salvage)=>{
   const profit=q=>Array.from({length:121},(_,i)=>{const sold=Math.min(q,60+i);return 18*sold+salvage*(q-sold)-10*q;}).reduce((a,b)=>a+b)/121;
   let optimal=0,best=-Infinity;
   const values=Array.from({length:221},(_,q)=>profit(q));
   for(let q=0;q<=220;q++){const value=values[q];if(value>best){best=value;optimal=q;}}
   return {metric:usd(profit(n)),label:"Expected profit at this order quantity",detail:"Best whole-unit order in this model: "+optimal+" units, with expected profit of "+usd(best)+".",n,optimal,values};
  }
 },
 "netting-network":{
  name:"Netting Network",tag:"PAYMENTS AND CLEARING",color:"#91e5ff",kind:"net",
  title:"Settle the difference.",summary:"Compare three directed obligations with the smaller set of payments needed to settle the same net positions.",
  inputs:[["A owes B",0,150,1,95," $k"],["B owes C",0,150,1,70," $k"]],
  notes:"C owes A a fixed $55,000. Each net balance is incoming minus outgoing obligations. The illustration assumes a common currency, simultaneous settlement and permission to net. It omits credit, operational, and legal constraints.",
  source:"https://www.bis.org/cpmi/publ/d00b.htm",
  run:(ab,bc)=>{
   const edges=[ab,bc,55],net=[55-ab,ab-bc,bc-55],gross=ab+bc+55,settlement=net.reduce((sum,x)=>sum+Math.max(0,x),0);
   return {metric:fmt(100*(gross-settlement)/gross)+"%",label:"Reduction in gross payment volume",detail:"Gross: "+usd(gross)+"k. Net settlement: "+usd(settlement)+"k.",edges,net};
  }
 },
 "precision-recall-studio":{
  name:"Precision–Recall Studio",tag:"AI MODEL EVALUATION",color:"#d7baff",kind:"scores",
  title:"Move the decision line.",summary:"Change a classifier’s threshold and see how false alarms and missed positives respond.",
  inputs:[["Decision threshold",0,100,1,59," %"],["Positive share",1,99,1,32," %"]],
  notes:"This illustrative scorer uses Beta(2,1) for positive scores and Beta(1,2) for negative scores. Recall is the fraction of positives flagged. Precision is the fraction of flags that are positive. At a threshold of 1 there are no flags, so precision is undefined.",
  source:"https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall",
  run:(threshold,prevalence)=>{
   const t=threshold/100,p=prevalence/100,recall=1-t*t,fpr=(1-t)**2,precision=p*recall/(p*recall+(1-p)*fpr);
   return {metric:Number.isNaN(precision)?"Undefined":fmt(precision*100)+"%",label:"Precision at this decision threshold",detail:"Recall: "+fmt(recall*100)+"%. False-positive rate: "+fmt(fpr*100)+"%.",t,p};
  }
 }
};
