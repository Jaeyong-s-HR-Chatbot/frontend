# 누리철도 HR 포털

<img src="public/brand/mascot/nuri-greet.svg" width="140" align="right" alt="손을 흔드는 누리">

**임직원과 인사팀이 HR 챗봇 "누리"를 쓰는 웹 화면이에요.**

규정을 물어보면 근거 조문과 신청 서식까지 보여 주고, 기밀문서는 로그인한 사람의 권한만큼만 열어 줘요. 답변은 [backend](https://github.com/Jaeyong-s-HR-Chatbot/backend)가 만들어요.

![React](https://img.shields.io/badge/React_19-22304a?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-22304a?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_6-22304a?logo=vite&logoColor=white)

![임직원 화면. 왼쪽에 메뉴, 가운데에 대시보드, 오른쪽에 챗봇이 있어요](docs/images/employee.png)

## 빠른 시작

Node.js 22에서 실행하는 것을 권해요.

```bash
npm install
npm run dev
```

http://localhost:5173 을 열고 **임직원으로 보기** 또는 **인사팀으로 보기**를 눌러요. 서버 없이 **예시 모드**로 바로 볼 수 있어요.

### 실제 서버에 연결하기

`.env.example`을 `.env`로 복사하고 이렇게 바꾼 뒤 다시 실행해요.

```ini
VITE_API_URL=http://localhost:8000
VITE_USE_MOCK=false
```

| | 예시 모드 (기본) | 서버 연결 |
| --- | --- | --- |
| **로그인** | 버튼 또는 예시 계정 | backend에 등록된 사번 |
| **챗봇 답변** | 미리 넣어 둔 답 | 규정·인사 DB를 찾아 만든 답 |
| **기밀문서** | 예시 문서 | 서버에 올린 문서 |

> [!NOTE]
> 다른 주소에서 화면을 열면 backend의 `CORS_ORIGINS`에 그 주소를 넣어야 해요.

<details>
<summary><b>예시 계정 보기</b></summary>

비밀번호는 모두 `Test1234!`이고, 사람은 모두 가상이에요.

| 사번 | 이름 | 소속 | 화면 |
| --- | --- | --- | --- |
| `E1584` | 이서준 | 신호팀 4급 | 임직원 |
| `E1422` | 장경수 | 교육훈련팀 4급 | 임직원 (기밀문서 시연용) |
| `E1307` | 김수아 | 인사팀 2급 | 인사팀 |
| `E1707` | 김영길 | 인사팀 5급, 노사 담당 | 인사팀 (기밀문서 시연용) |

나머지 계정은 [`src/api/mock.ts`](src/api/mock.ts)에 있어요.

</details>

## 챗봇

어느 화면에서든 오른쪽에 떠 있고, 왼쪽 가장자리를 끌면 너비가 바뀌어요. 앞 대화를 기억해서 이어 물을 수 있고, **새 대화**를 누르면 처음부터 다시 시작해요.

**답변 종류에 따라 필요한 것만 덧붙여요.**

| 붙는 것 | 언제 | 화면 |
| --- | --- | --- |
| **근거 조문** | 규정을 찾아 답했을 때 | `취업규칙 제23조` 같은 칩 |
| **굵은 글씨** | 날짜·금액·기간·비율이 있을 때 | 화면에서 자동으로 강조 |
| **서식 카드** | 신청서가 필요할 때 | 누르면 원본 PDF의 서식 쪽을 그림으로 보여 줘요 |
| **챙길 일** | 이어서 할 일이 있을 때 | 순서 목록 |
| **표** | 인사팀이 집계를 물었을 때 | 처음 10줄, 나머지는 펼쳐 보기 |
| **문서 카드** | 관련 기밀문서가 있을 때 | 누르면 권한에 맞는 문서를 열어요 |

### 누리의 표정

답변 상태에 따라 누리의 모습이 바뀌어요.

| <img src="public/brand/mascot/nuri-greet.svg" width="90" alt="인사"> | <img src="public/brand/mascot/nuri-search.svg" width="90" alt="찾는 중"> | <img src="public/brand/mascot/nuri-answer.svg" width="90" alt="답변"> | <img src="public/brand/mascot/nuri-sorry.svg" width="90" alt="못 찾음"> | <img src="public/brand/mascot/nuri-stop.svg" width="90" alt="멈춤"> | <img src="public/brand/mascot/nuri-go.svg" width="90" alt="원문 열람"> |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 인사 | 찾는 중 | 답변 | 근거를 못 찾음 | 권한 밖이라 멈춤 | 원문 열람 허용 |

어떤 답에 어떤 표정을 쓸지는 [`nuriState.ts`](src/components/nuriState.ts)에서 정해요.

## 기밀문서

**가리는 일은 서버가 하고, 화면은 받은 대로 보여 줘요.** 가린 부분은 원문이 브라우저로 오지 않아서 개발자 도구로도 볼 수 없어요.

```mermaid
flowchart LR
    U["문서 보기 클릭"] --> S["backend<br/>권한 확인"]
    S -->|담당자| A["원문 표시"]
    S -->|그 밖의 직원| B["가린 문서 표시"]
    S -->|열람 권한 없음| C["열지 않음"]
    classDef server fill:#bfe8fb,stroke:#2b7fa8,color:#22304a
    classDef ok fill:#c9efd9,stroke:#2f8a5b,color:#22304a
    classDef part fill:#ffc93d,stroke:#b98a00,color:#22304a
    classDef stop fill:#f6d5d2,stroke:#b4483f,color:#22304a
    class S server
    class A ok
    class B part
    class C stop
```

![이름과 배점이 비공개로 가려지고 열람자 이름이 비스듬히 깔린 문서 화면](docs/images/document.png)

- **짧은 정보**는 `비공개` 칩으로, **발언 전체**는 점선 상자로 보여 줘요.
- 문서 위에 열람한 사람의 **이름·사번·시각**을 워터마크로 깔아요.

인사팀은 **문서 관리** 메뉴에서 문서를 올리고, 미리 보고, 지울 수 있어요. 올리기는 노사·징계 담당 권한이 있어야 하고, 실제 서버는 **미리 등록해 둔 50MB 이하 PDF**만 받아요. 가리는 방법과 권한 기준은 [backend](https://github.com/Jaeyong-s-HR-Chatbot/backend#기밀문서)에 있어요.

### 시연 화면

**AI 챗봇 시연** 메뉴에서 같은 질문에 권한마다 어떻게 다르게 답하는지 세 단계로 볼 수 있어요. 질문 카드를 누르면 오른쪽 챗봇에 바로 물어봐요.

![권한 우회 시도를 보여 주는 시연 화면. 기밀 발언 세 개가 가려져 있어요](docs/images/demo.png)

## 화면 구성

로그인한 사람이 **인사팀이면 인사팀 화면**, 아니면 임직원 화면이 열려요.

![인사팀 대시보드. 결재 대기, 챗봇 질문 수, 휴직자 요약이 보여요](docs/images/hr.png)

챗봇과 관련된 화면만 서버와 연결돼 있어요. 나머지 인사 업무 화면은 **예시 데이터로 만든 목업**이라, 결재를 승인해도 새로고침하면 처음으로 돌아가요.

| 화면 | 쓰는 사람 | 내용 | 데이터 |
| --- | --- | --- | --- |
| **챗봇** | 모두 | 규정 질문, 본인 정보, 인사팀 집계 | 서버 |
| **문서 관리** | 인사팀 | 기밀문서 올리기·미리보기·삭제 | 서버 |
| **챗봇 로그** | 인사팀 | 질문 기록, 근거 없던 답, 규정 보완 표시 | 서버 |
| **규정 관리** | 인사팀 | 챗봇이 찾는 규정 목록 | 서버 |
| **AI 챗봇 시연** | 모두 | 권한별 답변 비교 | 질문은 서버, 문서는 예시 |
| **인사팀 대시보드** | 인사팀 | 결재·인원·챗봇 질문 요약 | 챗봇 통계만 서버 |
| **임직원 대시보드** | 임직원 | 연차·출장·신청 현황 | 예시 |
| **임직원 · 결재 · 근태 · 급여** | 인사팀 | 인사 업무 화면 | 예시 |

임직원 메뉴의 근태·급여·출장·교육·복리후생은 이름만 있고 화면은 없어요.

## 서버와 주고받는 것

API를 부르는 코드는 [`src/api/client.ts`](src/api/client.ts) 한 파일에 모여 있어요. 로그인하면 받은 토큰을 모든 요청에 붙이고, **사번을 따로 보내지 않아요.** 누구인지는 서버가 토큰으로 확인해요.

| 요청 | 쓰는 곳 |
| --- | --- |
| `POST /auth/login` · `GET /me` | 로그인, 역할 확인 |
| `POST /chat` | 챗봇 질문 |
| `GET /forms/{form_id}/pages/{n}` | 서식 보기 |
| `GET` `POST /documents` · `GET` `DELETE /documents/{doc_id}` | 문서 관리, 문서 보기 |
| `GET /admin/chat-logs` · `GET /admin/chat-logs/stats` · `POST /admin/chat-logs/{id}/flag` | 챗봇 로그, 대시보드 통계 |
| `GET /admin/regulations` | 규정 관리 |

응답 형식은 [`src/types.ts`](src/types.ts)에 있어요.

## 폴더 구조

```text
src/
├─ api/
│  ├─ client.ts          서버 요청 (예시 모드면 mock.ts를 대신 씀)
│  ├─ mock.ts            예시 계정·답변·기밀문서
│  ├─ hrData.ts          임직원·급여·규정 예시 데이터
│  └─ hrMock.ts          결재·챗봇 로그 예시 데이터
├─ components/
│  ├─ ChatPanel.tsx      오른쪽 챗봇
│  ├─ AnswerTable.tsx    인사팀 집계 표
│  ├─ DocViewer.tsx      기밀문서 보기
│  ├─ FormViewer.tsx     서식 보기
│  ├─ UploadDialog.tsx   문서 올리기
│  ├─ Nuri.tsx           누리 마스코트
│  └─ highlight.ts       답변에서 굵게 할 값 찾기
├─ pages/                로그인, 대시보드, 문서 관리, 시연
│  └─ hr/                인사팀 메뉴별 화면
├─ types.ts              서버 응답 형식
└─ styles.css            디자인
public/brand/            로고와 누리 그림
```

## 빌드

```bash
npm run build      # 타입 검사 후 dist/ 에 결과물 만들기
npm run preview    # 만든 결과물 확인
npm run lint       # 코드 검사
```

`VITE_`로 시작하는 설정은 **빌드할 때 결과물에 박혀요.** 서버 주소를 바꿨다면 다시 빌드해 주세요.

---

<sub>[전체 프로젝트 보기](https://github.com/Jaeyong-s-HR-Chatbot) · 누리철도는 가상 회사이고 임직원과 회의록도 모두 가상이에요.</sub>
