import { $, el, fmt } from '../../core/dom.js';
import { day, getHistory } from './history.js';

export function initializeDashboard(refresh) {
  $('date').value = day(new Date());
  $('date').onchange = refresh;
  $('period').onchange = refresh;
}

export function renderDashboard(data, onDelete) {
  let d = $('date').value;

  if (!d) return;

  const {
    today: v,
    week: wt,
    month: mt,
    weekAverage,
    monthAverage,
    chart
  } = getHistory(data.logs, d, Number($('period').value));
  let g = data.goal;

  $('today').textContent = fmt(v) + ' / ' + fmt(g);
  $('progress').max = g;
  $('progress').value = v;

  $('remaining').textContent =
    v >= g ? 'Goal reached!' : fmt(g - v) + ' remaining';

  let entries = $('entries');
  entries.replaceChildren();

  data.logs.forEach((x, index) => {
    if (x.date !== d) return;
    let r = el('div', '');
    r.className = 'entry';

    let desc = el('div', x.name + ' · ' + fmt(x.protein));

    if (x.items) {
      desc.append(
        el(
          'small',
          ' (' + x.items.map(
            i => i.name + ' ' + i.weight + ' g'
          ).join(', ') + ')'
        )
      );
    }

    let b = el('button', 'Delete');
    b.className = 'secondary';

    b.onclick = () => onDelete(index);

    r.append(desc, b);
    entries.append(r);
  });

  if (!entries.children.length) {
    entries.textContent = 'No meals logged yet.';
  }

  $('stats').replaceChildren();

  [
    ['Day', v],
    ['Week', wt],
    ['Month', mt]
  ].forEach(([k, n]) => {
    let box = el('div', k);
    box.append(el('strong', fmt(n)));
    $('stats').append(box);
  });

  $('averages').textContent =
    'Week average: ' +
    fmt(weekAverage) +
    ' · Month average: ' +
    fmt(monthAverage);

  const max = Math.max(g, ...chart.map(row => row.protein));

  $('chart').replaceChildren();

  chart.forEach(({ date: k, protein }) => {
    let r = el('div', '');
    r.className = 'chartrow';

    let b = el('div', '');
    b.className = 'bar';
    b.style.width = (100 * protein / max) + '%';

    r.append(
      el('span', k.slice(5)),
      b,
      el('span', fmt(protein))
    );

    $('chart').append(r);
  });
}
