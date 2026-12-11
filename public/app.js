
'use strict';

(() => {
  const KEY = 'elite-aviator-ai-rounds-v2';
  const SIGNAL_KEY = 'elite-aviator-ai-signals-v2';

  const $ = id => document.getElementById(id);

  let rounds = load(KEY, load('elite-aviator-ai-rounds-v1', []))
    .filter(x => Number.isFinite(x.value) && x.value >= 1 && x.value <= 1000000);

  let signals = load(SIGNAL_KEY, [])
    .filter(x => x && typeof x.band === 'string');

  const bands = [
    { label: '1.00×–1.99×', min: 1, max: 2 },
    { label: '2.00×–4.99×', min: 2, max: 5 },
    { label: '5.00×–9.99×', min: 5, max: 10 },
    { label: '10.00×+', min: 10, max: Infinity }
  ];

  function load(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
    } catch {
      return fallback;
    }
  }

  function persist() {
    localStorage.setItem(KEY, JSON.stringify(rounds));
    localStorage.setItem(SIGNAL_KEY, JSON.stringify(signals));
  }

  function fmt(n) {
    return `${Number(n).toFixed(2)}×`;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    if (!sorted.length) return 0;

    return sorted.length % 2
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function toast(message) {
    const element = $('toast');
    element.textContent = message;
    element.classList.add('show');

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
      element.classList.remove('show');
    }, 2300);
  }

  function distribution(values) {
    return bands.map(band => {
      const count = values.filter(
        value => value >= band.min && value < band.max
      ).length;

      return {
        ...band,
        count,
        pct: values.length ? count / values.length * 100 : 0
      };
    });
  }

  function dataAdequacy(count) {
    if (count < 20) {
      return {
        label: 'Insufficient',
        note: `${20 - count} more entries to unlock the experimental breakdown.`
      };
    }

    if (count < 50) {
      return {
        label: 'Limited',
        note: 'Small historical sample; estimates are highly uncertain.'
      };
    }

    if (count < 100) {
      return {
        label: 'Developing',
        note: 'More observations may stabilise historical frequencies.'
      };
    }

    if (count < 300) {
      return {
        label: 'Moderate',
        note: 'Historical frequencies are better sampled, not predictive.'
      };
    }

    return {
      label: 'Larger sample',
      note: 'Still cannot predict an independent next outcome.'
    };
  }

  function render() {
    const values = rounds.map(round => round.value);
    const count = values.length;

    const average = count
      ? values.reduce((a, b) => a + b, 0) / count
      : 0;

    const low = values.filter(value => value < 2).length;
    const high = count - low;

    $('totalRounds').textContent = count.toLocaleString();
    $('average').textContent = count ? fmt(average) : '—';

    $('lowShare').textContent = count
      ? `${(low / count * 100).toFixed(1)}%`
      : '—';

    $('highShare').textContent = count
      ? `${(high / count * 100).toFixed(1)}%`
      : '—';

    $('median').textContent = count ? fmt(median(values)) : '—';
    $('highest').textContent = count ? fmt(Math.max(...values)) : '—';
    $('lowest').textContent = count ? fmt(Math.min(...values)) : '—';
    $('sampleSize').textContent = `${Math.min(count, 30)} rounds`;

    renderTimeline();
    renderBands();
    renderAnalysis(values);
    renderHistory();
    renderSignal();
  }

  function renderTimeline() {
    const host = $('timeline');
    const recent = rounds.slice(-30);

    if (!recent.length) {
      host.innerHTML =
        '<div class="empty-chart">Add completed rounds to build your timeline.</div>';
      return;
    }

    const max = Math.max(5, ...recent.map(round => round.value));

    host.innerHTML = recent.map((round, index) => {
      const height = Math.max(
        5,
        Math.sqrt(round.value / max) * 100
      );

      return `
        <div
          class="bar ${round.value >= 2 ? 'high' : ''}"
          style="height:${height}%"
          data-tip="${fmt(round.value)} · #${rounds.length - recent.length + index + 1}"
          aria-label="${fmt(round.value)}">
        </div>
      `;
    }).join('');
  }

  function renderBands() {
    const host = $('bands');
    const count = rounds.length;

    if (!count) {
      host.innerHTML =
        '<div class="empty-bands">Your multiplier bands will appear here.</div>';
      return;
    }

    host.innerHTML = bands.map(band => {
      const total = rounds.filter(
        round => round.value >= band.min && round.value < band.max
      ).length;

      const percentage = total / count * 100;

      return `
        <div class="band-row">
          <div class="band-label">
            <span>${band.label} <small>(${total})</small></span>
            <b>${percentage.toFixed(1)}%</b>
          </div>
          <div class="band-track">
            <div class="band-fill" style="width:${percentage}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderAnalysis(values) {
    const count = values.length;
    const element = $('analysisResult');

    if (count < 5) {
      const remaining = 5 - count;

      element.innerHTML = `
        <div class="analysis-symbol">✦</div>
        <div>
          <b>${count === 0 ? 'Awaiting sample data' : 'Building your sample'}</b>
          <p>
            Add ${remaining} more completed round${remaining === 1 ? '' : 's'}
            to show a descriptive summary. A larger sample can make historical
            estimates more stable, but cannot reveal the next outcome.
          </p>
        </div>
      `;

      return;
    }

    const recent = values.slice(-20);

    const recentAverage =
      recent.reduce((a, b) => a + b, 0) / recent.length;

    const allAverage =
      values.reduce((a, b) => a + b, 0) / count;

    const lowPercentage =
      recent.filter(value => value < 2).length /
      recent.length * 100;

    const difference =
      ((recentAverage - allAverage) / Math.max(allAverage, 0.01)) * 100;

    const trend = Math.abs(difference) < 8
      ? 'close to'
      : difference > 0
        ? 'above'
        : 'below';

    element.innerHTML = `
      <div class="analysis-symbol">✦</div>
      <div>
        <b>Descriptive model · ${count} observations</b>
        <p>
          The latest ${recent.length} rounds average ${fmt(recentAverage)},
          ${trend} the full-history average of ${fmt(allAverage)}.
          ${lowPercentage.toFixed(0)}% of this recent sample was below
          2.00×. These are retrospective summaries, not predictive signals.
        </p>
      </div>
    `;
  }

  function renderSignal() {
    const count = rounds.length;

    const settled = signals.filter(
      signal => signal.status === 'hit' || signal.status === 'miss'
    );

    const hits = settled.filter(
      signal => signal.status === 'hit'
    ).length;

    const pending = signals.find(
      signal => signal.status === 'pending'
    );

    $('signalsSettled').textContent = settled.length;

    $('signalAccuracy').textContent = settled.length
      ? `${(hits / settled.length * 100).toFixed(1)}%`
      : '—';

    $('pendingSignal').textContent = pending
      ? pending.band
      : 'None';

    const adequacy = dataAdequacy(count);

    $('dataConfidence').textContent = adequacy.label;
    $('confidenceNote').textContent = adequacy.note;

    if (count < 20) {
      $('signalBand').textContent = '—';

      $('signalSummary').textContent =
        `Add ${20 - count} more completed results.`;

      $('probabilityList').innerHTML =
        '<div class="empty-bands">At least 20 manual results are required for this experimental breakdown.</div>';

      $('analyseBtn').disabled = true;
      return;
    }

    $('analyseBtn').disabled = false;

    const rows = distribution(rounds.map(round => round.value));

    const best = rows.reduce(
      (a, b) => b.pct > a.pct ? b : a,
      rows[0]
    );

    $('signalBand').textContent = best.label;

    $('signalSummary').textContent =
      `Most common in ${count} past rounds · ${best.count} observations (${best.pct.toFixed(1)}%).`;

    $('probabilityList').innerHTML = rows.map(row => `
      <div class="prob-row">
        <div class="prob-head">
          <span>${row.label}</span>
          <b>${row.pct.toFixed(1)}% <small>historical</small></b>
        </div>
        <div class="band-track">
          <div class="band-fill" style="width:${row.pct}%"></div>
        </div>
      </div>
    `).join('');
  }

  function renderHistory() {
    const body = $('historyBody');

    $('historyCount').textContent =
      `${rounds.length} record${rounds.length === 1 ? '' : 's'}`;

    if (!rounds.length) {
      body.innerHTML =
        '<tr><td colspan="4" class="empty-table">No rounds yet. Add your first result above.</td></tr>';
      return;
    }

    body.innerHTML = rounds.slice().reverse().slice(0, 100)
      .map((round, index) => `
        <tr>
          <td>${rounds.length - index}</td>
          <td class="multiplier">${fmt(round.value)}</td>
          <td>${esc(new Date(round.at).toLocaleString())}</td>
          <td>
            <button
              class="delete-row"
              data-delete="${esc(round.id)}"
              title="Delete round"
              aria-label="Delete round">×</button>
          </td>
        </tr>
      `).join('');
  }

  $('roundForm').addEventListener('submit', event => {
    event.preventDefault();

    const input = $('multiplier');
    const value = Number(input.value);

    if (!Number.isFinite(value) || value < 1 || value > 1000000) {
      $('formMessage').textContent =
        'Enter a multiplier from 1.00 to 1,000,000.';
      return;
    }

    const round = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      value: Number(value.toFixed(2)),
      at: new Date().toISOString()
    };

    rounds.push(round);

    const pending = signals.find(
      signal => signal.status === 'pending'
    );

    if (pending) {
      pending.status =
        round.value >= pending.min && round.value < pending.max
          ? 'hit'
          : 'miss';

      pending.actual = round.value;
      pending.resolvedAt = round.at;
      pending.roundId = round.id;
    }

    $('formMessage').textContent = pending
      ? 'Round added; pending historical-band test settled.'
      : 'Round added to your local dataset.';

    persist();
    render();

    input.value = '';
    $('confirmRound').checked = false;

    toast('Round recorded successfully');
  });

  $('analyseBtn').addEventListener('click', () => {
    if (rounds.length < 20) {
      return toast('Add at least 20 results first');
    }

    if (signals.some(signal => signal.status === 'pending')) {
      return toast('Enter the next completed round to settle the pending test first');
    }

    const rows = distribution(
      rounds.map(round => round.value)
    );

    const best = rows.reduce(
      (a, b) => b.pct > a.pct ? b : a,
      rows[0]
    );

    signals.push({
      id: `sig-${Date.now()}`,
      band: best.label,
      min: best.min,
      max: best.max,
      status: 'pending',
      createdAt: new Date().toISOString(),
      sampleSize: rounds.length,
      frequency: best.pct
    });

    persist();
    renderSignal();

    $('signalWarning').textContent =
      `Experimental historical-band marker set to ${best.label}. Enter the next completed result to score this test; it is not a forecast.`;

    toast('Experimental historical analysis recorded');
  });

  document.querySelectorAll('[data-value]').forEach(button => {
    button.addEventListener('click', () => {
      $('multiplier').value = button.dataset.value;
      $('confirmRound').checked = true;
      $('multiplier').focus();
    });
  });

  $('historyBody').addEventListener('click', event => {
    const button = event.target.closest('[data-delete]');

    if (!button) return;

    const id = button.dataset.delete;

    rounds = rounds.filter(round => round.id !== id);
    signals = signals.filter(signal => signal.roundId !== id);

    persist();
    render();

    toast('Record deleted');
  });

  $('clearBtn').addEventListener('click', () => {
    if (!rounds.length && !signals.length) {
      return toast('There are no records to clear');
    }

    if (!confirm(
      'Delete every locally stored round and experimental signal? This cannot be undone.'
    )) return;

    rounds = [];
    signals = [];

    persist();
    render();

    toast('History cleared');
  });

  function csvCell(value) {
    return `"${String(value).replace(/"/g, '""')}"`;
  }

  $('exportBtn').addEventListener('click', () => {
    if (!rounds.length) {
      return toast('Add rounds before exporting');
    }

    const csv =
      'multiplier,recorded_at\n' +
      rounds.map(round =>
        `${round.value},${csvCell(round.at)}`
      ).join('\n');

    download(csv, 'aviator-round-history.csv', 'text/csv');
  });

  $('importBtn').addEventListener('click', () => {
    $('csvFile').click();
  });

  $('csvFile').addEventListener('change', async event => {
    const file = event.target.files[0];

    if (!file) return;

    try {
      const content = await file.text();
      const lines = content.split(/\r?\n/).filter(Boolean);
      const parsed = [];

      for (let i = 1; i < lines.length; i++) {
        const first = lines[i]
          .split(',')[0]
          .replace(/^"|"$/g, '')
          .trim();

        const value = Number(first);

        if (
          Number.isFinite(value) &&
          value >= 1 &&
          value <= 1000000
        ) {
          parsed.push({
            id: `import-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            value: Number(value.toFixed(2)),
            at: new Date().toISOString()
          });
        }
      }

      if (!parsed.length) {
        throw new Error('No valid multiplier rows found.');
      }

      rounds.push(...parsed);

      persist();
      render();

      toast(`${parsed.length} rounds imported`);
    } catch (error) {
      toast(error.message || 'Could not import CSV');
    }

    event.target.value = '';
  });

  function download(content, name, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = name;
    anchor.click();

    URL.revokeObjectURL(url);
  }

  render();
})();
