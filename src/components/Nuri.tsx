import type { ChatMessage } from '../types';

/** 누리 마스코트 상태. public/brand/mascot/nuri-{상태}.svg 파일과 이름이 같아요 */
export type NuriState = 'greet' | 'search' | 'answer' | 'stop' | 'go' | 'sorry';

const LABEL: Record<NuriState, string> = {
  greet: '인사', search: '찾는 중', answer: '답변', stop: '권한 밖이라 멈춤', go: '원문 열람 허용', sorry: '못 찾음',
};

/** 마지막 봇 답변과 로딩 여부로 누리 상태를 정해요 */
export function nuriState(messages: ChatMessage[], loading: boolean): NuriState {
  if (loading) return 'search';
  const last = [...messages].reverse().find((m) => m.from === 'bot');
  if (!last || messages.length <= 1) return 'greet';
  if (last.refused) return 'sorry';
  if (last.notes?.some((n) => n.tone === 'secure')) return 'stop';
  if (last.documents?.some((d) => d.view === 'original')) return 'go';
  return 'answer';
}

/** 움직이는 누리. 움직임은 SVG 파일 안의 CSS라 <img>로 불러도 돌아가요 */
export function Nuri({ state, size = 44 }: { state: NuriState; size?: number }) {
  return (
    <img
      className="nuri"
      src={`/brand/mascot/nuri-${state}.svg`}
      width={size}
      height={Math.round(size * 262 / 240)}
      alt={`누리: ${LABEL[state]}`}
    />
  );
}
