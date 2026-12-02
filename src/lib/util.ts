export function uid(n = 12) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(a, (x) => abc[x % abc.length]).join('');
}

export function semAcento(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function normalizar(s: string) {
  return semAcento(s.toLowerCase()).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function fmtNum(n: number, casas = 2) {
  const r = Math.round(n * 10 ** casas) / 10 ** casas;
  return r.toLocaleString('pt-BR', { maximumFractionDigits: casas });
}

export function fmtData(iso?: string) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

export const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
