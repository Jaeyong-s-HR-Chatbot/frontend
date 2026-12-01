import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { fetchFormPage } from '../api/client';
import type { FormRef } from '../types';
import { Icon } from './Icon';

/** 서식 보기: 원본 규정 PDF에서 서식이 있는 쪽만 그림으로 보여줘요 (사내규정 공개 서식이라 가림·워터마크 없음) */
export function FormViewer({ form, onClose }: { form: FormRef & { form_id: string; pages: number }; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [urls, setUrls] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  useEffect(() => {
    let alive = true;
    let made: string[] = [];
    Promise.all(Array.from({ length: form.pages }, (_, i) => fetchFormPage(form.form_id, i + 1)))
      .then((u) => {
        made = u;
        if (alive) setUrls(u);
        else u.forEach(URL.revokeObjectURL);
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : '알 수 없는 오류'));
    return () => {
      alive = false;
      made.forEach(URL.revokeObjectURL);
    };
  }, [form.form_id, form.pages]);

  const close = () => ref.current?.close();
  const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => { if (e.target === e.currentTarget) close(); };
  const where = [form.code, form.citation, form.page ? `원본 ${form.page}쪽` : null].filter(Boolean).join(' · ');

  return (
    <dialog ref={ref} className="docview formview" onClose={onClose} onClick={onBackdrop} aria-labelledby="formview-title">
      <div className="dv-panel">
        <header className="dv-head">
          <span className="dv-ico"><Icon name="file" /></span>
          <div className="dv-title">
            <b id="formview-title">{form.title}</b>
            {where && <small>{where}</small>}
          </div>
          <button type="button" className="dv-close" onClick={close} aria-label="닫기"><Icon name="x" /></button>
        </header>

        <div className="dv-body">
          {error ? (
            <p className="dv-state error">서식을 열지 못했어요. {error}</p>
          ) : !urls ? (
            <p className="dv-state">서식을 불러오는 중이에요…</p>
          ) : (
            urls.map((u, i) => (
              <figure key={u} className="form-page">
                <img src={u} alt={`${form.title} ${urls.length > 1 ? `${i + 1}/${urls.length}쪽` : ''}`.trim()} />
                {urls.length > 1 && <figcaption>{i + 1} / {urls.length}쪽</figcaption>}
              </figure>
            ))
          )}
        </div>

        {form.source_file && <footer className="dv-foot">{form.source_file} 원본 페이지예요</footer>}
      </div>
    </dialog>
  );
}
