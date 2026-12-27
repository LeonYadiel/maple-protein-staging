/* DATE UTILITIES */

export function day(d) {
  return `${d.getFullYear()}-${String(
    d.getMonth() + 1
  ).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function shift(d, n) {
  let x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}


/* HISTORY AND STATISTICS */

export function getHistory(logs, date, days) {
  const end = new Date(date + 'T12:00:00');
  const weekday = (end.getDay() + 6) % 7;
  const monday = day(shift(end, -weekday));
  const first = date.slice(0, 7) + '-01';

  const totals = new Map();

  let week = 0;
  let month = 0;

  for (const entry of logs) {
    const { date: key, protein } = entry;

    if (key > date) continue;

    if (key >= monday) week += protein;
    if (key >= first) month += protein;

    totals.set(key, (totals.get(key) ?? 0) + protein);
  }

  const chart = Array.from({ length: days }, (_, i) => {
    const key = day(shift(end, i - days + 1));

    return {
      date: key,
      protein: totals.get(key) ?? 0
    };
  });

  return {
    today: totals.get(date) ?? 0,
    week,
    month,
    weekAverage: week / (weekday + 1),
    monthAverage: month / end.getDate(),
    chart
  };
}
