import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Nuri } from './Nuri';
import { msgState, nuriState } from './nuriState';
import { sendChat, USE_MOCK } from '../api/client';
import { LEVEL_LABEL, type ChatMessage, type FormRef, type Me } from '../types';
import { DocViewer } from './DocViewer';
import { FormViewer } from './FormViewer';
import { Icon } from './Icon';
import { AnswerTable } from './AnswerTable';
import { splitKeyValues } from './highlight';

const ASK_EVENT = 'hr-chat-ask';

/** 오른쪽 챗봇에 질문을 보내요 (챗봇 패널이 떠 있을 때만 동작) */
// eslint-disable-next-line react-refresh/only-export-components
export function askChatbot(text: string) {
  window.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: text }));
}

const SUGGESTIONS: Record<Me['role'], string[]> = {
  employee: ['승진심사 기준 알려줘', '광역시 1박 2일 출장비는?', '올해 연차 몇 개야?', '부모님 가족수당 받을 수 있어?', '결혼하면 경조금 얼마야?'],
  hr_admin: ['승진심사 기준 알려줘', '가족돌봄휴가는 며칠이야?', '병가 진단서 기준은?', '출장비 숙박 상한은?'],
};

const DOCK_KEY = 'hr_dock_width';
const DOCK_MIN = 320;
const dockMax = () => Math.max(DOCK_MIN, Math.min(960, window.innerWidth - 480));
const clampDock = (w: number) => Math.round(Math.min(dockMax(), Math.max(DOCK_MIN, w)));

function readDockWidth(): number | null {
  try {
    const v = Number(localStorage.getItem(DOCK_KEY));
    return v > 0 ? v : null;
  } catch { return null; }
}

/** 챗봇 패널 왼쪽 가장자리를 끌어서 너비를 바꿔요. 더블클릭하면 기본 너비로 돌아가요. */
function useDockWidth() {
  const [width, setWidth] = useState<number | null>(readDockWidth);

  useEffect(() => {
    const root = document.documentElement;
    // 창 크기가 바뀌어도 본문이 너무 좁아지지 않게 다시 맞춰요
    const apply = () => {
      if (width == null) root.style.removeProperty('--dock-w');
      else root.style.setProperty('--dock-w', `${clampDock(width)}px`);
    };
    apply();
    try {
      if (width == null) localStorage.removeItem(DOCK_KEY); else localStorage.setItem(DOCK_KEY, String(width));
    } catch { /* 저장 못 해도 이번 화면에선 동작 */ }
    window.addEventListener('resize', apply);
    return () => window.removeEventListener('resize', apply);
  }, [width]);

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    document.body.classList.add('resizing');
    const move = (ev: PointerEvent) => setWidth(clampDock(window.innerWidth - ev.clientX));
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      document.body.classList.remove('resizing');
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  }

  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? 80 : 20;
    const cur = width ?? (e.currentTarget.parentElement?.getBoundingClientRect().width ?? 480);
    if (e.key === 'ArrowLeft') { e.preventDefault(); setWidth(clampDock(cur + step)); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setWidth(clampDock(cur - step)); }
    else if (e.key === 'Home' || e.key === 'Escape') { e.preventDefault(); setWidth(null); }
  }

  return { width, onPointerDown, onKeyDown, reset: () => setWidth(null) };
}

export function ChatPanel({ me }: { me: Me }) {
  const dock = useDockWidth();
  const greeting = (): ChatMessage => (
    { id: 0, from: 'bot', text: `안녕하세요, ${me.name} 님. 연차, 수당, 출장, 교육, 복리후생 규정을 물어보시면 근거 조문과 함께 알려드려요.` });
  const [messages, setMessages] = useState<ChatMessage[]>(() => [greeting()]);
  // 멀티턴: 서버가 준 대화 id를 다음 질문에 그대로 보내요 ("그럼 배우자는?"처럼 앞 대화를 이어 묻기)
  const threadId = useRef<string | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [openDoc, setOpenDoc] = useState<string | null>(null);
  const [openForm, setOpenForm] = useState<(FormRef & { form_id: string; pages: number }) | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastBotId = [...messages].reverse().find((m) => m.from === 'bot')?.id;
  const nextId = useRef(1);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // 표가 붙은 답변은 길어서 끝이 아니라 시작 부분을 보여줘요
    const answer = !loading && messages[messages.length - 1]?.table ? (list.lastElementChild as HTMLElement) : null;
    list.scrollTo({ top: answer ? answer.offsetTop - list.offsetTop - 12 : list.scrollHeight });
  }, [messages, loading]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setInput('');
    setMessages((m) => [...m, { id: nextId.current++, from: 'user', text: q }]);
    setLoading(true);
    try {
      const res = await sendChat(q, threadId.current);
      if (res.thread_id) threadId.current = res.thread_id;
      setMessages((m) => [...m, {
        id: nextId.current++, from: 'bot', text: res.answer, citations: res.citations, refused: res.refused,
        documents: res.documents, notes: res.notes, forms: res.forms, todos: res.todos, table: res.table,
      }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '알 수 없는 오류';
      setMessages((m) => [...m, { id: nextId.current++, from: 'bot', text: `답변을 가져오지 못했어요. ${msg}`, refused: true }]);
    } finally {
      setLoading(false);
    }
  }

  /** 새 대화: 화면과 대화 id를 비워서 서버가 앞 대화를 잊게 해요 */
  function newChat() {
    if (loading) return;
    threadId.current = null;
    setMessages([greeting()]);
    setInput('');
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  // 다른 화면(시연 페이지 등)에서 askChatbot() 으로 보낸 질문을 받아요
  const askRef = useRef(ask);
  useEffect(() => { askRef.current = ask; });
  useEffect(() => {
    const onAsk = (e: Event) => askRef.current((e as CustomEvent<string>).detail);
    window.addEventListener(ASK_EVENT, onAsk);
    return () => window.removeEventListener(ASK_EVENT, onAsk);
  }, []);

  return (
    <section className="dock" aria-label="HR 챗봇">
      <div
        className="dock-resize"
        role="separator"
        aria-orientation="vertical"
        aria-label="챗봇 패널 너비 조절 (더블클릭하면 기본값)"
        aria-valuenow={dock.width ?? undefined}
        aria-valuemin={DOCK_MIN}
        tabIndex={0}
        title="끌어서 너비 조절 · 더블클릭하면 기본값"
        onPointerDown={dock.onPointerDown}
        onDoubleClick={dock.reset}
        onKeyDown={dock.onKeyDown}
      />
      <header>
        <div className="bot">
          <Nuri state={nuriState(messages, loading)} size={80} />
        </div>
        <div>
          <b>누리 HR 도우미</b>
          <small><span className={`dot ${USE_MOCK ? 'mock' : ''}`} />{USE_MOCK ? '예시 모드 · 미리 넣은 답변' : '사내규정 기반 답변 · 근거 조문 표시'}</small>
        </div>
        <button type="button" className="new-chat" onClick={newChat} disabled={loading || messages.length <= 1}
          title="앞 대화를 지우고 새로 물어봐요">새 대화</button>
      </header>

      <div className="msgs" ref={listRef} aria-live="polite">
        {messages.map((m) =>
          m.from === 'user' ? (
            <div key={m.id} className="m u">{m.text}</div>
          ) : (
            <div key={m.id} className={`m a${m.table ? ' wide' : ''}`}>
              <Nuri state={msgState(m)} size={62} still={m.id !== lastBotId || loading} decorative />
              <div className="bub">
                {m.refused ? m.text : splitKeyValues(m.text).map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p))}
                {m.table && <AnswerTable table={m.table} />}
                {((m.citations?.length ?? 0) > 0 || (m.notes?.length ?? 0) > 0) && (
                  <div className="cites">
                    {m.citations?.map((c) => (
                      <span key={c.title} className="cite"><Icon name="doc" />{c.title}</span>
                    ))}
                    {m.notes?.map((n) => (
                      <span key={n.label} className={`note ${n.tone}`}>{n.tone === 'secure' && <Icon name="lock" />}{n.label}</span>
                    ))}
                  </div>
                )}
                {m.forms && m.forms.length > 0 && (
                  <div className="forms" aria-label="서식">
                    {m.forms.map((f) => {
                      const body = (
                        <>
                          <span className="ico"><Icon name="file" /></span>
                          <span className="t"><b>{f.title}</b>{f.code && <small>{f.code}</small>}</span>
                        </>
                      );
                      const { form_id, pages } = f;
                      if (form_id && pages) {
                        return (
                          <button key={f.title} type="button" className="form" onClick={() => setOpenForm({ ...f, form_id, pages })}
                            aria-label={`${f.title} 서식 보기`}>
                            {body}<span className="go">서식 보기</span>
                          </button>
                        );
                      }
                      return f.url
                        ? <a key={f.title} className="form" href={f.url} download>{body}</a>
                        : <div key={f.title} className="form">{body}</div>;
                    })}
                  </div>
                )}
                {m.todos && m.todos.length > 0 && (
                  <div className="todos">
                    <b>챙길 일</b>
                    <ol>{m.todos.map((t) => <li key={t}>{t}</li>)}</ol>
                  </div>
                )}
                {m.documents && m.documents.length > 0 && (
                  <div className="docs">
                    {m.documents.map((d) => (
                      <div key={d.doc_id} className={`docref ${d.confidential && d.view === 'original' ? 'open' : ''}`}>
                        <span className={`dv-ico ${d.confidential ? (d.view === 'original' ? 'ok' : 'sec') : ''}`}>
                          <Icon name={!d.confidential ? 'file' : d.view === 'original' ? 'unlock' : 'lock'} />
                        </span>
                        <div className="t">
                          <b>{d.title}</b>
                          <small>{d.confidential && d.view !== 'original' && <span className="lv sec">보안</span>}{d.view === 'original' ? '원본 열람 가능' : `보안등급에 맞춰 일부 가림${d.level ? ` · ${LEVEL_LABEL[d.level]} 이상 원본` : ''}`}</small>
                        </div>
                        <button type="button" onClick={() => setOpenDoc(d.doc_id)} aria-label={`${d.title} 문서 보기`}>문서 보기</button>
                      </div>
                    ))}
                  </div>
                )}
                {m.refused && (
                  <div className="cites"><span className="cite refuse"><Icon name="alert" />근거 조문 없음 · 인사팀 확인 필요</span></div>
                )}
              </div>
            </div>
          ),
        )}
        {loading && <div className="m a"><Nuri state="search" size={62} decorative /><div className="bub typing" aria-label="답변 작성 중"><i /><i /><i /></div></div>}
      </div>

      <div className="sugg">
        {SUGGESTIONS[me.role].map((s) => (
          <button key={s} type="button" onClick={() => ask(s)}>{s}</button>
        ))}
      </div>

      <form className="composer" onSubmit={onSubmit}>
        <div className="box">
          <input id="chat-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="광역시 1박 2일 출장비는 얼마예요?" aria-label="질문 입력" autoComplete="off" />
          <button type="submit" aria-label="보내기" disabled={loading || !input.trim()}><Icon name="send" /></button>
        </div>
        <p className="fine">답변은 등록된 사내규정을 기준으로 해요. 개인 상황은 인사팀에 확인해 주세요.</p>
      </form>

      {openDoc && <DocViewer docId={openDoc} me={me} onClose={() => setOpenDoc(null)} />}
      {openForm && <FormViewer form={openForm} onClose={() => setOpenForm(null)} />}
    </section>
  );
}
