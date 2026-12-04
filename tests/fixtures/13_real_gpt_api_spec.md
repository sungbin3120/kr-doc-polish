# 개발자 MBTI 분석 API 기술 명세서

## 1. 개요

GitHub 공개 프로필 및 저장소 활동 데이터를 기반으로 개발자의 MBTI 유형을 분석하는 API이다. 기존 분석 결과가 캐시에 존재하면 이를 우선 반환하며, 필요에 따라 신규 분석을 수행한다.

- **Endpoint:** `/api/analyze/init`
- **Method:** `POST`
- **Content-Type:** `application/json`

## 2. 요청 파라미터

| 파라미터 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `username` | string | Y | GitHub 사용자 ID |
| `mode` | string | N | 분석 모드 (`basic`, `deep`), 기본값 `basic` |
| `nocache` | boolean | N | 캐시 무시 여부, 기본값 `false` |
| `timeoutMs` | number | N | 요청 제한 시간(ms), 기본값 `10000` |

## 3. 응답 필드

| 필드 | 타입 | 설명 |
|---|---|---|
| `success` | boolean | 분석 성공 여부 |
| `username` | string | 분석 대상 사용자 ID |
| `mbti` | string | 개발자 MBTI 유형 |
| `scores` | object | 성향 지표별 분석 점수 |
| `cached` | boolean | 캐시 사용 여부 |
| `analyzedAt` | string | 분석 완료 시각(ISO 8601) |
| `error` | object | 실패 시 오류 코드 및 메시지 |

## 4. fetch 호출 예시

```javascript
const response = await fetch('/api/analyze/init', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: 'octocat',
    mode: 'basic',
    nocache: false,
    timeoutMs: 10000
  })
});

if (!response.ok) throw new Error(`HTTP ${response.status}`);
const result = await response.json();
```

## 5. 예외 처리 규칙

- `400 Bad Request`: 필수 파라미터 누락, 잘못된 입력 또는 Organization 계정 요청
- `404 Not Found`: GitHub 사용자 미존재
- `429 Too Many Requests`: API 호출 제한 초과
- `500 Internal Server Error`: 내부 분석 처리 실패
- `502 Bad Gateway`: 외부 API 응답 오류
- `504 Gateway Timeout`: 요청 제한 시간 초과

오류 응답은 `success: false`와 `error.code`, `error.message`를 포함하며, 내부 시스템 정보 및 인증 토큰은 노출하지 않는다.
