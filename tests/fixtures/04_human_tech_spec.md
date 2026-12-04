---
title: DevMBTI Analyze API Specification
version: 1.0.0
---

# DevMBTI Analyze API 명세서

공개 GitHub 프로필만 조회해 4축 초기 점수와 적응형 질문 목록을 반환한다.
비공개 리포지토리 코드는 절대 읽지 않음.

> 외부 가이드 인용: "오늘날 빠르게 변화하는 API 생태계에서 효과적인 캐싱은 매우 중요합니다."

## API 파라미터 명세

- **username**: 조회할 GitHub 개인 계정 아이디 (필수, Organization 계정은 400 반환)
- **mode**: 분석 모드 (`basic` 또는 `oauth_read_user`, 기본값 `basic`)
- **lang**: 결과 문구 언어 코드 (현재 `ko`만 지원)
- **nocache**: 캐시 우회 여부 (기본값 `false`, 디버깅 전용)
- **timeoutMs**: 업스트림 GitHub 호출 제한 시간 (기본값 `8000`)

## 응답 필드 요약

| 필드 | 설명 | 비고 |
| :--- | :--- | :--- |
| `status` | 성공적으로 처리된 상태 코드 | `ok` 또는 `error` |
| `axes` | 다양한 4축 점수 및 신뢰도 | `-100 ~ +100` |
| `quizPlan` | 효과적인 적응형 질문 목록 | 최소 2개, 최대 10개 |

## 호출 예시

```ts
// 성공적으로 응답을 수신한 경우의 예시 (코드 블록은 검사 제외)
const res = await fetch('/api/analyze/init', {
  method: 'POST',
  body: JSON.stringify({ username: 'octocat', mode: 'basic' }),
});
```

## 처리 규칙

1. `user.type === "Organization"`이면 즉시 HTTP 400을 반환한다.
2. 공개 리포가 0개이면 에러를 내지 않고 설문 전용 모드로 전환함.
3. 응답 결과는 최대 6시간 캐싱 예정.
