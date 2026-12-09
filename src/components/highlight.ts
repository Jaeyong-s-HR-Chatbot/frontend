// 답변에서 굵게 보여줄 값: 날짜·금액·비율·기간·횟수. 조문 번호(제25조)와 연도만 적힌 말은 그대로 둬요.
const NUM = String.raw`\d+(?:,\d{3})*(?:\.\d+)?`;
const BOUND = String.raw`(?:\s?(?:이내|이상|이하|미만|초과|전까지|까지))?`;
const KEY = new RegExp(
  String.raw`(?<![\d,.제])(?:` + [
    String.raw`(?:\d{4}년\s?)?\d{1,2}월\s?\d{1,2}일`,
    String.raw`\d{4}-\d{2}-\d{2}`,
    String.raw`(?:${NUM}\s?(?:억|천만|백만|십만|만|천)\s?)+(?:${NUM}\s?)?원`,
    String.raw`${NUM}\s?(?:억|천만|백만|십만|만|천)?\s?원`,
    String.raw`[-−]?${NUM}\s?(?:%|퍼센트)`,  // 수익률 -0.81%는 마이너스까지 굵게
    String.raw`${NUM}\s?(?:일분|일|개월|주일|주|시간|박|회|배|명|개|세)`,
    String.raw`(?!\d{4}년)${NUM}\s?년`,
  ].join('|') + ')' + BOUND,
  'g',
);

/** 글을 [보통, 굵게, 보통, 굵게, …] 순서로 나눠요 (홀수 번째가 굵게) */
export function splitKeyValues(text: string): string[] {
  const parts: string[] = [];
  let last = 0;
  for (const m of text.matchAll(KEY)) {
    parts.push(text.slice(last, m.index), m[0]);
    last = m.index + m[0].length;
  }
  parts.push(text.slice(last));
  return parts;
}
