'use strict';

(() => {
  const fieldRules = {
    principal: { label: 'Note principal', min: 0.01, max: Infinity, positive: true },
    rate: { label: 'Simple annual interest', min: 0, max: 100 },
    months: { label: 'Months outstanding', min: 0, max: 1200 },
    cap: { label: 'Valuation cap', min: 0.01, max: Infinity, positive: true },
    discount: { label: 'Discount', min: 0, max: 100 },
    valuation: { label: 'Pre-money valuation', min: 0.01, max: Infinity, positive: true },
    shares: { label: 'Fully diluted pre-round shares', min: 0.01, max: Infinity, positive: true },
    investment: { label: 'New-money investment', min: 0, max: Infinity }
  };
  const form = document.getElementById('noteForm');
  const resetButton = document.getElementById('resetButton');
  const byId = (id) => document.getElementById(id);
  const outputIds = ['accruedBalance', 'accruedDetail', 'priceBasis', 'basisTag', 'conversionPrice', 'capPriceLabel', 'discountPriceLabel', 'roundPriceLabel', 'priceChartText', 'conversionShares', 'newMoneyShares', 'postRoundShares', 'noteOwnership', 'existingOwnership', 'newOwnership', 'ownershipText'];
  const initial = Object.fromEntries(Object.keys(fieldRules).map((id) => [id, byId(id).value]));
  const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const number0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const pct1 = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function formatMoney(value) {
    return Number.isFinite(value) ? usd0.format(value) : 'Unavailable';
  }
  function formatPrice(value) {
    return Number.isFinite(value) ? usd2.format(value) : 'Unavailable';
  }
  function formatShares(value) {
    return Number.isFinite(value) ? number0.format(value) : 'Unavailable';
  }
  function setText(id, text) {
    const element = byId(id);
    if (element) element.textContent = text;
  }
  function setValid(id, message) {
    const input = byId(id);
    const error = byId(`${id}Error`);
    input.classList.toggle('invalid', Boolean(message));
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (error) error.textContent = message;
  }
  function readValues() {
    const values = {};
    let valid = true;
    for (const [id, rule] of Object.entries(fieldRules)) {
      const input = byId(id);
      const raw = input.value.trim();
      const value = raw === '' ? NaN : Number(raw);
      let message = '';
      if (!Number.isFinite(value)) {
        message = `${rule.label} must be a finite number.`;
      } else if (value < rule.min || value > rule.max || (rule.positive && value <= 0)) {
        message = rule.max === Infinity
          ? `${rule.label} must be ${rule.positive ? 'greater than zero' : 'zero or more'}.`
          : `${rule.label} must be between ${rule.min} and ${rule.max}${id === 'rate' || id === 'discount' ? '%' : id === 'months' ? ' months' : ''}.`;
      }
      setValid(id, message);
      if (message) valid = false;
      else values[id] = value;
    }
    return { valid, values };
  }
  function setUnavailable(reason = 'Correct the highlighted input(s) to see a calculation.') {
    document.body.classList.add('is-invalid');
    for (const id of outputIds) setText(id, 'Unavailable');
    setText('accruedDetail', reason);
    setText('priceChartText', 'Price comparison unavailable until all inputs and derived prices are valid.');
    setText('ownershipText', 'Post-round ownership is unavailable until all inputs and derived values are valid.');
    byId('priceChart').setAttribute('aria-label', 'Conversion price comparison chart unavailable until all inputs and derived prices are valid.');
    byId('ownershipBar').setAttribute('aria-label', 'Post-round ownership chart unavailable until all inputs and derived values are valid.');
    ['ownershipNoteBar', 'ownershipExistingBar', 'ownershipNewBar'].forEach((id) => { byId(id).style.width = '0%'; });
    byId('priceMarker').style.left = '0%';
    ['tick-cap', 'tick-discount', 'tick-round'].forEach((className) => { document.querySelector(`.${className}`).style.left = '0%'; });
  }
  function calculate() {
    const { valid, values } = readValues();
    if (!valid) {
      setUnavailable();
      return;
    }
    const { principal, rate, months, cap, discount, valuation, shares, investment } = values;
    const accrued = principal * (1 + (rate / 100) * (months / 12));
    const roundPrice = valuation / shares;
    const capPrice = cap / shares;
    const discountPrice = roundPrice * (1 - discount / 100);
    const candidates = [
      { label: 'Valuation cap', tag: 'CAP SETS PRICE', value: capPrice },
      { label: 'Discount', tag: 'DISCOUNT SETS PRICE', value: discountPrice },
      { label: 'Priced-round price', tag: 'ROUND PRICE SETS', value: roundPrice }
    ];
    const chosen = candidates.reduce((lowest, item) => item.value < lowest.value ? item : lowest, candidates[0]);
    const conversionPrice = chosen.value;
    const noteShares = accrued / conversionPrice;
    const newShares = investment / roundPrice;
    const postShares = shares + noteShares + newShares;
    const ownership = [noteShares / postShares, shares / postShares, newShares / postShares];
    const numbers = [accrued, roundPrice, capPrice, discountPrice, conversionPrice, noteShares, newShares, postShares, ...ownership];
    if (numbers.some((n) => !Number.isFinite(n)) || conversionPrice <= 0 || roundPrice <= 0 || postShares <= 0) {
      setUnavailable('The resulting values are outside the range this illustration can represent.');
      return;
    }
    document.body.classList.remove('is-invalid');
    const interest = accrued - principal;
    setText('accruedBalance', formatMoney(accrued));
    setText('accruedDetail', `${formatMoney(principal)} principal + ${formatMoney(interest)} simple interest`);
    setText('priceBasis', chosen.label);
    setText('basisTag', chosen.tag);
    const conversionElement = byId('conversionPrice');
    conversionElement.replaceChildren(document.createTextNode(formatPrice(conversionPrice) + ' '));
    const perShare = document.createElement('span');
    perShare.textContent = '/ share';
    conversionElement.append(perShare);
    setText('capPriceLabel', formatPrice(capPrice));
    setText('discountPriceLabel', formatPrice(discountPrice));
    setText('roundPriceLabel', formatPrice(roundPrice));
    setText('conversionShares', formatShares(noteShares));
    setText('newMoneyShares', formatShares(newShares));
    setText('postRoundShares', formatShares(postShares));
    setText('noteOwnership', pct1.format(ownership[0]));
    setText('existingOwnership', pct1.format(ownership[1]));
    setText('newOwnership', pct1.format(ownership[2]));
    setText('ownershipText', `Illustrative post-round ownership: note holders ${pct1.format(ownership[0])}, pre-round holders ${pct1.format(ownership[1])}, new-money investors ${pct1.format(ownership[2])}.`);
    const maxPrice = Math.max(capPrice, discountPrice, roundPrice);
    const pct = (price) => maxPrice > 0 ? (price / maxPrice) * 100 : 0;
    const capPosition = pct(capPrice);
    const discountPosition = pct(discountPrice);
    const roundPosition = pct(roundPrice);
    byId('priceMarker').style.left = `${Math.min(100, Math.max(0, pct(conversionPrice)))}%`;
    document.querySelector('.tick-cap').style.left = `${Math.min(100, Math.max(0, capPosition))}%`;
    document.querySelector('.tick-discount').style.left = `${Math.min(100, Math.max(0, discountPosition))}%`;
    document.querySelector('.tick-round').style.left = `${Math.min(100, Math.max(0, roundPosition))}%`;
    byId('priceChart').setAttribute('aria-label', `Conversion price comparison: cap ${formatPrice(capPrice)} per share; discount ${formatPrice(discountPrice)} per share; round ${formatPrice(roundPrice)} per share. Lowest is ${chosen.label} at ${formatPrice(conversionPrice)} per share.`);
    setText('priceChartText', `${chosen.label} is lowest; it sets the conversion price in this simplified model.`);
    const widths = ownership.map((share) => share * 100);
    ['ownershipNoteBar', 'ownershipExistingBar', 'ownershipNewBar'].forEach((id, index) => { byId(id).style.width = `${widths[index]}%`; });
    byId('ownershipBar').setAttribute('aria-label', `Post-round ownership: note holders ${pct1.format(ownership[0])}, pre-round holders ${pct1.format(ownership[1])}, new-money investors ${pct1.format(ownership[2])}.`);
  }
  form.addEventListener('input', calculate);
  form.addEventListener('change', calculate);
  resetButton.addEventListener('click', () => {
    for (const [id, value] of Object.entries(initial)) byId(id).value = value;
    calculate();
    byId('principal').focus();
  });
  calculate();
})();
