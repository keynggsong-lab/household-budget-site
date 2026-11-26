// data.js — the Rivera household's books: categories, members, monthly
// budgets, savings goals, recurring bills, and the seed transactions.
// Seed figures are generated from fixed day-of-month templates with a tiny
// deterministic wobble per month, so every month reads like a real one and
// the same month always adds up the same way.

import { ymKey } from './format.js';

export const HOUSEHOLD = {
  name: 'The Rivera family',
  address: '14 Maple Street',
  members: [
    { name: 'Maya Rivera', role: 'Teacher · brings home $1,825 twice a month' },
    { name: 'Jordan Rivera', role: 'Nurse · brings home $1,950 twice a month' },
    { name: 'Leo Rivera', role: '8 · third grade' },
    { name: 'June Rivera', role: '5 · kindergarten' },
  ],
  payday: '1st & 15th',
};

export const CATEGORIES = [
  { id: 'housing', label: 'Housing', color: '#1e4d3b' },
  { id: 'groceries', label: 'Groceries', color: '#c96f2e' },
  { id: 'dining', label: 'Dining out', color: '#b3541e' },
  { id: 'transport', label: 'Transport', color: '#4a6fa5' },
  { id: 'utilities', label: 'Utilities', color: '#7fa08d' },
  { id: 'childcare', label: 'Childcare', color: '#8a6fb8' },
  { id: 'health', label: 'Health', color: '#3d8b6f' },
  { id: 'fun', label: 'Fun & media', color: '#d9a441' },
  { id: 'clothing', label: 'Clothing', color: '#a05a7a' },
  { id: 'home', label: 'Home & garden', color: '#6b7c4a' },
  { id: 'personal', label: 'Personal', color: '#5b6a62' },
  { id: 'giving', label: 'Giving', color: '#c05a5a' },
  { id: 'income', label: 'Income', color: '#2e7d4f' },
];

export const categoryById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export const BUDGETS = {
  housing: 1850, groceries: 1180, dining: 200, transport: 380, utilities: 360,
  childcare: 640, health: 180, fun: 150, clothing: 120, home: 160,
  personal: 120, giving: 100,
};

export const GOALS = [
  { id: 'emergency', name: 'Emergency fund — 3 months of bills', target: 12000, saved: 7450, note: 'High-yield savings at the credit union. $300 moves in on every payday.' },
  { id: 'coast', name: 'Family trip to the coast', target: 2400, saved: 1180, note: 'A long weekend in August: cottage, bikes, fish & chips. $150 a month.' },
  { id: 'heater', name: 'New water heater', target: 1800, saved: 640, note: 'The old one is 11 years old and rattles. Plumber quoted $1,800 fitted.' },
  { id: 'college', name: "June's college starter", target: 5000, saved: 1250, note: '$100 a month into the 529 since she was born.' },
];

export const BILLS = [
  { id: 'rent', name: 'Rent — 14 Maple Street', amount: 1850, day: 1, category: 'housing', note: 'Auto-pay from checking' },
  { id: 'preschool', name: 'Little Acorns Preschool', amount: 640, day: 3, category: 'childcare', note: "June's full-time place" },
  { id: 'gym', name: 'Riverside Gym — family', amount: 54, day: 5, category: 'health', note: 'Maya & Jordan' },
  { id: 'electric', name: 'City Electric', amount: 132, day: 8, category: 'utilities', note: 'Varies with the season' },
  { id: 'streaming', name: 'Stream & music bundle', amount: 28, day: 9, category: 'fun', note: 'Two services, one bill' },
  { id: 'internet', name: 'Northline Internet 300', amount: 79, day: 12, category: 'utilities', note: '300 Mbps, no cap' },
  { id: 'phone', name: 'Mobile — two lines', amount: 86, day: 15, category: 'utilities', note: 'Maya & Jordan' },
  { id: 'water', name: 'City Water', amount: 58, day: 18, category: 'utilities', note: 'Quarterly meter, billed monthly' },
  { id: 'car', name: 'Car insurance — two cars', amount: 142, day: 22, category: 'transport', note: 'Paid monthly, renews in March' },
  { id: 'homeins', name: 'Home contents insurance', amount: 96, day: 27, category: 'home', note: 'Renters policy' },
];

// Small deterministic wobble so months differ without ever looking random:
// hash of (month, row) in [0, 1), mapped to 0.92–1.08.
function wobble(monthIndex, row) {
  const h = Math.sin(monthIndex * 127.1 + row * 311.7) * 43758.5453;
  return 0.92 + (h - Math.floor(h)) * 0.16;
}

// [day, merchant, category, amount, note, member] — amounts are spending
// (positive here; stored negative). Income rows carry a positive amount.
const TEMPLATE = [
  [1, 'Paycheck — Maya Rivera', 'income', 1825, 'Teaching, after tax', 'Maya'],
  [1, 'Paycheck — Jordan Rivera', 'income', 1950, 'Nursing, after tax', 'Jordan'],
  [1, 'Rent — 14 Maple Street', 'housing', 1850, 'Auto-pay', 'Household'],
  [2, 'Green Basket Market', 'groceries', 148, 'Weekly shop', 'Maya'],
  [3, 'Little Acorns Preschool', 'childcare', 640, "June's place", 'Household'],
  [3, 'City Electric', 'utilities', 132, 'Monthly bill', 'Household'],
  [4, 'Maple Bakery', 'dining', 24, 'Saturday buns', 'Jordan'],
  [5, 'Riverside Gym', 'health', 54, 'Family membership', 'Household'],
  [6, 'Shell — Maple Ave', 'transport', 52, 'Jordan’s car', 'Jordan'],
  [7, 'Green Basket Market', 'groceries', 162, 'Weekly shop', 'Maya'],
  [8, 'Northline Internet', 'utilities', 79, '300 Mbps', 'Household'],
  [9, 'Stream & music bundle', 'fun', 28, 'Two services', 'Household'],
  [10, 'Pediatric check — June', 'health', 45, 'Copay', 'Maya'],
  [11, 'Green Basket Market', 'groceries', 139, 'Weekly shop', 'Maya'],
  [12, 'Taco truck Friday', 'dining', 38, 'Family dinner out', 'Household'],
  [13, 'Costco run', 'groceries', 214, 'Bulk: paper, rice, snacks', 'Jordan'],
  [14, 'Haircut — Maya & Leo', 'personal', 62, 'Corner barbers', 'Maya'],
  [15, 'Paycheck — Maya Rivera', 'income', 1825, 'Teaching, after tax', 'Maya'],
  [15, 'Paycheck — Jordan Rivera', 'income', 1950, 'Nursing, after tax', 'Jordan'],
  [15, 'Mobile — two lines', 'utilities', 86, 'Maya & Jordan', 'Household'],
  [16, 'Green Basket Market', 'groceries', 154, 'Weekly shop', 'Maya'],
  [17, 'Tutoring — Maya (evenings)', 'income', 380, 'Two students', 'Maya'],
  [18, 'City Water', 'utilities', 58, 'Monthly bill', 'Household'],
  [19, 'Regal Cinema', 'fun', 46, 'Leo’s birthday film', 'Household'],
  [20, 'Shell — Maple Ave', 'transport', 48, 'Maya’s car', 'Maya'],
  [21, 'Green Basket Market', 'groceries', 171, 'Weekly shop + school lunches', 'Maya'],
  [22, 'Car insurance', 'transport', 142, 'Two cars', 'Household'],
  [23, 'Noodle House', 'dining', 54, 'Takeout, late shift', 'Jordan'],
  [24, 'Pharmacy — CVS', 'health', 38, 'Allergy meds', 'Maya'],
  [25, 'Old Navy — kids', 'clothing', 86, 'Leo’s shoes, June’s coat', 'Maya'],
  [26, 'Hardware — faucet washer', 'home', 22, 'Fix the kitchen tap', 'Jordan'],
  [27, 'Home contents insurance', 'home', 96, 'Renters policy', 'Household'],
  [28, 'Food bank donation', 'giving', 100, 'Monthly gift', 'Household'],
  [29, 'Green Basket Market', 'groceries', 158, 'Weekly shop', 'Maya'],
  [30, 'Bus passes — Maya', 'transport', 98, 'Monthly transit', 'Maya'],
];

function buildMonth(year, monthIndex) {
  const ym = ymKey(year, monthIndex);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const rows = [];
  TEMPLATE.forEach(([day, merchant, category, amount, note, member], i) => {
    if (day > daysInMonth) return;
    const jittered = category === 'income' || amount >= 640
      ? amount
      : Math.round(amount * wobble(monthIndex, i));
    rows.push({
      id: ym + '-' + String(i).padStart(2, '0'),
      date: ym + '-' + String(day).padStart(2, '0'),
      merchant, category, note, member,
      amount: category === 'income' ? jittered : -jittered,
    });
  });
  return rows.sort((a, b) => (a.date < b.date ? -1 : 1));
}

export function seedState() {
  const now = new Date();
  const transactions = [];
  for (let back = 5; back >= 0; back--) {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    transactions.push(...buildMonth(d.getFullYear(), d.getMonth()));
  }
  const currentYm = ymKey(now.getFullYear(), now.getMonth());
  // Bills already paid this month: everything due before today.
  const billsPaid = {};
  BILLS.forEach((b) => {
    if (b.day < now.getDate()) billsPaid[currentYm + '|' + b.id] = true;
  });
  return {
    version: 1,
    seededAt: new Date().toISOString().slice(0, 10),
    transactions,
    budgets: { ...BUDGETS },
    goals: GOALS.map((g) => ({ ...g })),
    billsPaid,
  };
}
