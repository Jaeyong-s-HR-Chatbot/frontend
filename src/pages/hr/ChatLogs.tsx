import { useState } from 'react';
import { fetchChatLogStats, flagChatLog, listChatLogs } from '../../api/client';
import { useDebounced, useLoad } from '../../api/useLoad';
import { Icon } from '../../components/Icon';
import type { ChatLog } from '../../types';
import { pct, shortAt } from './format';
import type { HrProps } from './props';
import { Chips, PageTop, SearchBox } from './ui';

type Show = '전체' | '근거 없음';
const PAGE = 50;

export function ChatLogs({ notify }: HrProps) {
  const [show, setShow] = useState<Show>('전체');
  const [cat, setCat] = useState('전체');
  const [q, setQ] = useState('');
  const [pages, setPages] = useState(1);
  const query = useDebounced(q.trim());
  const category = cat === '전체' ? undefined : cat;

  const stats = useLoad(fetchChatLogStats, []);
  // 응답 칩 숫자: 지금 분야·검색어 기준 전체 / 근거 없음 건수
  const counts = useLoad(async () => {
    const [all, refused] = await Promise.all([
      listChatLogs({ category, q: query, size: 1 }),
      listChatLogs({ category, q: query, size: 1, refused: true }),
    ]);
    return { all: all.total, refused: refused.total, categories: all.categories };
  }, [category, query]);
  const logs = useLoad(async () => {
    const res = await Promise.all(Array.from({ length: pages }, (_, i) =>
      listChatLogs({ refused: show === '근거 없음' ? true : undefined, category, q: query, page: i + 1, size: PAGE })));
    return { items: res.flatMap((r) => r.items), total: res[0]?.total ?? 0 };
  }, [show, category, query, pages]);

  const rows = logs.data?.items ?? [];
  const s = stats.data;
  const cats = ['전체', ...(counts.data?.categories ?? [])];

  async function flag(l: ChatLog) {
    try {
      await flagChatLog(l.id);
      logs.setData((d) => d && { ...d, items: d.items.map((x) => (x.id === l.id ? { ...x, flagged: true } : x)) });
      stats.setData((d) => d && { ...d, flagged: d.flagged + 1 });
      notify('규정 보완 검토 목록에 넣었어요.');
    } catch (e) {
      notify(e instanceof Error ? e.message : '표시하지 못했어요.');
    }
  }

  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPages(1); };

  return (
    <>
      <PageTop title="챗봇 로그" sub="질문한 사람은 부서까지만 보여요 · 사번은 저장하지 않아요" search={<SearchBox value={q} onChange={reset(setQ)} placeholder="질문 내용 검색" />} />

      <div className="grid">
        <div className="card span4 kpi"><div className="label">이번 주 질문</div><div className="val">{s?.thisWeek ?? '–'}<small>건</small></div><div className="sub">{s ? `오늘 ${s.today}건 · 어제 ${s.yesterday}건` : '불러오는 중'}</div></div>
        <div className="card span4 kpi"><div className="label">근거 없음 응답 · 이번 주</div><div className="val">{s?.refusedThisWeek ?? '–'}<small>건</small></div><div className="sub">{s ? `이번 주 질문의 ${pct(s.refusedRate)}% · 규정 보완 검토 대상` : '불러오는 중'}</div></div>
        <div className="card span4 kpi"><div className="label">규정 보완 요청</div><div className="val">{s?.flagged ?? '–'}<small>건</small></div><div className="sub">이 화면에서 표시한 질문</div></div>

        <div className="card span12">
          <div className="toolbar">
            <Chips label="응답" value={show} onChange={reset(setShow)} options={[
              { value: '전체', label: '전체', count: counts.data?.all },
              { value: '근거 없음', label: '근거 없음', count: counts.data?.refused },
            ]} />
            <label className="select">분야
              <select value={cat} onChange={(e) => reset(setCat)(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
          </div>
          {logs.error && <p className="empty">{logs.error} <button type="button" className="btn sm ghost" onClick={logs.reload}>다시 시도</button></p>}
          <div className="scroll">
            <table className="tbl">
              <thead><tr><th>시각</th><th>부서</th><th>분야</th><th>질문</th><th>응답 근거</th><th /></tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id}>
                    <td className="mono">{shortAt(l.at)}</td>
                    <td>{l.dept ?? '–'}</td>
                    <td>{l.category ?? '–'}</td>
                    <td className="wrap">{l.question}</td>
                    <td className="wrap">{l.refused
                      ? <span className="cite refuse"><Icon name="alert" />근거 조문 없음</span>
                      : l.citations.map((c) => <span key={c} className="cite"><Icon name="doc" />{c}</span>)}</td>
                    <td>{l.refused && (l.flagged
                      ? <span className="pill ok">요청함</span>
                      : <button type="button" className="btn sm ghost" onClick={() => flag(l)}>보완 요청</button>)}</td>
                  </tr>
                ))}
                {!logs.loading && !logs.error && rows.length === 0 && <tr><td colSpan={6} className="empty">조건에 맞는 질문이 없어요.</td></tr>}
                {logs.loading && rows.length === 0 && <tr><td colSpan={6} className="empty">불러오는 중…</td></tr>}
              </tbody>
            </table>
          </div>
          {logs.data && rows.length < logs.data.total && (
            <div className="act end gap-top">
              <button type="button" className="btn ghost" disabled={logs.loading} onClick={() => setPages((p) => p + 1)}>
                {logs.loading ? '불러오는 중…' : `더 보기 (${rows.length} / ${logs.data.total})`}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
