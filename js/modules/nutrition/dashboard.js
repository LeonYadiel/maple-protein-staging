import { $, el, fmt } from '../../core/dom.js';
import { day, getHistory } from './history.js';
import { sumProtein } from './nutrition.js';

export function initializeDashboard(records) {
  const date = $('date');
  const period = $('period');
  const panel = $('historyPanel');
  date.value = day(new Date());

  function refreshHistory() {
    if (!panel.open) return;
    if (!date.value) {
      $('stats').replaceChildren();
      $('chart').replaceChildren();
      $('averages').textContent = '';
      return;
    }
    const { logs, goal } = records.read();
    renderHistory(getHistory(logs, date.value, Number(period.value)), goal);
  }

  let total = 0;

  function refreshDay() {
    const { logs, goal } = records.read();
    const selected = date.value;
    const entries = selected ? logs.filter(entry => entry.date === selected) : [];
    renderEntries(entries, records.remove);
    total = sumProtein(entries);
    renderProgress(total, goal);
    refreshHistory();
  }

  date.onchange = refreshDay;
  period.onchange = refreshHistory;
  panel.addEventListener('toggle', refreshHistory);
  records.subscribe((next, before) => {
    if (next.logs !== before.logs) {
      refreshDay();
    } else if (next.goal !== before.goal) {
      renderProgress(total, next.goal);
      refreshHistory();
    }
  });

  refreshDay();
  return () => date.value;
}

function renderProgress(v, g) {
  $('today').textContent = fmt(v) + ' / ' + fmt(g);
  $('progress').max = g;
  $('progress').value = v;

  $('remaining').textContent =
    v >= g ? 'Goal reached!' : fmt(g - v) + ' remaining';
}

function renderEntries(logs, onDelete) {
  let entries = $('entries');
  entries.replaceChildren();

  logs.forEach(x => {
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

    b.onclick = () => onDelete(x);

    r.append(desc, b);
    entries.append(r);
  });

  if (!entries.children.length) {
    entries.textContent = 'No meals logged yet.';
  }
}

function renderHistory(summary, g) {
  const {
    today: v, week: wt, month: mt, weekAverage, monthAverage, chart
  } = summary;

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
