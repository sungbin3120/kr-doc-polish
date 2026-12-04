#!/usr/bin/env node
/**
 * Zero-dependency post-edit invariant verifier for kr-doc-polish.
 * Enforces:
 * 1. Exact preservation of numbers, versions, units, and code tokens.
 * 2. Preservation of uncertainty/condition/scope modality markers.
 * 3. Cap on [확인 필요] tags (<= 5).
 * 4. Anti-2nd-order AI tic detection (catches over-repeated replacement words).
 * 5. No cliché regression and heading preservation in light mode.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeDocument, parseMarkdownLines } from './analyze_doc.mjs';

const MODALITY_PATTERNS = [
  /수\s*있(?!었)/g,
  /수\s*없(?!었)/g,
  /가능성/g,
  /예정/g,
  /검토/g,
  /추정/g,
  /미정/g,
  /경우/g,
  /조건/g,
  /단,/g,
  /제외/g,
  /목표/g,
  /잠정/g,
  /일시적/g,
  /확정\s*전/g,
];

const REPLACEMENT_WATCHLIST = [
  '핵심',
  '실제로',
  '명확히',
  '구체적으로',
  '직접적으로',
  '분명히',
  '결국',
  '본질적으로',
  '사실상',
  '단순히',
  '압도적',
  '탁월한',
];

function extractFencedCodeBlocks(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  return (normalized.match(/```[\s\S]*?```|~~~[\s\S]*?~~~/g) || []).map((b) => b.trim());
}

function extractInlineCodes(text) {
  const withoutFences = text.replace(/```[\s\S]*?```/g, '').replace(/~~~[\s\S]*?~~~/g, '');
  return [...new Set((withoutFences.match(/`[^`\n]+`/g) || []).map((s) => s.trim()))];
}

function extractNumericFactTokens(text) {
  const parsed = parseMarkdownLines(text);
  const tokens = new Set();

  for (const line of parsed) {
    if (line.kind === 'excluded') continue;
    // Remove leading ordered-list marker (e.g., "1. " or "2) ") and markdown URLs
    const body = line.raw
      .replace(/^\s*\d+[.)]\s+/, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`[^`]+`/g, ' ');

    const matches = body.match(
      /\bv?\d+(?:[.,-]\d+)*(?:%|ms|s|초|분|시간|일|주|개월|년|원|만원|억원|명|건|개|회|배|KB|MB|GB|TB|차|단계)?\b/g
    );
    if (!matches) continue;
    for (const m of matches) {
      // Keep meaningful fact numbers: multi-digit, version, date, decimal, or has unit
      if (m.length >= 2 || /[^\d]/.test(m)) {
        tokens.add(m);
      }
    }
  }
  return [...tokens];
}

function extractModalityCounts(text) {
  const parsed = parseMarkdownLines(text);
  const activeText = parsed
    .filter((l) => l.kind === 'prose' || l.kind === 'bullet')
    .map((l) => l.cleaned)
    .join('\n');

  let total = 0;
  const byPattern = {};
  for (const re of MODALITY_PATTERNS) {
    const count = (activeText.match(re) || []).length;
    if (count > 0) {
      byPattern[re.source] = count;
      total += count;
    }
  }
  return { total, byPattern };
}

function countWordOccurrences(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (text.match(new RegExp(escaped, 'g')) || []).length;
}

export function verifyEdit(originalText, editedText, options = {}) {
  const mode = options.mode || 'light';
  const profile = options.profile || 'auto';

  const origAnalysis = analyzeDocument(originalText, { profile });
  const editAnalysis = analyzeDocument(editedText, { profile });

  const errors = [];
  const notices = [];

  // 1. Inline code preservation
  const origCodes = extractInlineCodes(originalText);
  const missingCodes = origCodes.filter((code) => !editedText.includes(code));
  if (missingCodes.length > 0) {
    errors.push({
      code: 'MISSING_FACT_OR_CODE',
      message: `인라인 코드 토큰이 누락되었습니다: ${missingCodes.join(', ')}`,
      missing: missingCodes,
    });
  }

  // 1b. Fenced code block preservation in light mode
  const origFences = extractFencedCodeBlocks(originalText);
  const editFences = extractFencedCodeBlocks(editedText);
  if (origFences.length > 0 && editFences.length < origFences.length) {
    errors.push({
      code: 'MISSING_FACT_OR_CODE',
      message: `원문의 코드 블록이 누락되었습니다 (${origFences.length}개 → ${editFences.length}개).`,
    });
  }

  // 2. Numeric / version / unit fact preservation
  const origNums = extractNumericFactTokens(originalText);
  const missingNums = origNums.filter((num) => !editedText.includes(num));
  if (missingNums.length > 0) {
    errors.push({
      code: 'MISSING_FACT_OR_CODE',
      message: `원문의 숫자·버전·단위 팩트가 수정본에서 사라졌습니다: ${missingNums.join(', ')}`,
      missing: missingNums,
    });
  }

  // 3. Modality / uncertainty / condition preservation
  const origModality = extractModalityCounts(originalText);
  const editModality = extractModalityCounts(editedText);
  if (origModality.total >= 2) {
    const retention = editModality.total / origModality.total;
    if (retention < 0.75) {
      errors.push({
        code: 'MODALITY_DRIFT',
        message: `조건·불확실성·면책 표현이 과도하게 삭제되었습니다 (원문 ${origModality.total}회 → 수정본 ${editModality.total}회). 단정적 왜곡 여부를 확인하세요.`,
        originalCounts: origModality.byPattern,
        editedCounts: editModality.byPattern,
      });
    }
  }

  // 4. [확인 필요] / [근거 필요] tag cap (<= 5)
  const verifyTags = editedText.match(/\[(?:확인\s*필요|근거\s*필요)[^\]]*\]/g) || [];
  if (verifyTags.length > 5) {
    errors.push({
      code: 'TAG_SPAM',
      message: `[확인 필요] 태그가 ${verifyTags.length}개로 상한(5개)을 초과했습니다. 가장 중요한 3~5곳만 남기세요.`,
      count: verifyTags.length,
    });
  }

  // 5. Anti-2nd-Order AI Tic check (replacement word spike)
  const editActiveText = parseMarkdownLines(editedText)
    .filter((l) => l.kind === 'prose' || l.kind === 'bullet')
    .map((l) => l.cleaned)
    .join('\n');
  const origActiveText = parseMarkdownLines(originalText)
    .filter((l) => l.kind === 'prose' || l.kind === 'bullet')
    .map((l) => l.cleaned)
    .join('\n');
  const editChars = Math.max(1, editAnalysis.metrics.proseChars);

  const spikedWords = [];
  for (const word of REPLACEMENT_WATCHLIST) {
    const before = countWordOccurrences(origActiveText, word);
    const after = countWordOccurrences(editActiveText, word);
    const delta = after - before;
    const densityPer1k = (after / editChars) * 1000;
    if (delta >= 3 && densityPer1k >= 3.5) {
      spikedWords.push({ word, before, after, densityPer1k: Number(densityPer1k.toFixed(2)) });
    }
  }
  if (spikedWords.length > 0) {
    errors.push({
      code: 'REPLACEMENT_TIC_SPIKE',
      message: `특정 치환어가 과도하게 반복되어 2차 AI 어투가 발생했습니다: ${spikedWords.map((w) => `${w.word}(${w.before}→${w.after})`).join(', ')}`,
      spikedWords,
    });
  }

  // 6. Cliché / warning regression check
  if (editAnalysis.warnings.length > origAnalysis.warnings.length) {
    errors.push({
      code: 'CLICHE_REGRESSION',
      message: `수정 후 진단 경고가 오히려 증가했습니다 (${origAnalysis.warnings.length}개 → ${editAnalysis.warnings.length}개).`,
      newWarnings: editAnalysis.warnings.map((w) => w.code),
    });
  }

  // 7. Light-mode heading preservation
  if (mode === 'light') {
    const origHeadings = parseMarkdownLines(originalText)
      .filter((l) => l.kind === 'heading')
      .map((l) => l.text);
    const editHeadings = parseMarkdownLines(editedText)
      .filter((l) => l.kind === 'heading')
      .map((l) => l.text);

    if (origHeadings.length >= 2) {
      const preserved = origHeadings.filter((h) => editHeadings.includes(h)).length;
      if (preserved / origHeadings.length < 0.75) {
        notices.push({
          code: 'LIGHT_MODE_HEADING_CHANGE',
          message: `light 모드에서 헤딩 변경 폭이 큽니다 (${preserved}/${origHeadings.length} 보존). 의도된 변경인지 확인하세요.`,
        });
      }
    }
  }

  return {
    passed: errors.length === 0,
    mode,
    summary: {
      originalWarnings: origAnalysis.warnings.length,
      editedWarnings: editAnalysis.warnings.length,
      originalClicheHits: origAnalysis.metrics.clicheHits,
      editedClicheHits: editAnalysis.metrics.clicheHits,
      verifyTagCount: verifyTags.length,
      modalityRetention:
        origModality.total > 0 ? Number((editModality.total / origModality.total).toFixed(2)) : 1,
    },
    errors,
    notices,
  };
}

// CLI entrypoint
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const positional = args.filter((a, idx) => !a.startsWith('--') && args[idx - 1] !== '--mode' && args[idx - 1] !== '--profile');
  if (positional.length < 2) {
    console.error('Usage: node scripts/verify_edit.mjs <original.md> <edited.md> [--mode light|balanced|deep]');
    process.exit(1);
  }
  const modeIdx = args.indexOf('--mode');
  const mode = modeIdx !== -1 ? args[modeIdx + 1] : 'light';
  const profileIdx = args.indexOf('--profile');
  const profile = profileIdx !== -1 ? args[profileIdx + 1] : 'auto';

  const orig = fs.readFileSync(positional[0], 'utf8');
  const edit = fs.readFileSync(positional[1], 'utf8');
  const result = verifyEdit(orig, edit, { mode, profile });
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.passed ? 0 : 2);
}
