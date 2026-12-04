# kr-doc-polish

한국어 기획서, PRD, 기술 문서, 보고서, 블로그 초안에서 **최신 AI 특유의 껍데기 문장·번역투 군집·장문 복문 벽·반전 대구·마무리 재탕**을 걷어내되, **원문의 사실·조건·어조와 사람이 잘 쓴 문장은 건드리지 않도록 설계된 오픈소스 에이전트 스킬**입니다.

---

## 왜 단순 치환 프롬프트가 아닌가?

`"중요합니다 → 핵심입니다"` 같은 1:1 치환 규칙을 걸면 치환어가 문서 전체에 도배되며 오히려 **2차 AI 어투**가 생깁니다. `kr-doc-polish`는 다음 4가지 안전장치로 과교정과 의미 왜곡을 막습니다.

1. **밀도·반복 기반 진단 (오탐 억제)**: 문서에 `"중요합니다"`나 `"~을 통해"`가 1~2번 자연스럽게 쓰인 경우 건드리지 않습니다. 코드 블록·표·인용문·YAML frontmatter·API 파라미터 목록·짧은 개조식 메모도 자동 예외 처리합니다.
2. **단어 치환 대신 구조 수술**: 정보 없는 도입·결론 껍데기와 마무리 앵무새 재탕은 삭제하고, 근거가 빠진 빈 수식어 문장은 문맥 사실과 합치거나 `[확인 필요]`(문서당 최대 5개 상한)로 표시합니다.
3. **사후 불변 조건 자동 검증 (`verify_edit.mjs`)**: 수정 후 숫자·버전·인라인/펜스 코드 누락(`MISSING_FACT_OR_CODE`), 조건/불확실성 뉘앙스 증발(`MODALITY_DRIFT`), 특정 치환어 폭증(`REPLACEMENT_TIC_SPIKE`)을 자동으로 검사합니다.
4. **의존성 0개 (Zero-Dependency)**: 별도 `npm install` 없이 Node.js 20+ 표준 모듈만으로 즉시 실행됩니다.

---

## 주요 탐지 항목 (`analyze_doc.mjs` v1.2)

| 코드 | 탐지 대상 | 예외 / 안전장치 |
| :--- | :--- | :--- |
| `CLICHE_CLUSTER` | 번역투(`~을 통해/통한`), 과잉 강조(`엄격히 준수`, `일절`), 공허 미사여구 밀집 | 1,000자당 4회 이상 + 총 4회 이상 군집 시에만 경고 (1~2회 자연 사용 통과) |
| `SHELL_INTRO` / `SHELL_OUTRO` | 도입·마무리 껍데기 문장 (`오늘날 빠르게 변화하는...`, `결론적으로 큰 가치를...`) | 첫 2줄 / 마지막 2줄 산문만 검사 |
| `CLOSING_ECHO` | `마무리/결론` 섹션이 앞 본문 수치·코드·용어를 그대로 재탕 | 4개 이상(60%↑) 반복 시에만 경고, `다음 일정` 등 액션 섹션 제외 |
| `LONG_SENTENCE_WALL` | 공백 제외 평균 55자 이상 장문 복문 벽 | 짧은 문서/개조식 게이트 적용 |
| `ANTITHESIS_CLICHE` | `"단순히 A가 아니라 B"`, `"A 자체보다 B"` 반전 대구 반복 | 2회 이상 반복 시에만 경고 |
| `ABSTRACT_TRIAD` | `"성능, 확장성, 보안성"` 같은 추상 명사 3단 나열 | 구체 명사 목록 제외 |
| `TEXTBOOK_ENUMERATION` | `첫 번째로 → 두 번째로 → 마지막으로` 교과서 서수 나열 | 3회 이상 연속 시에만 경고 |
| `TEXTBOOK_MORAL` | `"중요하다는 것을 배웠다"`, `"점을 체감했다"`, `"핵심임을 확인했다"` | - |
| `MECHANICAL_BOLD_COLON_LIST` | 4개 이상 연속된 `- **키워드**: 설명` 대칭 불릿 | `tech-spec` 프로필 및 API/파라미터/체크리스트 섹션 자동 면제 |
| `REGISTER_MIXING` | 한 문서 내 어조 혼용 (`합니다체` vs `해요체` vs `평서체`) | 인용문(`"..."`, `>`), 코드 블록, 정상적인 `평서체+개조식` 조합 면제 |

---

## 실전 검증 벤치마크 (실제 GPT · Gemini 생성 문서 6편 + 오탐 가드)

| 테스트 대상 | 기대 동작 | v1.2 결과 |
| :--- | :--- | :--- |
| **실제 GPT 기획서** (`09_real_gpt_proposal.md`) | `ABSTRACT_TRIAD`, `~을 통해/통한`, 과잉 표현 탐지 + 팩트/모달리티 보존 | **탐지 성공 · 교정본 `verify_edit` PASS** |
| **실제 Gemini 기획서** (`10_real_gemini_proposal.md`) | `LONG_SENTENCE_WALL`(64.4자), `CLOSING_ECHO`, `CLICHE_CLUSTER` 탐지 | **탐지 성공 · 교정본 `verify_edit` PASS** |
| **실제 GPT 기술 블로그** (`11_real_gpt_blog.md`) | `ANTITHESIS_CLICHE`(4회), `TEXTBOOK_ENUMERATION`, `TEXTBOOK_MORAL` 탐지 | **탐지 성공 · 교정본 `verify_edit` PASS** |
| **실제 Gemini 기술 블로그** (`12_real_gemini_blog.md`) | `TEXTBOOK_MORAL` 탐지 + 과거형 평서체 100% 분류 | **탐지 성공 · 교정본 `verify_edit` PASS** |
| **실제 GPT · Gemini API 명세서** (`13`, `14`) | 코드·표·파라미터·예외 목록에서 **오탐 0건 & 억지 수정 방지** | **둘 다 경고 0건 (`pass`)** |
| **정상 사람 보고서 · 짧은 PR 메모** (`03`, `05`) | 자연스러운 1~2회 표현과 짧은 개조식 문서에서 **오탐 0건** | **둘 다 경고 0건 (`pass`)** |
| **악성 수정본** (`07_edited_bad_drift.md`) | 숫자/코드 삭제, 모달리티 증발, `[확인 필요]` 6개 도배, `핵심` 치환 폭증 차단 | **`verify_edit` 4종 에러 전부 차단** |

---

## 설치 및 사용 방법

### 에이전트 스킬로 설치
이 리포지토리를 프로젝트의 `.agents/skills/kr-doc-polish/` (또는 글로벌 스킬 폴더)에 복사하면 Antigravity, Codex, Claude Code 등 `SKILL.md` 표준을 지원하는 에이전트에서 자동으로 인식됩니다.

### CLI 스크립트 단독 실행
```bash
# 1. 문서 진단
node scripts/analyze_doc.mjs path/to/doc.md --profile auto

# 2. 수정본 불변 조건 검증
node scripts/verify_edit.mjs path/to/original.md path/to/edited.md --mode light

# 3. 전체 제약 조건 자동 테스트 실행 (14개 테스트, 의존성 0개)
npm test
```

---

## 디렉터리 구조

```text
kr-doc-polish/
├── SKILL.md                           # 에이전트용 핵심 스킬 지시서
├── README.md                          # 프로젝트 소개, 탐지 항목 및 벤치마크
├── LICENSE                            # MIT License
├── package.json                       # 의존성 0개 패키지 메타데이터
├── .github/workflows/test.yml         # Node 20 / 22 자동 테스트 CI
├── references/
│   ├── profiles-and-invariants.md     # 문서 유형별 어조·불변 보존 규칙
│   └── rewrite-patterns.md            # 구조적 퇴고 패턴 예시집
├── scripts/
│   ├── analyze_doc.mjs                # 의존성 0개 한국어 문서 진단기
│   └── verify_edit.mjs                # 사후 팩트·모달리티·2차 AI어투 검증기
└── tests/
    ├── fixtures/                      # AI 초안, 정상 사람 글, 실제 GPT/Gemini 6편 포함 14종
    └── run_tests.mjs                  # node:test 자동 검증 스위트 (14 tests)
```
