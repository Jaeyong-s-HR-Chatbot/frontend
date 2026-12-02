import { NURI_LABEL, type NuriState } from './nuriState';

/**
 * 누리 마스코트. 움직임은 SVG 파일 안의 CSS라 <img>로 불러도 돌아가요.
 * still이면 움직이지 않는 그림(public/brand/mascot/still/)을 써요.
 */
export function Nuri({ state, size = 44, still = false, decorative = false }: {
  state: NuriState; size?: number; still?: boolean; decorative?: boolean;
}) {
  return (
    <img
      className="nuri"
      src={`/brand/mascot/${still ? 'still/' : ''}nuri-${state}.svg`}
      width={size}
      height={Math.round(size * 262 / 240)}
      alt={decorative ? '' : `누리: ${NURI_LABEL[state]}`}
    />
  );
}
