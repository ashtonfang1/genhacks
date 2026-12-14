/**
 * Psychrometry and heat-index maths.
 *
 * Every formula here is published and named, so the app can show its work.
 * Sources are listed in README.md and in the in-app Method panel.
 */

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Wet-bulb temperature from dry-bulb and relative humidity.
 * Stull, R. (2011), "Wet-Bulb Temperature from Relative Humidity and Air
 * Temperature", J. Appl. Meteor. Climatol. 50, 2267–2269.
 * Valid for about −20…50 °C and 5–99 % RH; inputs are clamped to that range.
 */
export function wetBulb(tempC: number, rhPct: number): number {
  const t = clamp(tempC, -20, 50);
  const rh = clamp(rhPct, 5, 99);
  const tw =
    t * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(t + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
    4.686035;
  return Math.min(tw, t);
}

/**
 * Shade or indoor WBGT, the ISO 7243 / ACGIH form for conditions without
 * direct sun: 0.7 × natural wet bulb + 0.3 × dry bulb.
 * Natural wet bulb is approximated by the psychrometric wet bulb, which is
 * the usual substitution when only standard weather data is available.
 */
export function wbgtShade(tempC: number, rhPct: number): number {
  return 0.7 * wetBulb(tempC, rhPct) + 0.3 * tempC;
}

/** Indoor WBGT uses the same form as shade: no solar load. */
export const wbgtIndoor = wbgtShade;

/**
 * Outdoor WBGT in direct sun.
 * Ono, M. & Tonouchi, M. (2014) — regression on air temperature, humidity,
 * global solar radiation and wind speed, fitted to six years of Japanese
 * Meteorological Agency globe-temperature observations. It is the method
 * behind Japan's national heat-index service (Ministry of the Environment).
 *
 * radiation is W/m²; the fit uses kW/m² and only saw data up to ~0.9 kW/m²,
 * so we clamp there instead of following the polynomial's downturn above it.
 */
export function wbgtSun(tempC: number, rhPct: number, radiationWm2: number, windMs: number): number {
  const sr = clamp(radiationWm2, 0, 900) / 1000;
  const ws = clamp(windMs, 0, 20);
  const rh = clamp(rhPct, 1, 100);
  return (
    0.735 * tempC +
    0.0374 * rh +
    0.00292 * tempC * rh +
    7.619 * sr -
    4.557 * sr * sr -
    0.0572 * ws -
    4.064
  );
}

/**
 * US National Weather Service heat index (Rothfusz regression with the NWS
 * low- and high-humidity adjustments). Returns °C. Below 27 °C (80 °F) the
 * regression is not defined, so air temperature is returned unchanged.
 */
export function heatIndex(tempC: number, rhPct: number): number {
  const t = (tempC * 9) / 5 + 32;
  const r = clamp(rhPct, 1, 100);
  if (t < 80) return tempC;

  let hi =
    -42.379 +
    2.04901523 * t +
    10.14333127 * r -
    0.22475541 * t * r -
    0.00683783 * t * t -
    0.05481717 * r * r +
    0.00122874 * t * t * r +
    0.00085282 * t * r * r -
    0.00000199 * t * t * r * r;

  if (r < 13 && t >= 80 && t <= 112) {
    hi -= ((13 - r) / 4) * Math.sqrt((17 - Math.abs(t - 95)) / 17);
  }
  if (r > 85 && t >= 80 && t <= 87) {
    hi += ((r - 85) / 10) * ((87 - t) / 5);
  }
  return ((hi - 32) * 5) / 9;
}

