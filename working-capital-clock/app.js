(() => {
  'use strict';

  const fields = [
    'revenue', 'cogs', 'year-days', 'receivables', 'inventory', 'payables',
    'target-dso', 'target-dio', 'target-dpo'
  ];
  const $ = (id) => document.getElementById(id);
  const inputs = Object.fromEntries(fields.map((id) => [id, $(id)]));
  const errorEl = $('input-error');
  const unavailable = 'N/A';
  const money = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0
  });
  const days = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 1, maximumFractionDigits: 1
  });
  const fmtMoney = (value) => Number.isFinite(value) ? money.format(value) : unavailable;
  const fmtDays = (value) => Number.isFinite(value) ? days.format(value) : unavailable;
  const setText = (id, value) => { $(id).textContent = value; };
  const setEffect = (id, value) => {
    const node = $(id);
    node.textContent = Number.isFinite(value) ? `${value > 0 ? '+' : ''}${money.format(value)}` : unavailable;
    node.classList.toggle('positive', Number.isFinite(value) && value > 0.005);
    node.classList.toggle('negative', Number.isFinite(value) && value < -0.005);
  };
  const circumference = (radius) => 2 * Math.PI * radius;
  const setArc = (id, radius, amount, scale, offset = 0) => {
    const el = $(id);
    const length = circumference(radius);
    if (!Number.isFinite(amount) || !Number.isFinite(scale) || scale <= 0) {
      el.setAttribute('stroke-dasharray', `0 ${length}`);
      el.setAttribute('stroke-dashoffset', '0');
      el.style.opacity = '0.2';
      return;
    }
    const segment = Math.max(0, Math.min(1, amount / scale)) * length;
    const startOffset = (offset / scale) * length;
    el.setAttribute('stroke-dasharray', `${segment} ${length}`);
    el.setAttribute('stroke-dashoffset', `${-startOffset}`);
    el.style.opacity = segment > 0 ? '1' : '0.2';
  };

  function clearOutputs() {
    ['dso-value', 'dio-value', 'dpo-value', 'ccc-value', 'clock-value', 'nowc-value',
      'release-value', 'target-nowc-value', 'bridge-ar-current', 'bridge-ar-target',
      'bridge-ar-effect', 'bridge-inv-current', 'bridge-inv-target', 'bridge-inv-effect',
      'bridge-ap-current', 'bridge-ap-target', 'bridge-ap-effect', 'bridge-nowc-current',
      'bridge-nowc-target', 'bridge-net-effect'].forEach((id) => setText(id, unavailable));
    ['bridge-ar-effect', 'bridge-inv-effect', 'bridge-ap-effect', 'bridge-net-effect'].forEach((id) => {
      $(id).classList.remove('positive', 'negative');
    });
    setText('release-subtitle', 'Unavailable while an input is invalid');
    setText('target-nowc-detail', 'Resolve invalid inputs to calculate');
    setText('chart-note', 'Correct invalid inputs to restore the timeline.');
    $('clock-desc').textContent = 'Timeline unavailable because one or more inputs are invalid.';
    setArc('arc-dso', 105, NaN, NaN);
    setArc('arc-dio', 105, NaN, NaN);
    setArc('arc-dpo', 84, NaN, NaN);
    $('ccc-marker').style.transform = 'rotate(0deg)';
    $('input-error').classList.add('has-error');
  }

  function update() {
    let invalid = false;
    const vals = {};
    fields.forEach((id) => {
      const input = inputs[id];
      const value = input.valueAsNumber;
      const isDaysBasis = id === 'year-days';
      const bad = !Number.isFinite(value) || value < 0 || (isDaysBasis && value <= 0);
      input.setAttribute('aria-invalid', String(bad));
      input.setCustomValidity(bad ? (isDaysBasis ? 'Enter a finite number greater than zero.' : 'Enter a finite number of zero or greater.') : '');
      vals[id] = value;
      invalid ||= bad;
    });
    if (invalid) {
      errorEl.textContent = 'Enter finite, non-negative values in every field. Days per year must be greater than zero.';
      clearOutputs();
      return;
    }
    errorEl.textContent = '';
    errorEl.classList.remove('has-error');

    const revenue = vals.revenue;
    const cogs = vals.cogs;
    const yearDays = vals['year-days'];
    const ar = vals.receivables;
    const inventory = vals.inventory;
    const ap = vals.payables;
    const targetDso = vals['target-dso'];
    const targetDio = vals['target-dio'];
    const targetDpo = vals['target-dpo'];

    const dso = revenue > 0 ? ar / revenue * yearDays : NaN;
    const dio = cogs > 0 ? inventory / cogs * yearDays : NaN;
    const dpo = cogs > 0 ? ap / cogs * yearDays : NaN;
    const ccc = Number.isFinite(dso) && Number.isFinite(dio) && Number.isFinite(dpo) ? dso + dio - dpo : NaN;
    const nowc = ar + inventory - ap;
    const targetAr = revenue > 0 ? targetDso * revenue / yearDays : NaN;
    const targetInventory = cogs > 0 ? targetDio * cogs / yearDays : NaN;
    const targetAp = cogs > 0 ? targetDpo * cogs / yearDays : NaN;
    const targetNowc = Number.isFinite(targetAr) && Number.isFinite(targetInventory) && Number.isFinite(targetAp)
      ? targetAr + targetInventory - targetAp : NaN;
    const cashRelease = Number.isFinite(targetNowc) ? nowc - targetNowc : NaN;
    const arEffect = Number.isFinite(targetAr) ? ar - targetAr : NaN;
    const invEffect = Number.isFinite(targetInventory) ? inventory - targetInventory : NaN;
    const apEffect = Number.isFinite(targetAp) ? targetAp - ap : NaN;

    setText('dso-value', fmtDays(dso));
    setText('dio-value', fmtDays(dio));
    setText('dpo-value', fmtDays(dpo));
    setText('ccc-value', fmtDays(ccc));
    setText('clock-value', Number.isFinite(ccc) ? fmtDays(ccc) : 'N/A');
    setText('nowc-value', fmtMoney(nowc));
    setText('release-value', fmtMoney(cashRelease));
    setText('target-nowc-value', fmtMoney(targetNowc));
    setText('release-subtitle', Number.isFinite(cashRelease)
      ? (cashRelease >= 0 ? 'Potential cash freed vs. current' : 'Potential additional cash tied up')
      : 'Unavailable: zero annual revenue or COGS');
    setText('target-nowc-detail', Number.isFinite(targetNowc)
      ? 'Implied by target day assumptions' : 'Target balance unavailable at zero flow');

    setText('bridge-ar-current', fmtMoney(ar));
    setText('bridge-ar-target', fmtMoney(targetAr));
    setEffect('bridge-ar-effect', arEffect);
    setText('bridge-inv-current', fmtMoney(inventory));
    setText('bridge-inv-target', fmtMoney(targetInventory));
    setEffect('bridge-inv-effect', invEffect);
    setText('bridge-ap-current', fmtMoney(ap));
    setText('bridge-ap-target', fmtMoney(targetAp));
    setEffect('bridge-ap-effect', apEffect);
    setText('bridge-nowc-current', fmtMoney(nowc));
    setText('bridge-nowc-target', fmtMoney(targetNowc));
    setEffect('bridge-net-effect', cashRelease);

    if (Number.isFinite(dso) && Number.isFinite(dio) && Number.isFinite(dpo) && Number.isFinite(ccc)) {
      const scale = Math.max(dso + dio, dpo, Math.abs(ccc), 1);
      setArc('arc-dso', 105, dso, scale, 0);
      setArc('arc-dio', 105, dio, scale, dso);
      setArc('arc-dpo', 84, dpo, scale, 0);
      $('ccc-marker').style.transform = `rotate(${(ccc / scale) * 360}deg)`;
      const note = `Outer track: DSO ${fmtDays(dso)} days then DIO ${fmtDays(dio)} days. Middle track: DPO ${fmtDays(dpo)} days. Arc scale: ${fmtDays(scale)} days per full turn; the orange marker shows signed CCC.`;
      setText('chart-note', note);
      $('clock-desc').textContent = `Outer ring shows ${fmtDays(dso)} DSO days followed by ${fmtDays(dio)} DIO days. Middle ring shows ${fmtDays(dpo)} DPO days. The orange marker indicates a cash conversion cycle of ${fmtDays(ccc)} days.`;
    } else {
      setArc('arc-dso', 105, NaN, NaN);
      setArc('arc-dio', 105, NaN, NaN);
      setArc('arc-dpo', 84, NaN, NaN);
      $('ccc-marker').style.transform = 'rotate(0deg)';
      setText('chart-note', 'Cycle timeline unavailable where annual revenue or COGS is zero; the affected ratio has a zero denominator.');
      $('clock-desc').textContent = 'Cycle timeline unavailable where annual revenue or COGS is zero because a ratio denominator is zero.';
    }
  }

  fields.forEach((id) => inputs[id].addEventListener('input', update));
  $('reset-button').addEventListener('click', () => {
    const example = {
      revenue: '12000000', cogs: '7200000', 'year-days': '365',
      receivables: '1800000', inventory: '1250000', payables: '900000',
      'target-dso': '45', 'target-dio': '50', 'target-dpo': '55'
    };
    Object.entries(example).forEach(([id, value]) => { inputs[id].value = value; });
    update();
    inputs.revenue.focus();
  });

  update();
})();
