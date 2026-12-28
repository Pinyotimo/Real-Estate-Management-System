// Approximate map positions without a geocoding service.
// 1) A Google Maps link with "@lat,lng", "q=lat,lng" or "ll=lat,lng" is used as is.
// 2) Otherwise the estate, then the county, is looked up in the tables below.
// Positions from the tables are marked approximate, and the map shows an area
// rather than an exact pin, which also protects the tenant's exact address.

const ESTATES = {
  kilimani: [-1.2921, 36.7856],
  kileleshwa: [-1.2808, 36.7869],
  westlands: [-1.2676, 36.8108],
  lavington: [-1.2786, 36.7697],
  karen: [-1.3197, 36.7073],
  "upper hill": [-1.2989, 36.8129],
  "south b": [-1.3112, 36.8366],
  "south c": [-1.3192, 36.8259],
  langata: [-1.3343, 36.7769],
  parklands: [-1.2622, 36.8156],
  runda: [-1.2181, 36.8131],
  "adams arcade": [-1.3004, 36.7781],
  hurlingham: [-1.2967, 36.7944],
  kasarani: [-1.2236, 36.8986],
  roysambu: [-1.2186, 36.8869],
  embakasi: [-1.3233, 36.8986],
  donholm: [-1.2963, 36.8925],
  "buruburu": [-1.2867, 36.8756],
  ruaka: [-1.2086, 36.7756],
  kitengela: [-1.4733, 36.9617],
  syokimau: [-1.3648, 36.9327],
  rongai: [-1.3964, 36.7449],
  thika: [-1.0333, 37.0693],
  kikuyu: [-1.2464, 36.6628],
  ruiru: [-1.1466, 36.9601],
  juja: [-1.1029, 37.0144],
  nyali: [-4.0225, 39.7136],
  bamburi: [-3.9894, 39.7278],
  milimani: [-0.2956, 36.0583],
};

const COUNTIES = {
  nairobi: [-1.2864, 36.8172],
  kiambu: [-1.1714, 36.8356],
  machakos: [-1.5177, 37.2634],
  kajiado: [-1.8524, 36.7768],
  mombasa: [-4.0435, 39.6682],
  kisumu: [-0.0917, 34.768],
  nakuru: [-0.3031, 36.08],
  "uasin gishu": [0.5143, 35.2698],
  nyeri: [-0.4201, 36.9476],
  kilifi: [-3.6305, 39.8499],
  kakamega: [0.2827, 34.7519],
  meru: [0.0463, 37.6559],
  kisii: [-0.6817, 34.7667],
  migori: [-1.0634, 34.4731],
  embu: [-0.5389, 37.4596],
  kericho: [-0.3689, 35.2863],
  laikipia: [0.0167, 36.9667],
  murang_a: [-0.7839, 37.0400],
};

const norm = (s) => String(s || "").trim().toLowerCase().replace(/'/g, "_");

const fromLink = (link) => {
  if (!link) return null;
  const m = String(link).match(/(?:@|[?&](?:q|ll|query)=)(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng, approximate: false };
};

// Small deterministic offset so homes in the same estate don't sit on one dot.
const jitter = (seed) => {
  let h = 0;
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 1000) / 1000 - 0.5) * 0.008;
};

const locate = ({ mapLocation, estate, county, seed = "" }) => {
  const exact = fromLink(mapLocation);
  if (exact) return exact;
  const e = ESTATES[norm(estate)];
  if (e) return { lat: e[0] + jitter(seed + "a"), lng: e[1] + jitter(seed + "b"), approximate: true };
  const c = COUNTIES[norm(county)];
  if (c) return { lat: c[0] + jitter(seed + "a") * 4, lng: c[1] + jitter(seed + "b") * 4, approximate: true };
  return null;
};

module.exports = { locate };
