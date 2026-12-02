import type { ChatMessage } from '../types';

/** 누리 마스코트 상태. public/brand/mascot/nuri-{상태}.svg 파일과 이름이 같아요 */
export type NuriState = 'greet' | 'search' | 'answer' | 'stop' | 'go' | 'sorry';

export const NURI_LABEL: Record<NuriState, string> = {
  greet: '인사', search: '찾는 중', answer: '답변', stop: '권한 밖이라 멈춤', go: '원문 열람 허용', sorry: '못 찾음',
};

/** 봇 답변 하나의 누리 상태 */
export function msgState(m: ChatMessage): NuriState {
  if (m.id === 0) return 'greet';
  // 서버가 권한 때문에 막은 답(refusal: 'no_access')은 못 찾음이 아니라 멈춤
  if ('refusal' in m && m.refusal === 'no_access') return 'stop';
  if (m.refused) return 'sorry';
  if (m.notes?.some((n) => n.tone === 'secure')) return 'stop';
  if (m.documents?.some((d) => d.view === 'original')) return 'go';
  return 'answer';
}

/** 챗 헤더의 누리: 답을 기다리면 찾는 중, 아니면 마지막 봇 답변의 상태 */
export function nuriState(messages: ChatMessage[], loading: boolean): NuriState {
  if (loading) return 'search';
  const last = [...messages].reverse().find((m) => m.from === 'bot');
  return last ? msgState(last) : 'greet';
}
