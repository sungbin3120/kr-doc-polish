# Document Profiles, Register Rules & Hard Invariants

## 1. Document Profiles (`--profile`)

| Profile | Typical Documents | Expected Register | Bold-Colon List Tolerance |
| :--- | :--- | :--- | :--- |
| `tech-spec` | PRD, RFC, API 명세, README, 아키텍처 문서, 장애 보고서 | 평서체(`~한다`) 또는 개조식(`~함`, `~예정`) | **높음** (파라미터·체크리스트·요구사항 목록은 구조적 반복 허용) |
| `business-doc` | 기획서, 제안서, 주간/월간 보고서, 의사결정 문서 | 합쇼체(`~합니다`) 또는 개조식 | **중간** (4개 이상 연속된 `**키워드**: 추상 설명`만 경고) |
| `tech-blog` | 기술 블로그, 트러블슈팅 기록, 회고, 아티클 | 평서체(`~했다`) 또는 해요체(`~해요`) | **낮음** (산문 흐름을 끊는 기계적 3~4단 나열 경고) |
| `general` | 일반 노트, 공지, 혼합 문서 | 원문의 지배적 어조 자동 유지 | **중간** |

## 2. Non-Prose Exclusions (Never Flag)

The analyzer and editor MUST ignore text inside:
- YAML frontmatter (`--- ... ---`)
- Fenced code blocks (`` ``` `` or `~~~`) and inline code (`` `...` ``)
- Blockquotes (`> ...`) and quoted dialogue (`"..."`)
- Markdown tables (`| ... |`)
- URLs and file paths

## 3. Hard Invariants (Semantic Preservation)

When shortening or restructuring Korean sentences, verify every single item below:

1. **Numbers & Units**: `6시간`, `300ms`, `99.9%`, `10,000원`, `v2.1.0`, `2026-12-04` must remain exact.
2. **Condition & Scope Markers**: Never delete `~경우`, `~조건에서`, `단,`, `제외`, `이상/이하`, `최대/최소`.
3. **Uncertainty & Responsibility Modality**:
   - Keep `~할 수 있다` / `가능성` distinct from `~한다`.
   - Keep `검토 중` / `예정` / `목표` distinct from `적용 완료` / `확정`.
4. **Domain Terminology**: Keep exact engineering/business terms (`멱등성`, `최종 일관성`, `레이스 컨디션`, `TTL`, `OAuth`) unless the author explicitly asks for a beginner-friendly rewrite.

## 4. Fallback Checklist (When Scripts Cannot Run)

If shell execution is unavailable, perform this lightweight manual pass:
1. Check length: if `< 450` non-space chars (≈ 600 chars with spaces), skip statistical rhythm checks; fix only obvious translationese and register mixing.
2. Scan first 2 lines and last 2 lines for boilerplate shells (`오늘날 빠르게 변화하는...`, `결론적으로 큰 가치를...`).
3. Spot clusters (3+ occurrences) of `효과적인`, `다양한`, `혁신적인`, `~을 통해`, `또한`, `더 나아가`.
4. Verify dominant register consistency outside quotes.
5. Re-read edited text against original to confirm zero dropped numbers, code tokens, or hedging phrases.
