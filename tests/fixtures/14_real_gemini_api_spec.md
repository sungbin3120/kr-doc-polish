# `/api/analyze/init` 기술 명세서

## 1. 개요

GitHub 공개 프로필을 조회해 개발자 MBTI 분석을 초기화하고 결과를 반환하는 `POST` API다. 기본 동작은 서버 캐시를 우선 조회하며, 필요 시 실시간 재분석을 수행한다.

## 2. 요청 파라미터 (JSON Body)

* **`username`** (`string`, 필수): 분석 대상 GitHub 사용자명
* **`mode`** (`string`, 선택): 분석 깊이 (`quick` | `deep`, 기본값 `quick`)
* **`nocache`** (`boolean`, 선택): `true` 설정 시 캐시를 무시하고 새로 분석 (기본값 `false`)
* **`timeoutMs`** (`number`, 선택): 외부 API 대기 제한 시간(ms, 기본값 `5000`)

## 3. 응답 필드

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `jobId` | `string` | 분석 요청 고유 식별자 |
| `mbti` | `string` | 산출된 개발자 MBTI 유형 (예: `INTJ`) |
| `cached` | `boolean` | 캐시 데이터 반환 여부 |
| `analyzedAt` | `string` | 분석 완료 시각 (ISO 8601) |

## 4. 호출 예시

```javascript
const res = await fetch('/api/analyze/init', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: 'octocat',
    mode: 'quick',
    nocache: false,
    timeoutMs: 5000,
  }),
});
const data = await res.json();

```

## 5. 예외 처리 규칙

* **`400 Bad Request`**: `username` 누락, 허용되지 않은 `mode` 값, 또는 대상이 개인이 아닌 **Organization 계정**인 경우 반환한다.
* **`404 Not Found`**: GitHub에 존재하지 않는 사용자명일 때 반환한다.
* **`429 Too Many Requests`**: 외부 API 호출 제한(Rate Limit) 초과 시 반환한다.
* **`504 Gateway Timeout`**: `timeoutMs` 이내에 분석을 완료하지 못하면 반환한다.
