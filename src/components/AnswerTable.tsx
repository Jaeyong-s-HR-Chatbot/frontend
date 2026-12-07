import { useState } from 'react';
import type { AdminTable } from '../types';

const PREVIEW = 10;
const NUMERIC = /^-?[\d,]+(\.\d+)?%?$|^-$/;

/** 인사팀 집계 결과 표. 처음엔 10줄만 보여요 */
export function AnswerTable({ table }: { table: AdminTable }) {
  const [open, setOpen] = useState(false);
  const rows = open ? table.rows : table.rows.slice(0, PREVIEW);
  const hidden = table.rows.length - PREVIEW;
  // 사번은 숫자여도 이름표라서 왼쪽에 둬요
  const right = table.columns.map((c, i) => c !== '사번' && table.rows.every((r) => NUMERIC.test(r[i])));

  return (
    <div className="atable">
      <p className="atable-title">{table.title}</p>
      <div className="atable-scroll">
        <table>
          <thead>
            <tr>{table.columns.map((c, i) => <th key={c} scope="col" className={right[i] ? 'num' : undefined}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, n) => (
              <tr key={n}>{r.map((v, i) => <td key={i} className={right[i] ? 'num' : undefined}>{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {hidden > 0 && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? '접기' : `${hidden}줄 더 보기`}
        </button>
      )}
      {table.more > 0 && <p className="atable-note">외 {table.more.toLocaleString('ko-KR')}건은 표에 담지 않았어요.</p>}
      {table.footnotes.map((f) => <p key={f} className="atable-note">{f}</p>)}
    </div>
  );
}
