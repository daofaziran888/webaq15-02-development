import { MODULE_BY_KEY } from './src/data/modules.ts';
import { STORAGE_KEY } from './src/data/storage-key.ts';

const SNAPSHOT_KEY = 's11-perf-snapshots';

function formatMs(ms) { return ms.toFixed(2); }
function formatKB(bytes) { return (bytes / 1024).toFixed(1); }
function perc(part, total) { return total > 0 ? ((part / total) * 100).toFixed(1) : '0.0'; }

function measureModuleTiming() {
  const started = performance.now();
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const entries = JSON.parse(raw);
    const readTime = performance.now() - started;
    const results = [...MODULE_BY_KEY].flatMap(([key, meta]) => {
      const rows = entries[key];
      if (!Array.isArray(rows)) return [];
      const measured = performance.now();
      const size = new Blob([JSON.stringify(rows)]).size;
      return [{ module: meta.name, records: rows.length, timing: performance.now() - measured, size }];
    });
    if (results[0]) results[0].timing += readTime;
    return results;
  } catch {
    return [{ module: '本机记录', records: 0, timing: performance.now() - started, size: 0, corrupted: true }];
  }
}

function detectBottlenecks(timings) {
  const totalMs = timings.reduce((s, t) => s + t.timing, 0);
  const avg = timings.length > 0 ? totalMs / timings.length : 0;
  const totalSize = timings.reduce((s, t) => s + t.size, 0);
  const bottlenecks = [];
  for (const t of timings) {
    const reasons = [];
    if (t.timing > avg * 2) reasons.push(`读取耗时超均值2倍 (${formatMs(t.timing)}ms vs ${formatMs(avg)}ms)`);
    if (t.size > 5000) reasons.push(`存储过大 ${formatKB(t.size)}KB`);
    if (t.corrupted) reasons.push('数据损坏');
    if (t.records > 500) reasons.push(`记录过多 (${t.records}条)，建议分批加载`);
    if (reasons.length > 0) {
      bottlenecks.push({ module: t.module, reasons });
    }
  }
  return { bottlenecks, avg, totalMs, totalSize };
}

function saveSnapshot(data) {
  const snapshots = JSON.parse(localStorage.getItem(SNAPSHOT_KEY) || '[]');
  snapshots.push({ ts: new Date().toISOString(), ...data });
  if (snapshots.length > 10) snapshots.shift();
  localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots));
  return snapshots;
}

function renderKpis(data) {
  document.getElementById('tti').textContent = formatMs(data.firstTTI || 0);
  document.getElementById('cls').textContent = (data.cls || 0).toFixed(4);
  document.getElementById('storage-size').textContent = formatKB(data.totalSize || 0);
  document.getElementById('module-count').textContent = data.timings.length;
  document.getElementById('total-records').textContent = data.timings.reduce((s, t) => s + t.records, 0);
  document.getElementById('bottleneck-count').textContent = data.bottlenecks.length;
}

function renderTimingTable(timings) {
  const totalMs = timings.reduce((s, t) => s + t.timing, 0);
  const sorted = [...timings].sort((a, b) => b.timing - a.timing);
  const tbody = document.getElementById('timing-table');
  tbody.innerHTML = sorted.map(t => {
    const pct = perc(t.timing, totalMs);
    let barClass = 'bar-fast';
    let status = '正常';
    if (t.timing > 50) { barClass = 'bar-slow'; status = '慢'; }
    else if (t.timing > 20) { barClass = 'bar-mid'; status = '中等'; }
    return `<tr>
      <td>${t.module}</td>
      <td>${t.records}</td>
      <td>
        <div class="inline-chart">
          <span>${formatMs(t.timing)}</span>
          <div class="inline-bar"><div class="inline-fill" style="width:${Math.min(pct, 100)}%"></div></div>
        </div>
      </td>
      <td>${pct}%</td>
      <td><span class="bar-${barClass === 'bar-fast' ? 'fast' : barClass === 'bar-mid' ? 'mid' : 'slow'}">${status}</span></td>
    </tr>`;
  }).join('');
}

function renderBottlenecks(bottlenecks) {
  const el = document.getElementById('bottlenecks');
  if (bottlenecks.length === 0) {
    el.innerHTML = '<p style="color:var(--success);font-size:0.875rem">未检测到性能瓶颈</p>';
    return;
  }
  el.innerHTML = bottlenecks.map(b =>
    `<div class="bottleneck"><strong>${b.module}</strong><br>${b.reasons.join('<br>')}</div>`
  ).join('');
}

function renderSnapshots(snapshots) {
  const el = document.getElementById('snapshots');
  if (snapshots.length === 0) {
    el.innerHTML = '<p class="snapshot">暂无历史快照</p>';
    return;
  }
  el.innerHTML = [...snapshots].reverse().slice(0, 5).map((s, i) =>
    `<div class="snapshot">
      快照 #${snapshots.length - i} &middot; ${new Date(s.ts).toLocaleString()}<br>
      TTI: ${formatMs(s.firstTTI || 0)}ms &middot; 存储: ${formatKB(s.totalSize || 0)}KB &middot; 瓶颈: ${s.bottleneckCount}
    </div>`
  ).join('');
}

async function collectAndRender() {
  // First TTI approximation
  const firstTTI = performance.now();

  // CLS observation
  let cls = 0;
  try {
    if (window.LayoutShift) {
      const po = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) { cls += entry.value; }
      });
      po.observe({ type: 'layout-shift', buffered: true });
      setTimeout(() => { po.disconnect(); }, 100);
    }
  } catch (e) { /* CLS not supported */ }

  const timings = measureModuleTiming();
  const { bottlenecks, avg, totalMs, totalSize } = detectBottlenecks(timings);

  const data = {
    firstTTI,
    cls,
    totalSize,
    totalMs,
    avg,
    timings,
    bottlenecks,
    bottleneckCount: bottlenecks.length,
  };

  const snapshots = saveSnapshot(data);

  renderKpis(data);
  renderTimingTable(timings);
  renderBottlenecks(bottlenecks);
  renderSnapshots(snapshots);
}

document.getElementById('refresh').addEventListener('click', collectAndRender);
collectAndRender();