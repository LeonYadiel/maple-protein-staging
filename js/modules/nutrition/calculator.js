/* PROTEIN CALCULATION */

export function calculateProtein(weight, rate, servingSize) {
  if (
    !Number.isFinite(weight) ||
    !Number.isFinite(rate) ||
    !Number.isFinite(servingSize) ||
    weight <= 0 ||
    servingSize <= 0 ||
    rate < 0 ||
    rate > servingSize
  ) {
    return 0;
  }

  return (weight / servingSize) * rate;
}
