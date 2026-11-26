// views.js — every page of Maple as HTML strings. The router in main.js
// picks one render function per hash route; each one draws its charts after
// its markup lands in the page. All figures come from store.js, so a view
// never does money math of its own.

import { CATEGORIES, categoryById, BILLS, HOUSEHOLD } from './data.js';
import {
  monthTransactions, monthSummary, categorySpend, budgetStatus,
  billsForMonth, goalsTotal, monthHistory, topCategory,
} from './store.js';
import { money, money0, pct, ymLabel, ymShort, dateLabel, esc } from './format.js';
import { drawDonut, drawHbars, drawTrend } from './charts.js';

function kpi(label, value, note, cls) {
  return '<div class="kpi' + (cls ? ' ' + cls : '') + '"><div class="k-label">' + label + '</div>' +
    '<div class="k-value">' + value + '</div><div class="k-note">' + note + '</div></div>';
}

function txnRows(txns) {
  if (!txns.length) return '<tr><td colspan="5" class="muted">Nothing here yet — add a transaction above.</td></tr>';
  return txns.map((t) => {
    const cat = categoryById[t.category] || { label: t.category, color: '#5b6a62' };
    return '<tr><td><span class="txn-merchant">' + esc(t.merchant) + '</span><br><span class="txn-sub">' +
      dateLabel(t.date) + ' · ' + esc(t.note || '') + '</span></td>' +
      '<td><span class="chip" style="background:' + cat.color + '22;color:' + cat.color + '">' + esc(cat.label) + '</span></td>' +
      '<td class="hide-sm">' + esc(t.member) + '</td>' +
      '<td class="num ' + (t.amount > 0 ? 'pos' : 'neg') + '">' + (t.amount > 0 ? '+' : '−') + money(Math.abs(t.amount)).slice(0) + '</td>' +
      '<td class="num"><button type="button" class="btn small danger" data-action="delete-txn" data-id="' + t.id + '" aria-label="Delete ' + esc(t.merchant) + '">Delete</button></td></tr>';
  }).join('');
}

export function addTxnForm(state, ym) {
  const options = CATEGORIES.map((c) => '<option value="' + c.id + '">' + c.label + '</option>').join('');
  return '<form class="card add-txn-form" data-ym="' + ym + '" aria-label="Add a transaction">' +
    '<h2>Add a transaction</h2><p class="sub">Money in or out — it lands in this month and every total updates at once.</p>' +
    '<div class="form-grid">' +
    '<div class="field"><label for="f-merchant">What was it?</label><input id="f-merchant" name="merchant" required maxlength="80" placeholder="e.g. Green Basket Market"></div>' +
    '<div class="field"><label for="f-amount">Amount ($)</label><input id="f-amount" name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></div>' +
    '<div class="field"><label for="f-date">Date</label><input id="f-date" name="date" type="date" required value="' + ym + '-15"></div>' +
    '<div class="field"><label for="f-cat">Category</label><select id="f-cat" name="category">' + options + '</select></div>' +
    '<button class="btn amber" type="submit">Add it</button></div>' +
    '<p class="muted" style="margin:10px 0 0">Tip: pick <strong>Income</strong> for money coming in. Everything is stored in this browser only.</p></form>';
}

function donutCard(state, ym, summary) {
  const spend = categorySpend(state, ym);
  const slices = CATEGORIES.filter((c) => c.id !== 'income' && spend[c.id] > 0)
    .map((c) => ({ label: c.label, value: spend[c.id], color: c.color }))
    .sort((a, b) => b.value - a.value);
  const top = slices.slice(0, 6);
  const legend = top.map((s) => '<span><i class="dot" style="background:' + s.color + '"></i>' + esc(s.label) + ' ' + money0(s.value) + '</span>').join('');
  return '<section class="card" aria-label="Where the money went"><h2>Where the money went</h2>' +
    '<p class="sub">' + ymLabel(ym) + ' · ' + money0(summary.spending) + ' spent across ' + slices.length + ' categories</p>' +
    '<div class="chart-flex"><canvas id="donut" width="190" height="190" role="img" aria-label="Donut chart of spending by category"></canvas>' +
    '<div><p style="margin:0 0 8px"><strong>Housing runs the month</strong> — rent alone is ' + Math.round(((spend.housing || 0) / Math.max(1, summary.spending)) * 100) + '% of everything spent, and it never moves.</p>' +
    '<p style="margin:0 0 8px">The month is won or lost at the grocery shop: ' + money0(spend.groceries || 0) + ' across five shops, the biggest flexible envelope.</p>' +
    '<div class="legend">' + legend + '</div></div></div></section>';
}

export function renderDashboard(state, ym) {
  const s = monthSummary(state, ym);
  const txns = monthTransactions(state, ym);
  const recent = [...txns].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 8);
  const bills = billsForMonth(state, ym);
  const due = bills.filter((b) => !b.paid);
  const dueAmt = due.reduce((sum, b) => sum + b.amount, 0);
  const top = topCategory(state, ym);
  const goals = state.goals;
  const savedPct = s.income > 0 ? s.rate : 0;

  const billsHtml = bills.slice(0, 5).map((b) =>
    '<div class="bill-row' + (b.paid ? ' paid' : '') + '"><div class="b-name">' + esc(b.name) +
    '<small>Due ' + dateLabel(b.due) + (b.paid ? ' · paid' : b.overdue ? ' · overdue' : b.dueSoon ? ' · due soon' : '') + '</small></div>' +
    '<div class="b-amt">' + money(b.amount) + '</div>' +
    '<button type="button" class="btn small ' + (b.paid ? 'ghost' : '') + '" data-action="toggle-bill" data-bill="' + b.id + '" data-ym="' + ym + '">' +
    (b.paid ? 'Paid ✓' : 'Mark paid') + '</button></div>').join('');

  const goalsHtml = goals.slice(0, 3).map((g) => {
    const p = Math.min(1, g.saved / g.target);
    return '<div class="goal"><div><h3>' + esc(g.name) + '</h3></div><div class="g-amt">' + money0(g.saved) +
      '<small>of ' + money0(g.target) + ' · ' + pct(p) + '</small></div>' +
      '<div class="bar-track" role="img" aria-label="' + pct(p) + ' saved"><div class="bar-fill" style="width:' + Math.round(p * 100) + '%"></div></div></div>';
  }).join('');

  return '<div class="page-head"><h1>Good evening, Rivera family</h1><p>' + ymLabel(ym) +
    ' is ' + Math.round(savedPct * 100) + '% saved so far. ' + esc(top.category ? top.category.label : 'Nothing') +
    ' is the biggest spend at ' + money0(top.amount) + ', and ' + due.length + ' bill' + (due.length === 1 ? '' : 's') +
    ' still to pay (' + money0(dueAmt) + ').</p><span class="spacer"></span><a class="btn" href="#/reports">See the full reports →</a></div>' +
    '<div class="kpis">' +
    kpi('Money in', money(s.income), 'Paychecks, tutoring & everything else', 'good') +
    kpi('Money out', money(s.spending), 'Across ' + txns.filter((t) => t.amount < 0).length + ' purchases & bills') +
    kpi('Left to spend', money(s.left), s.left >= 0 ? 'On track — under budget' : 'Over budget this month', s.left >= 0 ? 'good' : 'warn') +
    kpi('Saved this month', pct(savedPct), money0(s.income - s.spending) + ' kept of ' + money0(s.income), 'accent') +
    '</div>' +
    '<div class="grid grid-dash"><div class="grid">' + donutCard(state, ym, s) +
    '<section class="card"><h2>Recent transactions</h2><p class="sub">The latest money in and out — <a href="#/transactions">see all ' + txns.length + ' →</a></p>' +
    '<table><thead><tr><th>What</th><th>Category</th><th class="hide-sm">Who</th><th class="num">Amount</th><th></th></tr></thead><tbody>' +
    txnRows(recent) + '</tbody></table></section></div>' +
    '<div class="grid"><section class="card"><h2>Bills due in ' + ymLabel(ym) + '</h2><p class="sub">' + (bills.length - due.length) + ' of ' + bills.length +
    ' paid · ' + money0(dueAmt) + ' still to go</p>' + billsHtml + '<p style="margin:12px 0 0"><a href="#/bills">All bills &amp; autopay →</a></p></section>' +
    '<section class="card"><h2>Savings goals</h2><p class="sub">' + money0(goalsTotal(state)) + ' saved across ' + goals.length + ' goals</p>' +
    goalsHtml + '<p style="margin:12px 0 0"><a href="#/goals">Grow a goal →</a></p></section></div></div>' +
    '<div style="margin-top:16px">' + addTxnForm(state, ym) + '</div>';
}

export function drawDashboardCharts(state, ym) {
  const canvas = document.getElementById('donut');
  if (!canvas) return;
  const spend = categorySpend(state, ym);
  const s = monthSummary(state, ym);
  const slices = CATEGORIES.filter((c) => c.id !== 'income' && spend[c.id] > 0)
    .map((c) => ({ label: c.label, value: spend[c.id], color: c.color }))
    .sort((a, b) => b.value - a.value);
  drawDonut(canvas, slices, money0(s.spending), 'spent');
}

export function renderTransactions(state, ym, filters) {
  let txns = monthTransactions(state, ym);
  const q = (filters.q || '').trim().toLowerCase();
  if (q) txns = txns.filter((t) => (t.merchant + ' ' + (t.note || '') + ' ' + t.member).toLowerCase().includes(q));
  if (filters.cat) txns = txns.filter((t) => t.category === filters.cat);
  if (filters.type === 'in') txns = txns.filter((t) => t.amount > 0);
  if (filters.type === 'out') txns = txns.filter((t) => t.amount < 0);
  const inTotal = txns.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0);
  const outTotal = txns.filter((t) => t.amount < 0).reduce((a, t) => a + -t.amount, 0);
  const catOptions = '<option value="">All categories</option>' + CATEGORIES.map((c) =>
    '<option value="' + c.id + '"' + (filters.cat === c.id ? ' selected' : '') + '>' + c.label + '</option>').join('');
  return '<div class="page-head"><h1>Transactions</h1><p>Every dollar in and out of the Rivera household in ' + ymLabel(ym) +
    ' — search it, filter it, fix it.</p><span class="spacer"></span><span class="chip green">In ' + money(inTotal) + '</span> <span class="chip red">Out ' + money(outTotal) + '</span></div>' +
    '<div class="toolbar"><div class="field"><label for="f-search">Search</label><input id="f-search" type="search" placeholder="Merchant, note or person…" value="' + esc(filters.q || '') + '"></div>' +
    '<div class="field"><label for="f-cat">Category</label><select id="f-cat">' + catOptions + '</select></div>' +
    '<div class="field"><label for="f-type">Type</label><select id="f-type"><option value="">All</option>' +
    '<option value="in"' + (filters.type === 'in' ? ' selected' : '') + '>Money in</option>' +
    '<option value="out"' + (filters.type === 'out' ? ' selected' : '') + '>Money out</option></select></div></div>' +
    '<section class="card"><table><thead><tr><th>What</th><th>Category</th><th class="hide-sm">Who</th><th class="num">Amount</th><th></th></tr></thead><tbody id="txn-body">' +
    txnRows([...txns].sort((a, b) => (a.date < b.date ? 1 : -1))) + '</tbody></table>' +
    '<p class="muted" style="margin:12px 0 0">' + txns.length + ' transactions · net ' + money(inTotal - outTotal) + ' this month.</p></section>' +
    '<div style="margin-top:16px">' + addTxnForm(state, ym) + '</div>';
}

export function renderBudgets(state, ym) {
  const rows = budgetStatus(state, ym);
  const totalBudget = rows.reduce((a, r) => a + r.budget, 0);
  const totalSpent = rows.reduce((a, r) => a + r.spent, 0);
  const over = rows.filter((r) => r.spent > r.budget);
  const rowsHtml = rows.map((r) => {
    const cat = categoryById[r.id];
    const p = r.budget > 0 ? r.spent / r.budget : 0;
    const cls = p > 1 ? 'over' : p > 0.85 ? 'warm' : '';
    return '<div class="budget-row"><div class="b-name"><span class="dot" style="background:' + cat.color + ';display:inline-block;margin-right:7px"></span>' + esc(cat.label) +
      '<small>' + (r.left >= 0 ? money0(r.left) + ' left' : money0(-r.left) + ' over budget') + '</small></div>' +
      '<div><div class="bar-track" role="img" aria-label="' + esc(cat.label) + ' ' + Math.round(p * 100) + '% of budget used">' +
      '<div class="bar-fill ' + cls + '" style="width:' + Math.min(100, Math.round(p * 100)) + '%"></div></div></div>' +
      '<div class="b-amt">' + money0(r.spent) + ' <small>of ' + money0(r.budget) + ' · ' + Math.round(p * 100) + '%</small></div>' +
      '<form class="b-edit inline-form budget-edit" data-cat="' + r.id + '" style="gap:6px"><label class="muted" for="b-' + r.id + '">Budget $</label>' +
      '<input id="b-' + r.id + '" name="amount" type="number" min="0" step="5" value="' + r.budget + '" style="width:86px;padding:5px 8px">' +
      '<button class="btn small ghost" type="submit">Set</button></form></div>';
  }).join('');
  return '<div class="page-head"><h1>Budgets for ' + ymLabel(ym) + '</h1><p>Twelve envelopes, one per category. The bars fill as the month goes on — amber at 85%, red when an envelope is empty.</p>' +
    '<span class="spacer"></span><span class="chip ' + (over.length ? 'red' : 'green') + '">' + (over.length ? over.length + ' over budget' : 'All envelopes on track') + '</span></div>' +
    '<div class="kpis" style="grid-template-columns:repeat(3,1fr)">' +
    kpi('Budgeted', money0(totalBudget), 'Across ' + rows.length + ' categories') +
    kpi('Spent', money0(totalSpent), pct(totalBudget ? totalSpent / totalBudget : 0) + ' of the month’s budget') +
    kpi('Left in envelopes', money0(totalBudget - totalSpent), (totalBudget - totalSpent) >= 0 ? 'To save or carry over' : 'Over the plan — trim a category', (totalBudget - totalSpent) >= 0 ? 'good' : 'warn') +
    '</div>' +
    '<section class="card"><h2>Envelopes</h2><p class="sub">Change any budget and the dashboard updates with it. Budgets repeat every month until you change them.</p>' +
    rowsHtml + '</section>' +
    '<section class="card" style="margin-top:16px"><h2>How the Riveras budget</h2><p class="sub">Three rules that keep the month honest</p>' +
    '<p style="margin:0 0 8px"><strong>1. Pay yourselves first.</strong> $300 moves to the emergency fund on every payday, before anything is spent.</p>' +
    '<p style="margin:0 0 8px"><strong>2. Groceries get one envelope.</strong> One weekly shop, one list, no midweek top-ups unless the envelope still holds money.</p>' +
    '<p style="margin:0"><strong>3. Red means a choice, not a failure.</strong> An envelope that runs dry borrows from Fun — never from Rent or Childcare.</p></section>';
}

export function renderGoals(state) {
  const total = goalsTotal(state);
  const open = state.goals.filter((g) => g.saved < g.target);
  const nextMilestone = open.length ? Math.min(...open.map((g) => g.target - g.saved)) : 0;
  const goalsHtml = state.goals.map((g) => {
    const p = Math.min(1, g.saved / g.target);
    const left = g.target - g.saved;
    return '<div class="goal"><div><h3>' + esc(g.name) + '</h3><p class="g-note">' + esc(g.note) + '</p></div>' +
      '<div class="g-amt">' + money0(g.saved) + '<small>of ' + money0(g.target) + ' · ' + pct(p) + '</small></div>' +
      '<div class="bar-track" role="img" aria-label="' + pct(p) + ' saved"><div class="bar-fill" style="width:' + Math.round(p * 100) + '%"></div></div>' +
      '<form class="inline-form goal-add" data-goal="' + g.id + '" style="grid-column:1 / -1;margin-top:6px">' +
      '<div class="field"><label for="ga-' + g.id + '">Add to this goal ($)</label><input id="ga-' + g.id + '" name="amount" type="number" min="1" step="5" placeholder="50" required></div>' +
      '<button class="btn small" type="submit">Add funds</button>' +
      '<span class="muted">' + (left > 0 ? money0(left) + ' to go' : 'Fully funded — well done!') + '</span></form></div>';
  }).join('');
  return '<div class="page-head"><h1>Savings goals</h1><p>Money with a job and a date. ' + money0(total) +
    ' is set aside across ' + state.goals.length + ' goals — the emergency fund first, the fun ones after.</p></div>' +
    '<div class="kpis" style="grid-template-columns:repeat(3,1fr)">' +
    kpi('Saved in total', money0(total), 'Across all goals', 'accent') +
    kpi('Emergency fund', money0(state.goals[0].saved), pct(state.goals[0].saved / state.goals[0].target) + ' of ' + money0(state.goals[0].target) + ' — 3 months of bills') +
    kpi('Next milestone', money0(nextMilestone), open.length ? 'Left for the closest goal' : 'Every goal funded') +
    '</div><section class="card">' + goalsHtml + '</section>' +
    '<section class="card" style="margin-top:16px"><h2>Why goals before spending</h2><p class="sub">The Riveras move money on payday, not at month’s end</p>' +
    '<p style="margin:0">Whatever is left at the end of the month is an accident. Whatever moves on payday is a plan: $300 to the emergency fund, $150 to the coast trip, $100 to June’s 529 and $100 to the water heater, every 1st and 15th, before the grocery shop.</p></section>';
}

export function renderBills(state, ym) {
  const bills = billsForMonth(state, ym);
  const unpaid = bills.filter((b) => !b.paid);
  const paidAmt = bills.filter((b) => b.paid).reduce((a, b) => a + b.amount, 0);
  const dueAmt = unpaid.reduce((a, b) => a + b.amount, 0);
  const rowsHtml = bills.map((b) => {
    const cat = categoryById[b.category];
    return '<div class="bill-row' + (b.paid ? ' paid' : '') + (b.dueSoon ? ' due-soon' : '') + '">' +
      '<div class="b-name">' + esc(b.name) + '<small>' + esc(cat.label) + ' · ' + esc(b.note) + '</small></div>' +
      '<div><div class="b-amt">' + money(b.amount) + '</div><div class="b-due">Due ' + dateLabel(b.due) +
      (b.paid ? ' · paid ✓' : b.overdue ? ' · overdue' : b.dueSoon ? ' · due within a week' : '') + '</div></div>' +
      '<button type="button" class="btn small ' + (b.paid ? 'ghost' : 'amber') + '" data-action="toggle-bill" data-bill="' + b.id + '" data-ym="' + ym + '">' +
      (b.paid ? 'Paid ✓' : 'Mark paid') + '</button></div>';
  }).join('');
  return '<div class="page-head"><h1>Bills for ' + ymLabel(ym) + '</h1><p>Ten recurring bills, ' + money0(paidAmt + dueAmt) +
    ' a month between them. Tick one off and it stays ticked — Maple remembers what is paid.</p></div>' +
    '<div class="kpis" style="grid-template-columns:repeat(3,1fr)">' +
    kpi('Still to pay', money0(dueAmt), unpaid.length + ' of ' + bills.length + ' bills open') +
    kpi('Already paid', money0(paidAmt), (bills.length - unpaid.length) + ' bills settled') +
    kpi('Biggest bill', money0(Math.max(...bills.map((b) => b.amount))), 'Rent, on the 1st — auto-pay') +
    '</div><section class="card"><h2>Recurring bills</h2><p class="sub">Due dates are fixed; amounts are the usual bill. A bill that changes — the electric in summer — is edited in Transactions.</p>' +
    rowsHtml + '</section>';
}

export function renderReports(state, ym) {
  const history = monthHistory(state, 6);
  const s = monthSummary(state, ym);
  const spend = categorySpend(state, ym);
  const prev = history.length > 1 ? history[history.length - 2] : null;
  const spendDelta = prev ? (s.spending - prev.spending) / Math.max(1, prev.spending) : 0;
  const saveDelta = prev ? s.rate - prev.rate : 0;
  const savePts = Math.round(saveDelta * 100);
  const saveNote = pct(s.rate) + ' of income kept' + (savePts >= 1 ? ' · up ' + savePts + ' pts' : savePts <= -1 ? ' · down ' + (-savePts) + ' pts' : ' · about the same') + ' on last month';
  const top = topCategory(state, ym);
  const avgSpend = history.reduce((a, m) => a + m.spending, 0) / Math.max(1, history.length);
  const bestMonth = history.reduce((best, m) => (m.left > best.left ? m : best), history[0]);

  const bars = CATEGORIES.filter((c) => c.id !== 'income' && spend[c.id] > 0)
    .sort((a, b) => spend[b.id] - spend[a.id]).slice(0, 8);
  const insights = [];
  if (spendDelta < -0.02) insights.push(['green', '<strong>Good month.</strong> Spending is down ' + Math.round(-spendDelta * 100) + '% on ' + (prev ? ymShort(prev.ym) : '') + ' — mostly fewer takeouts and a smaller Costco run.']);
  else if (spendDelta > 0.05) insights.push(['', '<strong>Watch it.</strong> Spending is up ' + Math.round(spendDelta * 100) + '% on ' + (prev ? ymShort(prev.ym) : '') + '. The over-budget categories are on the Budgets page.']);
  else insights.push(['green', '<strong>Steady month.</strong> Spending is within 2% of ' + (prev ? ymShort(prev.ym) : 'last month') + ' — the plan is holding.']);
  insights.push(['green', '<strong>Best saver so far: ' + ymShort(bestMonth.ym) + '.</strong> ' + money0(bestMonth.left) + ' kept that month. ' + ymLabel(ym) + ' is ' + (s.left >= bestMonth.left ? 'on pace to beat it' : money0(bestMonth.left - s.left) + ' short of it') + '.']);
  insights.push(['', '<strong>' + esc(top.category ? top.category.label : 'Housing') + ' runs the month.</strong> At ' + money0(top.amount) + ' it is ' + Math.round((top.amount / Math.max(1, s.spending)) * 100) + '% of everything spent — that is why rent is negotiated once a year, in March.']);
  insights.push(['', '<strong>Six-month average spend is ' + money0(avgSpend) + '.</strong> Any month $300 under that average sends the difference straight to the emergency fund.']);

  return '<div class="page-head"><h1>Reports</h1><p>Six months of the Rivera books: what came in, what went out, and what the numbers are trying to say.</p></div>' +
    '<div class="kpis">' +
    kpi('This month saved', money0(s.left), saveNote, 'accent') +
    kpi('6-month avg spend', money0(avgSpend), 'Per month, all categories') +
    kpi('Biggest spend', money0(top.amount), esc(top.category ? top.category.label : '—') + ' in ' + ymLabel(ym)) +
    kpi('Best month', money0(bestMonth.left), ymLabel(bestMonth.ym) + ' kept the most') +
    '</div>' +
    '<div class="grid grid-dash"><section class="card"><h2>Income vs spending — last 6 months</h2><p class="sub">Green is money in, amber is money out, the number on top is what stayed.</p>' +
    '<canvas id="trend" height="230" role="img" aria-label="Bar chart of income and spending for the last six months"></canvas>' +
    '<div class="legend"><span><i class="dot" style="background:#1e4d3b"></i>Income</span><span><i class="dot" style="background:#c96f2e"></i>Spending</span></div></section>' +
    '<section class="card"><h2>What the numbers say</h2><p class="sub">Written from this month’s books, not from a template</p>' +
    insights.map(([cls, html]) => '<p class="insight' + (cls ? ' ' + cls : '') + '">' + html + '</p>').join('') + '</section></div>' +
    '<div class="grid grid-2" style="margin-top:16px"><section class="card"><h2>Where ' + ymLabel(ym) + ' went</h2><p class="sub">Top categories, biggest first</p>' +
    '<canvas id="hbars"></canvas></section>' +
    '<section class="card"><h2>Month by month</h2><p class="sub">Six months, netted</p><table><thead><tr><th>Month</th><th class="num">In</th><th class="num">Out</th><th class="num">Kept</th></tr></thead><tbody>' +
    [...history].reverse().map((m) => '<tr><td><strong>' + ymLabel(m.ym) + '</strong></td><td class="num pos">' + money0(m.income) + '</td><td class="num neg">' + money0(m.spending) + '</td><td class="num' + (m.left >= 0 ? ' pos' : ' neg') + '">' + money0(m.left) + '</td></tr>').join('') +
    '</tbody></table></section></div>';
}

export function drawReportsCharts(state, ym) {
  const trend = document.getElementById('trend');
  if (trend) {
    const history = monthHistory(state, 6).map((m) => ({ label: ymShort(m.ym), income: m.income, spending: m.spending }));
    drawTrend(trend, history);
  }
  const hbars = document.getElementById('hbars');
  if (hbars) {
    const spend = categorySpend(state, ym);
    const rows = CATEGORIES.filter((c) => c.id !== 'income' && spend[c.id] > 0)
      .sort((a, b) => spend[b.id] - spend[a.id]).slice(0, 8)
      .map((c) => ({ label: c.label, value: spend[c.id], max: Math.max(...CATEGORIES.map((x) => spend[x.id] || 0)), color: c.color, valueText: money0(spend[c.id]), over: false }));
    drawHbars(hbars, rows);
  }
}

export function renderSettings(state) {
  const members = HOUSEHOLD.members.map((m) => '<li><span><strong>' + esc(m.name) + '</strong> — ' + esc(m.role) + '</span></li>').join('');
  return '<div class="page-head"><h1>Settings &amp; your data</h1><p>Who lives here, and where the books live. Maple has no account: your data is a file in this browser.</p></div>' +
    '<div class="grid grid-2"><section class="card"><h2>The household</h2><p class="sub">The Rivera family · 14 Maple Street</p>' +
    '<ul class="stat-list">' + members + '</ul>' +
    '<p class="muted" style="margin:12px 0 0">Payday is the 1st &amp; 15th. Budgets reset on the 1st; bills repeat on their own day each month.</p></section>' +
    '<section class="card"><h2>Your data</h2><p class="sub">Everything is stored in this browser’s local storage — nothing is sent anywhere.</p>' +
    '<ul class="stat-list"><li><span>Transactions stored</span><span class="v">' + state.transactions.length + '</span></li>' +
    '<li><span>Budgets set</span><span class="v">' + Object.keys(state.budgets).length + ' categories</span></li>' +
    '<li><span>Savings goals</span><span class="v">' + state.goals.length + '</span></li>' +
    '<li><span>Seeded on</span><span class="v">' + esc(state.seededAt || '—') + '</span></li></ul>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
    '<button type="button" class="btn" data-action="export">Download a backup</button>' +
    '<label class="btn ghost" for="import-file" style="cursor:pointer">Restore a backup…</label>' +
    '<input id="import-file" type="file" accept=".json,application/json" hidden>' +
    '<button type="button" class="btn danger" data-action="reset">Reset to the Rivera demo data</button></div>' +
    '<p class="muted" style="margin:12px 0 0">A backup is one JSON file with every transaction, budget, goal and paid bill. Keep it somewhere safe; restoring replaces what is here now.</p></section></div>' +
    '<section class="card" style="margin-top:16px"><h2>About Maple</h2><p class="sub">Built for one household, usable by any</p>' +
    '<p style="margin:0 0 8px">Maple is a single-page budget site with no server and no network: open the file, and it works. Add transactions, set envelopes, tick off bills, grow goals, read the reports — and take the whole thing with you as a backup file.</p>' +
    '<p style="margin:0">The demo household is the Riveras of Maple Street: two working parents, two kids, one rented house, and a plan to have three months of bills saved by spring. Replace their figures with yours and the plan is yours.</p></section>';
}
