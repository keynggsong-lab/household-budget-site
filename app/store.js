// store.js — the household's stored state and every number the views need.
// State lives in localStorage under one key, seeded from data.js on first
// open. All money math lives here, so the views only render what they get.

import { seedState, BILLS, CATEGORIES } from './data.js';
import { ymKey, todayYm } from './format.js';

const KEY = 'maple-budget-v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && Array.isArray(parsed.transactions)) return parsed;
    }
  } catch { /* a bad stored value reseeds below */ }
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* full or private mode: keep working in memory */ }
}

export function resetState() {
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

export function monthTransactions(state, ym) {
  return state.transactions.filter((t) => t.date.startsWith(ym)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function allMonths(state) {
  const months = [...new Set(state.transactions.map((t) => t.date.slice(0, 7)))].sort();
  return months;
}

export function monthSummary(state, ym) {
  let income = 0, spending = 0;
  for (const t of state.transactions) {
    if (!t.date.startsWith(ym)) continue;
    if (t.amount > 0) income += t.amount; else spending += -t.amount;
  }
  return { income, spending, left: income - spending, rate: income > 0 ? (income - spending) / income : 0 };
}

export function categorySpend(state, ym) {
  const spend = {};
  for (const c of CATEGORIES) spend[c.id] = 0;
  for (const t of monthTransactions(state, ym)) {
    if (t.amount < 0 && spend[t.category] !== undefined) spend[t.category] += -t.amount;
  }
  return spend;
}

export function monthHistory(state, count) {
  const months = allMonths(state).slice(-count);
  return months.map((ym) => ({ ym, ...monthSummary(state, ym) }));
}

export function topCategory(state, ym) {
  const spend = categorySpend(state, ym);
  let best = null, bestAmt = 0;
  for (const c of CATEGORIES) {
    if (c.id === 'income') continue;
    if (spend[c.id] > bestAmt) { best = c; bestAmt = spend[c.id]; }
  }
  return { category: best, amount: bestAmt };
}

export function budgetStatus(state, ym) {
  const spend = categorySpend(state, ym);
  return Object.entries(state.budgets)
    .map(([id, budget]) => ({ id, budget, spent: spend[id] || 0, left: budget - (spend[id] || 0) }))
    .sort((a, b) => b.spent - a.spent);
}

export function billsForMonth(state, ym) {
  const today = new Date();
  const isCurrent = ym === todayYm();
  return BILLS.map((b) => {
    const due = ym + '-' + String(b.day).padStart(2, '0');
    const paid = !!state.billsPaid[ym + '|' + b.id];
    const dueSoon = isCurrent && !paid && b.day >= today.getDate() && b.day <= today.getDate() + 7;
    const overdue = isCurrent && !paid && b.day < today.getDate();
    return { ...b, due, paid, dueSoon, overdue };
  });
}

export function goalsTotal(state) {
  return state.goals.reduce((s, g) => s + g.saved, 0);
}

export function addTransaction(state, { date, merchant, category, amount, note, member }) {
  const txn = {
    id: 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
    date, merchant: merchant.trim(), category,
    amount: category === 'income' ? Math.abs(amount) : -Math.abs(amount),
    note: (note || '').trim(), member: member || 'Household',
  };
  state.transactions.push(txn);
  saveState(state);
  return txn;
}

export function deleteTransaction(state, id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
  saveState(state);
}

export function setBudget(state, categoryId, amount) {
  state.budgets[categoryId] = Math.max(0, Math.round(amount) || 0);
  saveState(state);
}

export function addToGoal(state, goalId, amount) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (goal) goal.saved = Math.max(0, goal.saved + amount);
  saveState(state);
}

export function toggleBill(state, ym, billId) {
  const key = ym + '|' + billId;
  if (state.billsPaid[key]) delete state.billsPaid[key];
  else state.billsPaid[key] = true;
  saveState(state);
}

export function exportBackup(state) {
  return JSON.stringify(state, null, 2);
}

export function importBackup(text) {
  const parsed = JSON.parse(text);
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.transactions)) throw new Error('not a Maple backup');
  saveState(parsed);
  return parsed;
}

// Months the household has books for, newest first, plus the current month.
export function availableMonths(state) {
  const months = allMonths(state);
  const current = todayYm();
  if (!months.includes(current)) months.push(current);
  return months.sort().reverse();
}

export { ymKey };
