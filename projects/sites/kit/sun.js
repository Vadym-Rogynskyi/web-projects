// NOAA solar-position equations (shared). Returns altitude, azimuth, sunrise/sunset and more.
const R2D = 180 / Math.PI, D2R = Math.PI / 180;
export function solar(date, lat, lon) {
  const jd = date.getTime() / 86400000 + 2440587.5, T = (jd - 2451545) / 36525;
  const L0 = ((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360 + 360) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * D2R) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * D2R) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * D2R) * 0.000289;
  const om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * D2R);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60, eps = eps0 + 0.00256 * Math.cos(om * D2R);
  const decl = Math.asin(Math.sin(eps * D2R) * Math.sin(lam * D2R)) * R2D;
  const y = Math.tan(eps * D2R / 2) ** 2;
  const eot = 4 * R2D * (y * Math.sin(2 * L0 * D2R) - 2 * e * Math.sin(M * D2R) + 4 * e * y * Math.sin(M * D2R) * Math.cos(2 * L0 * D2R) - 0.5 * y * y * Math.sin(4 * L0 * D2R) - 1.25 * e * e * Math.sin(2 * M * D2R));
  const utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const tst = ((utcMin + eot + 4 * lon) % 1440 + 1440) % 1440;
  const ha = tst / 4 - 180;
  const cz = Math.sin(lat * D2R) * Math.sin(decl * D2R) + Math.cos(lat * D2R) * Math.cos(decl * D2R) * Math.cos(ha * D2R);
  const alt = 90 - Math.acos(Math.max(-1, Math.min(1, cz))) * R2D;
  let az = Math.atan2(Math.sin(ha * D2R), Math.cos(ha * D2R) * Math.sin(lat * D2R) - Math.tan(decl * D2R) * Math.cos(lat * D2R)) * R2D + 180;
  az = (az + 360) % 360;
  const cosH0 = Math.cos(90.833 * D2R) / (Math.cos(lat * D2R) * Math.cos(decl * D2R)) - Math.tan(lat * D2R) * Math.tan(decl * D2R);
  const noonUtc = 720 - 4 * lon - eot;
  const day0 = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const h0 = Math.abs(cosH0) <= 1 ? Math.acos(cosH0) * R2D : null;
  return { alt, az, decl, eot, tst, noon: new Date(day0 + noonUtc * 60000), rise: h0 === null ? null : new Date(day0 + (noonUtc - 4 * h0) * 60000), set: h0 === null ? null : new Date(day0 + (noonUtc + 4 * h0) * 60000), dayLen: h0 === null ? (cosH0 < -1 ? 24 : 0) : (8 * h0) / 60 };
}

