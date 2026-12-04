function renderComparison(current) {
  const svg = document.getElementById('chart');
  const baseline = Number(range.defaultValue);
  const minimum = Number(range.min);
  const maximum = Number(range.max);
  const increment = Number(range.step);
  const samples = Array.from({length: Math.round((maximum-minimum)/increment)+1}, (_, i) => measure(minimum+i*increment));
  const low = Math.min(...samples), high = Math.max(...samples);
  const x = value => 54 + 372*(value-minimum)/(maximum-minimum);
  const y = value => 124 - 105*(value-low)/(high-low || 1);
  const number = value => value.toLocaleString('en-US', {maximumFractionDigits:2});
  const discrete = ['packing-room','stack-height'].some(slug=>location.pathname.includes(slug));
  const points = samples.map((value,i) => {
    const xpos = x(minimum+i*increment);
    return i === 0 ? 'M'+xpos+' '+y(value) : (discrete?'H'+xpos+' V'+y(value):'L'+xpos+' '+y(value));
  }).join(' ');
  const value = measure(current);
  const delta = value-measure(baseline);
  const unit = document.querySelector('#result + span').textContent;
  const grid = [low,(low+high)/2,high].map(val=>`<path d="M54 ${y(val)}h372" stroke="#c6ccc4"/><text x="47" y="${y(val)+4}" text-anchor="end" fill="#46504c" font-size="10">${number(val)}</text>`).join('');
  svg.innerHTML = grid+`<path d="${points} L426 124H54Z" fill="#17594b15"/><path d="${points}" fill="none" stroke="#286956" stroke-width="2.5"/><path d="M${x(current)} 12V127" stroke="#697b73" stroke-dasharray="3 4"/><circle cx="${x(current)}" cy="${y(value)}" r="5" fill="#172b24" stroke="white" stroke-width="2"/>`;
  document.getElementById('comparison').textContent = (delta>0?'+':'')+number(delta)+' '+unit+' compared with the starting setting of '+baseline+' '+CFG.unit+'.';
  document.querySelectorAll('[data-value]').forEach(button=>button.setAttribute('aria-pressed',Number(button.dataset.value)===current));
}
document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('[data-value]').forEach(button=>button.addEventListener('click',()=>{
    range.value=button.dataset.value;
    range.dispatchEvent(new Event('input'));
  }));
});
