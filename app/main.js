// main.js — Maple's wiring: the hash router, the month switcher, and one
// delegated event handler for every button and form on every page. Views
// render HTML; this file makes it do things, then saves state and re-renders.

import { loadState, saveState, resetState, addTransaction, deleteTransaction, setBudget, addToGoal, toggleBill, exportBackup, importBackup, availableMonths } from './store.js';
import { renderDashboard, drawDashboardCharts, renderTransactions, renderBudgets, renderGoals, renderBills, renderReports, drawReportsCharts, renderSettings } from './views.js';
import { ymLabel, shiftMonth, todayYm } from './format.js';

const view = document.getElementById('view');
const monthLabel = document.getElementById('month-label');
let state = loadState();
let ym = todayYm();
let filters = { q: '', cat: '', type: '' };

function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  return hash.split('/')[0] || '';
}

function render() {
  const r = route();
  document.querySelectorAll('.mainnav a').forEach((a) => a.classList.toggle('active', a.dataset.route === r));
  monthLabel.textContent = ymLabel(ym);
  if (r === 'transactions') view.innerHTML = renderTransactions(state, ym, filters);
  else if (r === 'budgets') view.innerHTML = renderBudgets(state, ym);
  else if (r === 'goals') view.innerHTML = renderGoals(state);
  else if (r === 'bills') view.innerHTML = renderBills(state, ym);
  else if (r === 'reports') { view.innerHTML = renderReports(state, ym); drawReportsCharts(state, ym); }
  else if (r === 'settings') view.innerHTML = renderSettings(state);
  else { view.innerHTML = renderDashboard(state, ym); drawDashboardCharts(state, ym); }
  window.scrollTo(0, 0);
}

function rerenderKeepFocus() {
  const active = document.activeElement;
  const id = active && active.id;
  render();
  if (id) {
    const el = document.getElementById(id);
    if (el) {
      el.focus();
      if (el.setSelectionRange && el.value) el.setSelectionRange(el.value.length, el.value.length);
    }
  }
}

document.getElementById('month-prev').addEventListener('click', () => { ym = shiftMonth(ym, -1); render(); });
document.getElementById('month-next').addEventListener('click', () => { ym = shiftMonth(ym, 1); render(); });
document.getElementById('month-now').addEventListener('click', () => { ym = todayYm(); render(); });
window.addEventListener('hashchange', () => { filters = { q: '', cat: '', type: '' }; render(); });

document.addEventListener('submit', (e) => {
  const form = e.target;
  e.preventDefault();
  if (form.classList.contains('add-txn-form')) {
    const data = new FormData(form);
    const amount = parseFloat(data.get('amount'));
    if (!data.get('merchant') || !amount || amount <= 0) return;
    addTransaction(state, {
      date: data.get('date') || ym + '-15',
      merchant: data.get('merchant'),
      category: data.get('category'),
      amount,
      note: '',
      member: 'Household',
    });
    ym = (data.get('date') || ym + '-15').slice(0, 7);
    render();
  } else if (form.classList.contains('budget-edit')) {
    const amount = parseFloat(new FormData(form).get('amount'));
    if (Number.isFinite(amount)) setBudget(state, form.dataset.cat, amount);
    render();
  } else if (form.classList.contains('goal-add')) {
    const amount = parseFloat(new FormData(form).get('amount'));
    if (Number.isFinite(amount) && amount > 0) addToGoal(state, form.dataset.goal, amount);
    render();
  }
});

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'delete-txn') {
    if (window.confirm('Delete this transaction?')) { deleteTransaction(state, btn.dataset.id); render(); }
  } else if (action === 'toggle-bill') {
    toggleBill(state, btn.dataset.ym, btn.dataset.bill);
    render();
  } else if (action === 'export') {
    const blob = new Blob([exportBackup(state)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'maple-budget-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } else if (action === 'reset') {
    if (window.confirm('Reset everything to the Rivera demo data? Your changes will be lost.')) {
      state = resetState();
      ym = todayYm();
      render();
    }
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'f-search') { filters.q = e.target.value; rerenderKeepFocus(); }
  if (e.target.id === 'f-cat') { filters.cat = e.target.value; render(); }
  if (e.target.id === 'f-type') { filters.type = e.target.value; render(); }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'import-file' && e.target.files && e.target.files[0]) {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = importBackup(String(reader.result));
        const months = availableMonths(state);
        ym = months[0];
        render();
        window.alert('Backup restored — ' + state.transactions.length + ' transactions loaded.');
      } catch {
        window.alert('That file is not a Maple backup.');
      }
    };
    reader.readAsText(file);
  }
});

render();
