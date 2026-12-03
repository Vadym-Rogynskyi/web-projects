"use strict";
const range = n => Array.from({length:n},(_,i)=>i);
const round = (n,d=1) => Number(n.toFixed(d)).toLocaleString("en-US",{maximumFractionDigits:d});
const money = n => "$"+round(n,0);
const pct = n => round(n)+"%";
const specs = {
  "vector-vault":{
    title:"Vector Vault",group:"AI",color:"#9bf2dd",shape:"bars",tag:"SEMANTIC RETRIEVAL",
    hook:"Find the nearest meaning.",description:"Move a query through a small embedding space and see which example documents a retrieval system would return.",
    controls:[["Query direction",0,360,1,32,"°"],["Results to retrieve",1,6,1,3,""]],
    axis:"Documents ranked by similarity",unit:"Cosine similarity",source:"https://developers.google.com/machine-learning/clustering/dnn-clustering/supervised-similarity",
    notes:"Each illustrative document is assigned a fixed unit vector in two dimensions. Cosine similarity is the dot product of normalized vectors. Real embedding systems learn their vectors and typically use many more dimensions.",
    run(direction,k){
      const docs=[["Battery storage",18],["Power grids",48],["Wind farms",76],["Loan pricing",143],["Bond yields",177],["Medical imaging",227],["Neural networks",284],["Data centers",331]];
      const scores=docs.map(([name,angle])=>({name,value:Math.cos((direction-angle)*Math.PI/180)})).sort((a,b)=>b.value-a.value);
      return {series:[{name:"Cosine score",values:scores.map(s=>s.value)}],labels:scores.map(s=>s.name),highlight:k,metric:round(scores[0].value,3),caption:scores[0].name+" ranks first",detail:"Retrieved: "+scores.slice(0,k).map(s=>s.name).join(", ")+"."};
    }
  },
  "token-thermostat":{
    title:"Token Thermostat",group:"AI",color:"#ffc78d",shape:"bars",tag:"LANGUAGE MODEL SAMPLING",
    hook:"Turn up the temperature.",description:"See how temperature and nucleus sampling reshape the odds of a model’s next token.",
    controls:[["Temperature",.1,2.5,.05,.75,""],["Top-p threshold",.1,1,.01,.9,""]],
    axis:"Candidate continuations",unit:"Probability (%)",source:"https://arxiv.org/abs/1904.09751",
    notes:"The logits are fixed teaching examples. Temperature divides each logit before softmax. Top-p keeps the smallest ranked prefix exceeding or reaching the threshold, then renormalizes that prefix.",
    run(t,p){
      const logits=[2.5,2.1,1.5,.9,.4,-.2,-.8];
      const e=logits.map(x=>Math.exp((x-logits[0])/t));const sum=e.reduce((a,b)=>a+b);
      const original=e.map(x=>x/sum);let cumulative=0,kept=0;
      while(kept<original.length&&cumulative+1e-12<p)cumulative+=original[kept++];
      const sampled=original.map((x,i)=>i<kept?100*x/cumulative:0);
      return {series:[{name:"After top-p",values:sampled}],labels:["quiet","bright","cold","clear","long","warm","still"],metric:pct(sampled[0]),caption:"Chance of the leading token",detail:kept+" of 7 candidate tokens remain after nucleus sampling."};
    }
  },
  "precision-forge":{
    title:"Precision Forge",group:"AI",color:"#ffa9d3",shape:"line",tag:"MODEL QUANTIZATION",
    hook:"Compress the weights.",description:"Compare a floating-point signal with its quantized version and measure the storage–error tradeoff.",
    controls:[["Bits per sample",2,8,1,4," bits"],["Signal amplitude",.25,1,.01,.9,""]],
    axis:"Sample index",unit:"Weight value",source:"https://huggingface.co/docs/transformers/main/quantization/overview",
    notes:"The model uses uniform affine quantization across the fixed range −1 to 1. Ideal storage assumes packed bits per sample and excludes scales, metadata, alignment, and other runtime overhead.",
    run(bits,amp){
      const levels=2**bits-1;
      const exact=range(48).map(i=>amp*(.67*Math.sin(i*.21)+.28*Math.sin(i*.78)));
      const compressed=exact.map(x=>2*Math.round((x+1)*levels/2)/levels-1);
      const rmse=Math.sqrt(exact.reduce((sum,x,i)=>sum+(x-compressed[i])**2,0)/exact.length);
      return {series:[{name:"Original",values:exact},{name:"Quantized",values:compressed}],metric:round(rmse,4),caption:"Root-mean-square error",detail:round(32/bits,2)+"× ideal storage reduction versus 32-bit floating point."};
    }
  },
  "descent-studio":{
    title:"Descent Studio",group:"AI",color:"#c4acff",shape:"line",tag:"MACHINE LEARNING OPTIMIZATION",
    hook:"Train against a loss.",description:"Adjust the learning rate and see gradient descent converge, oscillate, or run away on a simple loss surface.",
    controls:[["Learning rate",.02,1.25,.01,.24,""],["Starting weight",-4,4,.1,3.5,""]],
    axis:"Training step",unit:"log₁₀(1 + loss)",source:"https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent",
    notes:"The illustrative loss is L(w) = (w − 1)², with derivative 2(w − 1). Every update subtracts the learning rate multiplied by that derivative. The plot compresses large losses with a logarithmic transform.",
    run(rate,start){
      let w=start;
      const losses=range(31).map(()=>{const loss=(w-1)**2;w-=rate*2*(w-1);return loss;});
      return {series:[{name:"Training loss",values:losses.map(v=>Math.log10(1+v))}],metric:round(losses.at(-1),5),caption:"Loss after 30 steps",detail:rate===1?"At this rate, the error changes sign each step without shrinking.":rate>1?"Above a learning rate of 1, any nonzero error grows.":"For rates between 0 and 1, the error shrinks with each step."};
    }
  },
  "edge-relay":{
    title:"Edge Relay",group:"TECHNOLOGY",color:"#a4ceff",shape:"bars",tag:"EDGE VS CLOUD INFERENCE",
    hook:"Race the round trip.",description:"Compare the time to run an AI request locally or send it to a remote inference service.",
    controls:[["Network round trip",0,240,1,65," ms"],["Local compute",10,240,1,85," ms"]],
    axis:"Execution route",unit:"Latency (ms)",source:"https://www.ibm.com/think/topics/edge-computing",
    notes:"This additive latency budget uses a 35 ms cloud inference time, 15 ms cloud serialization and queue allowance, and 8 ms local preparation. These are assumptions. Actual workloads, network jitter, bandwidth, and model quality vary.",
    run(network,local){
      const edge=8+local, cloud=network+50;
      return {series:[{name:"Total latency",values:[edge,cloud]}],labels:["On-device","Cloud"],metric:round(Math.min(edge,cloud),0)+" ms",caption:edge===cloud?"Both routes tie":edge<cloud?"On-device is faster":"Cloud is faster",detail:"Cloud and on-device tie when network round-trip latency equals local compute minus 42 ms. A negative result means on-device already leads at zero network latency."};
    }
  },
  "duration-deck":{
    title:"Duration Deck",group:"FINANCE",color:"#9df0a8",shape:"line",tag:"FIXED-INCOME RISK",
    hook:"Watch bond prices bend.",description:"Reprice a coupon bond across different yields and see why longer maturities can amplify rate movements.",
    controls:[["Maturity",1,30,1,10," years"],["Annual coupon",0,10,.25,4," %"]],
    axis:"Yield from 0% to 12%",unit:"Price per $100 face",source:"https://www.investor.gov/introduction-investing/investing-basics/investment-products/bonds-or-fixed-income-products",
    notes:"The bond pays annual coupons and returns $100 at maturity. Price is the sum of discounted cash flows. The model excludes default risk, taxes, call features, and trading costs.",
    run(years,coupon){
      const price=y=>range(years).reduce((total,i)=>total+(coupon+(i===years-1?100:0))/(1+y)**(i+1),0);
      const values=range(49).map(i=>price(i/400));
      return {series:[{name:"Bond price",values}],metric:"$"+round(price(.05),2),caption:"Price at a 5% yield",detail:"At a 6% yield the same bond is worth $"+round(price(.06),2)+" per $100 face value."};
    }
  },
  "correlation-gap":{
    title:"Correlation Gap",group:"FINANCE",color:"#f9cc7b",shape:"line",tag:"PORTFOLIO RISK",
    hook:"Diversify the movement.",description:"See how the correlation between two assets changes the volatility of a blended portfolio.",
    controls:[["Correlation", -1,1,.01,.15,""],["Weight in asset A",0,100,1,55," %"]],
    axis:"Weight in asset A from 0% to 100%",unit:"Annual volatility (%)",source:"https://www.investor.gov/introduction-investing/getting-started/asset-allocation",
    notes:"The two assumed annual volatilities are 22% and 12%. Portfolio variance includes both weighted variances and the covariance term. The simulation concerns volatility and makes no prediction about returns.",
    run(rho,weight){
      const vol=w=>Math.sqrt(Math.max(0,(w*22)**2+((1-w)*12)**2+2*w*(1-w)*rho*22*12));
      const x=weight/100;
      return {series:[{name:"Portfolio volatility",values:range(51).map(i=>vol(i/50))}],marker:x,metric:pct(vol(x)),caption:"At your chosen allocation",detail:"Asset A volatility is 22%; asset B volatility is 12%. Correlation controls how much their movements offset."};
    }
  },
  "purchasing-power":{
    title:"Purchasing Power",group:"FINANCE",color:"#ffae8c",shape:"line",tag:"INFLATION AND REAL VALUE",
    hook:"Follow the money’s value.",description:"Compare a growing account balance with what that balance could buy after inflation.",
    controls:[["Annual nominal growth",0,12,.25,5," %"],["Annual inflation",0,12,.25,3," %"]],
    axis:"Years from 0 to 30",unit:"Dollars",source:"https://www.bls.gov/cpi/",
    notes:"Starting balance is $10,000. Real value is nominal dollars divided by the compounded price index. Rates remain fixed for the illustration; there are no fees, taxes, additions, or withdrawals.",
    run(growth,inflation){
      const nominal=range(31).map(i=>10000*(1+growth/100)**i);
      const real=nominal.map((v,i)=>v/(1+inflation/100)**i);
      return {series:[{name:"Nominal balance",values:nominal},{name:"Today’s dollars",values:real}],metric:money(real[30]),caption:"Purchasing power after 30 years",detail:"The nominal balance is "+money(nominal[30])+". The annual real growth rate is "+pct(100*((1+growth/100)/(1+inflation/100)-1))+"."};
    }
  },
  "hedge-crossing":{
    title:"Hedge Crossing",group:"FINANCE",color:"#adddf3",shape:"line",tag:"CURRENCY EXPOSURE",
    hook:"Lock in part of the rate.",description:"Compare unhedged and partially hedged foreign-currency revenue across a range of exchange rates.",
    controls:[["Hedge share",0,100,1,60," %"],["Forward rate",.8,1.4,.01,1.08," USD/EUR"]],
    axis:"Settlement spot from $0.75 to $1.50 per euro",unit:"USD proceeds",source:"https://www.cmegroup.com/education/courses/introduction-to-fx/understanding-fx-forwards.html",
    notes:"A hypothetical €100,000 payment is converted partly at a contracted forward rate and partly at the settlement spot rate. The illustration excludes fees, collateral, credit risk, and any variation in payment size.",
    run(hedge,forward){
      const h=hedge/100;
      const plain=range(41).map(i=>100000*(.75+.75*i/40));
      const hedged=plain.map(v=>(1-h)*v+h*100000*forward);
      return {series:[{name:"Unhedged",values:plain},{name:"Hedged",values:hedged}],metric:money(hedged.at(-1)-hedged[0]),caption:"Hedged proceeds range",detail:"Across the modeled rates, the unhedged proceeds range spans $75,000. A full hedge makes proceeds flat."};
    }
  },
  "cash-runway":{
    title:"Cash Runway",group:"FINANCE",color:"#e8b9ff",shape:"line",tag:"CASH FLOW SCENARIOS",
    hook:"See when cash runs out.",description:"Stress-test a simple cash forecast by changing monthly expenses and revenue growth.",
    controls:[["Monthly expenses",10000,70000,1000,40000," USD"],["Monthly revenue growth",-10,15,.5,4," %"]],
    axis:"Months from 0 to 24",unit:"Ending cash (USD)",source:"https://www.sba.gov/business-guide/manage-your-business/manage-your-finances",
    notes:"The model starts with $250,000 cash and $20,000 in first-month revenue. Expenses are constant while revenue compounds monthly. Negative cash is a financing gap; the model does not assume borrowing.",
    run(expense,growth){
      let cash=250000;
      const values=[cash,...range(24).map(i=>cash+=20000*(1+growth/100)**i-expense)];
      const deficit=values.findIndex(v=>v<0);
      return {series:[{name:"Ending cash",values}],marker:deficit>=0?deficit/24:null,metric:deficit<0?"24+ months":"Month "+deficit,caption:deficit<0?"No deficit within the forecast":"First month with a cash deficit",detail:"Month 24 ending cash: "+money(values.at(-1))+"."};
    }
  }
};
