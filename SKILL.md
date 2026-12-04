---
name: kr-doc-polish
description: >-
  Diagnoses and polishes Korean technical documents, PRDs, proposals, reports,
  READMEs, and tech blog drafts to remove AI-like boilerplate, translationese
  clusters, and mechanical formatting without over-correcting natural human
  writing or distorting facts. Use when the user asks to polish, proofread,
  de-AI, or improve the readability of a Korean document.
---

# Korean Document Polisher (`kr-doc-polish`)

Remove AI-generated fluff, translationese clustering, and mechanical symmetry from Korean documents while **preserving the author's original voice, factual accuracy, and legal/technical precision**.

## Hard Invariants (Never Violate)

1. **No Blind Word Swaps**: Never replace a single natural occurrence of `"중요합니다"` or `"~을 통해"` with a fixed synonym. Only intervene when expressions cluster above threshold or carry zero information.
2. **Zero Fact or Modality Drift**: Preserve all numbers, versions, dates, proper nouns, code identifiers, technical terms, and uncertainty/condition markers (`~할 수 있음`, `검토 중`, `예정`, `가능성`, `단, ~제외`). Never turn a cautious statement into a certainty.
3. **Preserve Original Register**: Detect the document's dominant voice (`합니다체` / `해요체` / `평서체` / `개조식`) and keep it. Fix only unintended mixing within the same section.
4. **Cap `[확인 필요]` Tags at 5**: When a sentence lacks concrete evidence, delete empty filler if redundant, or mark at most **3–5 highest-impact gaps** with `[확인 필요: 구체적 수치/근거]` — never invent fake facts and never nag every paragraph.
5. **Respect Clean Human Writing**: If the diagnostic script reports `status: "pass"` (zero warnings), do **not** invent cosmetic edits. Report that the document already reads naturally.

## Workflow (Default: 1-Turn Delivery)

Unless the user asks for `balanced` or `deep`, default to **`light` mode** (minimal diff, preserving ~85%+ of the author's phrasing) and deliver in a single turn.

### Step 1: Run Diagnostic Analysis
Run the zero-dependency analyzer script on the target file:

```bash
node ./scripts/analyze_doc.mjs <target-file.md> [--profile auto|tech-spec|business-doc|tech-blog]
```

* If the script cannot run in the current environment, fall back to the manual checklist in [profiles-and-invariants.md](./references/profiles-and-invariants.md).
* Check `statsEnabled` in the JSON output: for short documents (`< 450` non-space prose chars or `< 10` prose sentences) or heavy outline docs, ignore density/rhythm heuristics and fix only clear translationese or register mixing.

### Step 2: Apply Structural Edits (Not Synonym Swaps)
Consult [rewrite-patterns.md](./references/rewrite-patterns.md) when rewriting flagged lines:

1. **Shell Intros/Outros, Closing Echo & Textbook Morals** (`오늘날 빠르게 변화하는...`, `CLOSING_ECHO`, `TEXTBOOK_MORAL` like `중요하다는 것을 배웠다`, `점을 체감했다`, `핵심임을 확인했다`): Delete boilerplate summary/moralizing fluff and keep concrete technical takeaways or next actions.
2. **Empty Filler Claims, Abstract Triads & Antithesis Clichés** (`성능, 확장성, 보안성`, `ANTITHESIS_CLICHE` like repeated `단순히 A가 아니라 B`, `TEXTBOOK_ENUMERATION` like `첫 번째로/두 번째로/마지막으로`): Replace rhetorical padding with direct statements; mark missing implementation details with `[확인 필요]` (max 5 total).
3. **Long Compound-Sentence Wall (`LONG_SENTENCE_WALL`)**: When prose averages `>= 55` non-space chars per sentence, split chained `~해 ~하고 ~할 수 있다` clauses into crisp two-sentence beats without losing conditions.
4. **Mechanical Symmetry** (4+ consecutive `- **키워드**: 설명` bullets in non-spec prose): Break monotony selectively by converting one group into compact prose or a table—do **not** alter API specs, checklists, or parameter lists.
5. **Register Mixing**: Align outlier sentences to the document's dominant register while leaving quoted dialogue untouched.

### Step 3: Verify Post-Edit Invariants
After producing the edited file, run the automated post-edit verifier:

```bash
node ./scripts/verify_edit.mjs <original-file.md> <edited-file.md> [--mode light|balanced|deep]
```

Fix any reported failure before presenting the result:
* `MISSING_FACT_OR_CODE`: Restore dropped numbers, versions, or code tokens.
* `MODALITY_DRIFT`: Restore dropped condition/hedging nuance.
* `TAG_SPAM`: Reduce `[확인 필요]` markers to `<= 5`.
* `REPLACEMENT_TIC_SPIKE`: Vary wording so a replacement word does not create a new AI tic.

### Step 4: Present Output Concisely
Provide:
1. **진단 요약** (3줄 이내: 문서 프로필, 감지된 주요 신호, 건드리지 않은 영역)
2. **수정 내용 (Diff 또는 수정본)**
3. **검증 결과** (`verify_edit.mjs` 통과 여부 + 남은 `[확인 필요]` 항목이 있다면 최대 3~5개 목록)
