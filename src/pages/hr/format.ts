export type HrPage = 'dashboard' | 'employees' | 'approvals' | 'attendance' | 'payroll' | 'regulations' | 'chatlogs' | 'docs' | 'demo';

export const won = (n: number) => n.toLocaleString('ko-KR');
/** 3,833,614,090 → "38.3억" */
export const eok = (n: number) => `${(n / 1e8).toFixed(1)}억`;

const AT = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** "2026-11-17T09:12:00+09:00" → "11/17 09:12" (한국 시간) */
export function shortAt(iso: string) {
  const p = Object.fromEntries(AT.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.month}/${p.day} ${p.hour}:${p.minute}`;
}

/** 0.06 → "6" */
export const pct = (r: number) => String(Math.round(r * 100));
