// POST /api/premium — редкое премиум-помещение: раз в 4 недели на 48 часов выставляется один лот на весь сервер, его забирает первый.
import { json, verifyInitData } from '../_lib.js';
export const PREM_ANCHOR = Date.parse('2026-11-14T09:00:00Z'), PREM_PERIOD = 28 * 86400000, PREM_WINDOW = 48 * 3600000;
export const PREM_LOTS = [
  { id: 'embank', n: 'Особняк на набережной', price: 300000000 },
  { id: 'roof', n: 'Крыша с видом на город', price: 350000000 },
  { id: 'bank', n: 'Бывший банк с хранилищем', price: 400000000 },
  { id: 'station', n: 'Зал ожидания старого вокзала', price: 320000000 }
];
export function premNow(now) { const k = Math.floor((now - PREM_ANCHOR) / PREM_PERIOD); const from = PREM_ANCHOR + Math.max(0, k) * PREM_PERIOD;
  const n = Math.max(0, k); const lot = PREM_LOTS[n % PREM_LOTS.length];
  const open = false; const next = now < PREM_ANCHOR ? PREM_ANCHOR : (open ? from : from + PREM_PERIOD);
  return { key: 'prem_' + n, lot, open, from, until: from + PREM_WINDOW, next }; }
export async function onRequestPost() { return json({ok:false,error:'Режим закрыт'},410); }
