(() => {
  'use strict';

  const ACTIVE_SUBJECT = (typeof window.ACTIVE_SUBJECT === 'string' && window.ACTIVE_SUBJECT) || 'tienganh';
  const STORAGE_KEY = ACTIVE_SUBJECT === 'vatly'
    ? 'vatly12_hk1_quiz_state_v1'
    : `hcung_hk1_quiz_state_${ACTIVE_SUBJECT}`;
  const MODES = ['mc', 'tf', 'sa', 'exam', 'timed'];

  const UNICODE_SUB_MAP = {
    '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
    '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
    '₊': '+', '₋': '-'
  };

  const UNICODE_SUP_MAP = {
    '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
    '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
    '⁺': '+', '⁻': '-'
  };

  /**
   * Normalize Unicode subscripts/superscripts inside $...$ / $$...$$ math segments
   * so KaTeX renders them cleanly without altering Vietnamese prose.
   */
  function normalizeMathUnicode(text) {
    if (!text || typeof text !== 'string') return '';
    return text.replace(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g, (mathBlock) => {
      let out = mathBlock.replace(/[₀-₉₊₋]+/g, (seq) => {
        const mapped = Array.from(seq).map((ch) => UNICODE_SUB_MAP[ch] || ch).join('');
        return mapped.length > 1 ? `_{${mapped}}` : `_${mapped}`;
      });
      out = out.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (seq) => {
        const mapped = Array.from(seq).map((ch) => UNICODE_SUP_MAP[ch] || ch).join('');
        return mapped.length > 1 ? `^{${mapped}}` : `^${mapped}`;
      });
      return out;
    });
  }

  /**
   * Safely render KaTeX math inside a DOM element.
   */
  function renderMath(el) {
    if (!el) return;
    if (typeof window.renderMathInElement !== 'function') return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    } catch (_err) {
      // Keep raw text visible if KaTeX encounters malformed input
    }
  }

  const CHEM_UNIT_RE = '(?:[A-Z][a-z]?[₀-₉ₙₓ]*|\\((?:[^()\\s]|\\([^()\\s]*\\))+\\)[₀-₉ₙₓ]*|\\[(?:[^\\[\\]\\s]|\\[[^\\[\\]\\s]*\\])+\\][₀-₉ₙₓ]*)';
  const CHEM_FORMULA_RE = '(?:\\d+)?' + CHEM_UNIT_RE + '(?:[-=≡/]' + CHEM_UNIT_RE + '|' + CHEM_UNIT_RE + ')*(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]|[↑↓])?';
  const CHEM_MASS_RE = '\\b(?:M|C|H|O|N|S|P|Cl|Na|K|Ca|Fe|Cu|Ag|Al|Zn|Mg|Ba|Br)\\s*=\\s*\\d+(?:[.,]\\d+)?';
  const CHEM_TOKEN_RE = new RegExp(`(${CHEM_FORMULA_RE}|${CHEM_MASS_RE})`, 'g');

  /**
   * Append plain text while wrapping chemical formulas and atomic mass notes
   * in <span class="chem-formula"> so they never wrap mid-formula.
   */
  function appendChemWrappedText(frag, text) {
    CHEM_TOKEN_RE.lastIndex = 0;
    let lastIndex = 0;
    let match;
    while ((match = CHEM_TOKEN_RE.exec(text)) !== null) {
      const token = match[0];
      if (!/[₀-₉ₙₓ]/.test(token) && !token.includes('=')) {
        continue;
      }
      if (match.index > lastIndex) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const span = document.createElement('span');
      span.className = 'chem-formula';
      span.textContent = token;
      frag.appendChild(span);
      lastIndex = match.index + token.length;
    }
    if (lastIndex < text.length) {
      frag.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  /**
   * Set element HTML/text safely from question content with math normalization.
   */
  function setRichText(el, rawText) {
    if (!el) return;
    const normalized = normalizeMathUnicode(rawText || '');
    el.textContent = '';

    const parts = normalized.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);
    const frag = document.createDocumentFragment();

    for (const part of parts) {
      if (!part) continue;
      if (
        (part.startsWith('$$') && part.endsWith('$$')) ||
        (part.startsWith('$') && part.endsWith('$'))
      ) {
        frag.appendChild(document.createTextNode(part));
      } else {
        const lines = part.split(/\r?\n/);
        lines.forEach((line, idx) => {
          if (idx > 0) frag.appendChild(document.createElement('br'));
          if (line) appendChemWrappedText(frag, line);
        });
      }
    }

    el.appendChild(frag);
    renderMath(el);
  }

  function createDefaultModeState() {
    return {
      currentIndex: 0,
      partFilter: 'all',
      calcOnly: false,
      shuffleOptions: false,
      optionOrders: {}, // { [q.id]: { displaySlot: origKey } }
      order: null, // array of question IDs when shuffled, or null for default order
      answers: {}  // keyed by question.id
    };
  }

  function createDefaultExamState() {
    return {
      currentIndex: 0,
      partFilter: 'all',
      calcOnly: false,
      shuffleOptions: true,
      instantReveal: false,
      optionOrders: {},
      order: null,
      items: [], // 18 mc + 4 tf + 6 sa
      answers: {},
      submitted: false,
      exhausted: false
    };
  }

  function createDefaultTimedExamState() {
    return {
      ...createDefaultExamState(),
      durationSec: 20 * 60,
      remainingSec: 20 * 60,
      endTimestamp: null
    };
  }

  function isExamLikeMode(mode) {
    return mode === 'exam' || mode === 'timed';
  }

  function formatCountdown(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function createDefaultState() {
    return {
      activeMode: 'mc',
      mc: createDefaultModeState(),
      tf: createDefaultModeState(),
      sa: createDefaultModeState(),
      exam: createDefaultExamState(),
      timed: createDefaultTimedExamState(),
      examCache: { usedMc: [], usedTf: [], usedSa: [] }
    };
  }

  function loadState() {
    const fallback = createDefaultState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;

      const state = createDefaultState();
      if (MODES.includes(parsed.activeMode)) {
        state.activeMode = parsed.activeMode;
      }
      for (const mode of ['mc', 'tf', 'sa']) {
        if (parsed[mode] && typeof parsed[mode] === 'object') {
          state[mode] = {
            currentIndex: Number.isInteger(parsed[mode].currentIndex) && parsed[mode].currentIndex >= 0
              ? parsed[mode].currentIndex
              : 0,
            partFilter: typeof parsed[mode].partFilter === 'string' ? parsed[mode].partFilter : 'all',
            calcOnly: Boolean(parsed[mode].calcOnly),
            shuffleOptions: Boolean(parsed[mode].shuffleOptions),
            optionOrders: parsed[mode].optionOrders && typeof parsed[mode].optionOrders === 'object'
              ? parsed[mode].optionOrders
              : {},
            order: Array.isArray(parsed[mode].order) ? parsed[mode].order : null,
            answers: parsed[mode].answers && typeof parsed[mode].answers === 'object'
              ? parsed[mode].answers
              : {}
          };
        }
      }
      if (parsed.exam && typeof parsed.exam === 'object') {
        state.exam = {
          ...createDefaultExamState(),
          currentIndex: Number.isInteger(parsed.exam.currentIndex) && parsed.exam.currentIndex >= 0 ? parsed.exam.currentIndex : 0,
          instantReveal: Boolean(parsed.exam.instantReveal),
          items: Array.isArray(parsed.exam.items) ? parsed.exam.items : [],
          optionOrders: parsed.exam.optionOrders && typeof parsed.exam.optionOrders === 'object' ? parsed.exam.optionOrders : {},
          answers: parsed.exam.answers && typeof parsed.exam.answers === 'object' ? parsed.exam.answers : {},
          submitted: Boolean(parsed.exam.submitted),
          exhausted: Boolean(parsed.exam.exhausted)
        };
      }
      if (parsed.timed && typeof parsed.timed === 'object') {
        const defaultTimed = createDefaultTimedExamState();
        const durationSec = Number.isFinite(parsed.timed.durationSec) && parsed.timed.durationSec > 0
          ? Math.floor(parsed.timed.durationSec)
          : defaultTimed.durationSec;
        const remainingSec = Number.isFinite(parsed.timed.remainingSec) && parsed.timed.remainingSec >= 0
          ? Math.min(durationSec, Math.floor(parsed.timed.remainingSec))
          : durationSec;
        state.timed = {
          ...defaultTimed,
          currentIndex: Number.isInteger(parsed.timed.currentIndex) && parsed.timed.currentIndex >= 0 ? parsed.timed.currentIndex : 0,
          instantReveal: Boolean(parsed.timed.instantReveal),
          items: Array.isArray(parsed.timed.items) ? parsed.timed.items : [],
          answers: parsed.timed.answers && typeof parsed.timed.answers === 'object' ? parsed.timed.answers : {},
          submitted: Boolean(parsed.timed.submitted),
          exhausted: Boolean(parsed.timed.exhausted),
          durationSec,
          remainingSec,
          endTimestamp: Number.isFinite(parsed.timed.endTimestamp) ? parsed.timed.endTimestamp : null
        };
      }
      if (parsed.examCache && typeof parsed.examCache === 'object') {
        state.examCache = {
          usedMc: Array.isArray(parsed.examCache.usedMc) ? parsed.examCache.usedMc : [],
          usedTf: Array.isArray(parsed.examCache.usedTf) ? parsed.examCache.usedTf : [],
          usedSa: Array.isArray(parsed.examCache.usedSa) ? parsed.examCache.usedSa : []
        };
      }
      return state;
    } catch (_err) {
      return fallback;
    }
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Ignore storage quota / private mode errors
    }
  }

  function fisherYatesShuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const data = window.QUIZ_DATA;
    const dom = {
      modeTabs: Array.from(document.querySelectorAll('.mode-tab[data-mode]')),
      badgeMc: document.getElementById('badge-mc'),
      badgeTf: document.getElementById('badge-tf'),
      badgeSa: document.getElementById('badge-sa'),
      badgeExam: document.getElementById('badge-exam'),
      badgeTimed: document.getElementById('badge-timed'),
      examControls: document.getElementById('exam-controls'),
      examPoolInfo: document.getElementById('exam-pool-info'),
      timedTimerPill: document.getElementById('timed-timer-pill'),
      qTimedPill: document.getElementById('q-timed-pill'),
      examSummaryPanel: document.getElementById('exam-summary-panel'),
      examInstantToggle: document.getElementById('exam-instant-toggle'),
      quickExamBtn: document.getElementById('quick-exam-btn'),
      newExamBtn: document.getElementById('new-exam-btn'),
      submitExamBtn: document.getElementById('submit-exam-btn'),
      clearExamCacheBtn: document.getElementById('clear-exam-cache-btn'),
      timedBackPracticeBtn: document.getElementById('timed-back-practice-btn'),
      partFilter: document.getElementById('part-filter'),
      calcOnlyToggle: document.getElementById('calc-only-toggle'),
      shuffleOptsWrap: document.getElementById('shuffle-opts-wrap'),
      shuffleOptionsToggle: document.getElementById('shuffle-options-toggle'),
      scorePill: document.getElementById('score-pill'),
      progressBarFill: document.getElementById('progress-bar-fill'),
      shuffleBtn: document.getElementById('shuffle-btn'),
      retryWrongBtn: document.getElementById('retry-wrong-btn'),
      resetBtn: document.getElementById('reset-btn'),
      clearCacheBtn: document.getElementById('clear-cache-btn'),
      themeToggleBtn: document.getElementById('theme-toggle-btn'),
      themeIcon: document.getElementById('theme-icon'),
      themeLabel: document.getElementById('theme-label'),
      completionBanner: document.getElementById('completion-banner'),
      retryOneBtn: document.getElementById('retry-one-btn'),
      navToggleBtn: document.getElementById('nav-toggle-btn'),
      navCloseBtn: document.getElementById('nav-close-btn'),
      navPanel: document.getElementById('nav-panel'),
      navBackdrop: document.getElementById('nav-backdrop'),
      qBadge: document.getElementById('q-badge'),
      qPart: document.getElementById('q-part'),
      qCalcTag: document.getElementById('q-calc-tag'),
      qStem: document.getElementById('q-stem'),
      qDiagram: document.getElementById('q-diagram'),
      qBody: document.getElementById('q-body'),
      formulaStepsBox: document.getElementById('formula-steps-box'),
      toggleStepsBtn: document.getElementById('toggle-steps-btn'),
      formulaStepsContent: document.getElementById('formula-steps-content'),
      feedbackBox: document.getElementById('feedback-box'),
      prevBtn: document.getElementById('prev-btn'),
      nextBtn: document.getElementById('next-btn'),
      checkBtn: document.getElementById('check-btn'),
      qGrid: document.getElementById('q-grid')
    };

    if (!data || typeof data !== 'object') {
      if (dom.qStem) {
        dom.qStem.textContent = 'Không tìm thấy dữ liệu câu hỏi (window.QUIZ_DATA).';
      }
      return;
    }

    const state = loadState();
    const urlMode = (() => {
      try {
        return new URLSearchParams(window.location.search).get('mode') || '';
      } catch (_err) {
        return '';
      }
    })();
    if (MODES.includes(urlMode)) {
      state.activeMode = urlMode;
    } else if (isExamLikeMode(state.activeMode)) {
      state.activeMode = 'mc';
    }
    if (state.activeMode === 'sa' && (!Array.isArray(data.sa) || data.sa.length === 0)) {
      state.activeMode = 'mc';
    }
    if (state.activeMode === 'tf' && (!Array.isArray(data.tf) || data.tf.length === 0)) {
      state.activeMode = 'mc';
    }

    if (dom.examControls && !dom.timedBackPracticeBtn) {
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.id = 'timed-back-practice-btn';
      backBtn.className = 'btn btn-secondary btn-sm hidden';
      backBtn.textContent = '← Ôn tập';
      backBtn.title = 'Quay lại chế độ Trắc nghiệm (Ôn tập)';
      if (dom.newExamBtn && dom.newExamBtn.parentElement === dom.examControls) {
        dom.examControls.insertBefore(backBtn, dom.newExamBtn);
      } else {
        dom.examControls.appendChild(backBtn);
      }
      dom.timedBackPracticeBtn = backBtn;
    }

    function getRawList(mode) {
      if (isExamLikeMode(mode)) {
        return Array.isArray(state[mode]?.items) ? state[mode].items : [];
      }
      return Array.isArray(data[mode]) ? data[mode] : [];
    }

    function getExamPoolCounts() {
      const usedMc = new Set(state.examCache?.usedMc || []);
      const usedTf = new Set(state.examCache?.usedTf || []);
      const usedSa = new Set(state.examCache?.usedSa || []);
      const availMc = getRawList('mc').filter((q) => !usedMc.has(q.id));
      const availTf = getRawList('tf').filter((q) => !usedTf.has(q.id));
      const availSa = getRawList('sa').filter((q) => !usedSa.has(q.id));
      return { availMc, availTf, availSa };
    }

    function getExamTargetCounts() {
      const totalMc = getRawList('mc').length;
      const totalTf = getRawList('tf').length;
      const totalSa = getRawList('sa').length;
      const mcTarget = ACTIVE_SUBJECT === 'tienganh' ? 40 : 18;
      const tfTarget = ACTIVE_SUBJECT === 'lichsu' ? 6 : 4;
      return {
        targetMc: Math.min(mcTarget, totalMc),
        targetTf: Math.min(tfTarget, totalTf),
        targetSa: Math.min(6, totalSa)
      };
    }

    function shuffleDifferentFromPractice(picked, practiceMode) {
      if (!Array.isArray(picked) || picked.length <= 1) return picked;
      const rawList = getRawList(practiceMode);
      const practiceOrder = Array.isArray(state[practiceMode]?.order) && state[practiceMode].order.length
        ? state[practiceMode].order
        : rawList.map((q) => q.id);
      const origPos = new Map();
      rawList.forEach((q, i) => origPos.set(q.id, i));
      const curPos = new Map();
      practiceOrder.forEach((id, i) => curPos.set(id, i));

      let best = fisherYatesShuffle(picked);
      let bestScore = Infinity;

      for (let attempt = 0; attempt < 24; attempt++) {
        const cand = fisherYatesShuffle(picked);
        let penalty = 0;
        for (let i = 0; i < cand.length; i++) {
          const id = cand[i].id;
          if (origPos.get(id) === i || curPos.get(id) === i) penalty += 10;
          if (i > 0) {
            const prevOrig = origPos.get(cand[i - 1].id);
            const currOrig = origPos.get(id);
            if (prevOrig !== undefined && currOrig === prevOrig + 1) penalty += 3;
          }
        }
        if (penalty === 0) return cand;
        if (penalty < bestScore) {
          bestScore = penalty;
          best = cand;
        }
      }
      return best;
    }

    function generateRandomExam(targetMode = 'exam') {
      const mode = targetMode === 'timed' ? 'timed' : 'exam';
      const { availMc, availTf, availSa } = getExamPoolCounts();
      const { targetMc, targetTf, targetSa } = getExamTargetCounts();
      const minTf = ACTIVE_SUBJECT === 'lichsu' ? Math.min(4, targetTf) : targetTf;
      const baseDefault = mode === 'timed' ? createDefaultTimedExamState() : createDefaultExamState();

      if (availMc.length < targetMc || availTf.length < minTf || availSa.length < targetSa || (targetMc + targetTf + targetSa) === 0) {
        state[mode] = {
          ...baseDefault,
          exhausted: true
        };
        if (mode === 'timed') {
          stopTimedCountdown();
        }
        saveState(state);
        return false;
      }
      const pickedMc = shuffleDifferentFromPractice(
        fisherYatesShuffle(availMc).slice(0, targetMc),
        'mc'
      ).map((q) => ({
        ...q,
        _examType: 'mc',
        _examSection: 'Phần I: Trắc nghiệm (0.25đ/câu)'
      }));
      const pickDiverse = (list, count) => {
        if (count <= 0 || !list.length) return [];
        const groups = new Map();
        for (const q of fisherYatesShuffle(list)) {
          const k = String(q.part || '__default__');
          if (!groups.has(k)) groups.set(k, []);
          groups.get(k).push(q);
        }
        const keys = fisherYatesShuffle([...groups.keys()]);
        const out = [];
        while (out.length < count) {
          let progressed = false;
          for (const k of keys) {
            const arr = groups.get(k);
            if (arr && arr.length > 0) {
              out.push(arr.shift());
              progressed = true;
              if (out.length >= count) break;
            }
          }
          if (!progressed) break;
        }
        return out;
      };
      const pickedTfCount = Math.min(targetTf, availTf.length);
      const pickedTf = shuffleDifferentFromPractice(
        pickDiverse(availTf, pickedTfCount),
        'tf'
      ).map((q) => ({
        ...q,
        _examType: 'tf',
        _examSection: 'Phần II: Đúng / Sai (1.0đ/câu)'
      }));
      const pickedSa = shuffleDifferentFromPractice(
        pickDiverse(availSa, targetSa),
        'sa'
      ).map((q) => ({
        ...q,
        _examType: 'sa',
        _examSection: 'Phần III: Trả lời ngắn (0.25đ/câu)'
      }));

      state.examCache.usedMc.push(...pickedMc.map((q) => q.id));
      state.examCache.usedTf.push(...pickedTf.map((q) => q.id));
      state.examCache.usedSa.push(...pickedSa.map((q) => q.id));

      state[mode] = {
        ...baseDefault,
        items: [...pickedMc, ...pickedTf, ...pickedSa],
        exhausted: false
      };
      saveState(state);
      return true;
    }

    function ensureExamInitialized(targetMode = 'exam') {
      if (!isExamLikeMode(targetMode)) return false;
      const modeState = state[targetMode];
      const { targetMc, targetTf, targetSa } = getExamTargetCounts();
      const expectedTotal = targetMc + targetTf + targetSa;
      const hasNoAnswers = !modeState.answers || Object.keys(modeState.answers).length === 0;
      if (ACTIVE_SUBJECT === 'tienganh' && modeState.items.length > 0 && modeState.items.length < expectedTotal && hasNoAnswers && !modeState.submitted) {
        const { availMc } = getExamPoolCounts();
        if (availMc.length < targetMc) {
          state.examCache.usedMc = [];
        }
        return generateRandomExam(targetMode);
      }
      if (modeState.items.length === 0 && !modeState.exhausted) {
        return generateRandomExam(targetMode);
      }
      return modeState.items.length > 0;
    }

    function clearExamCacheAndRegenerate(targetMode) {
      const mode = isExamLikeMode(targetMode)
        ? targetMode
        : (isExamLikeMode(state.activeMode) ? state.activeMode : 'exam');
      state.examCache = { usedMc: [], usedTf: [], usedSa: [] };
      generateRandomExam(mode);
      renderCurrentView();
    }

    function gradeSaValue(q, rawInput) {
      const targetRaw = String(q.answer || '').trim();
      const userRaw = String(rawInput || '').trim();
      if (!userRaw || !targetRaw) return false;
      const norm = (s) => s.toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');
      if (norm(userRaw) === norm(targetRaw)) return true;
      const numMatch = (s) => {
        const m = s.replace(/,/g, '.').match(/[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/);
        return m ? Number(m[0]) : NaN;
      };
      const uNum = numMatch(userRaw);
      const tNum = numMatch(targetRaw);
      if (Number.isFinite(uNum) && Number.isFinite(tNum)) {
        return Math.abs(uNum - tNum) <= Math.max(0.01, Math.abs(tNum) * 0.005);
      }
      return false;
    }

    function tfPointsForCount(c) {
      if (c === 4) return 1.0;
      if (c === 3) return 0.5;
      if (c === 2) return 0.25;
      if (c === 1) return 0.1;
      return 0;
    }

    function computeExamScore(targetMode = 'exam') {
      const mode = targetMode === 'timed' ? 'timed' : 'exam';
      const items = getRawList(mode);
      const answers = state[mode].answers || {};
      let mcTotal = 0;
      let tfTotal = 0;
      let saTotal = 0;
      let mcCorrect = 0;
      let tfScore = 0;
      let tfFull = 0;
      let saCorrect = 0;
      let answeredCount = 0;

      for (const q of items) {
        const ans = answers[q.id];
        if (q._examType === 'mc') {
          mcTotal++;
          if (ans && ans.selected) answeredCount++;
          if (ans && ans.checked && ans.isCorrect) mcCorrect++;
        } else if (q._examType === 'tf') {
          tfTotal++;
          const sels = ans && ans.selections ? Object.keys(ans.selections).length : 0;
          if (sels > 0) answeredCount++;
          if (ans && ans.checked) {
            tfScore += tfPointsForCount(ans.correctCount || 0);
            if (ans.correctCount === 4) tfFull++;
          }
        } else if (q._examType === 'sa') {
          saTotal++;
          if (ans && ((ans.note && ans.note.trim()) || ans.done)) answeredCount++;
          if (ans && (ans.checked ? ans.isCorrect : (ans.done && gradeSaValue(q, ans.note)))) saCorrect++;
        }
      }

      const mcScore = mcCorrect * 0.25;
      const saScore = saCorrect * 0.25;
      const mcMax = Math.round(mcTotal * 0.25 * 100) / 100;
      const tfMax = Math.round(tfTotal * 1.0 * 100) / 100;
      const saMax = Math.round(saTotal * 0.25 * 100) / 100;
      const maxTotal = Math.round((mcMax + tfMax + saMax) * 100) / 100 || 10;
      const total = Math.round((mcScore + tfScore + saScore) * 100) / 100;
      return {
        total,
        maxTotal,
        mcTotal,
        tfTotal,
        saTotal,
        mcCorrect,
        mcScore: Math.round(mcScore * 100) / 100,
        mcMax,
        tfScore: Math.round(tfScore * 100) / 100,
        tfMax,
        tfFull,
        saCorrect,
        saScore: Math.round(saScore * 100) / 100,
        saMax,
        answeredCount,
        totalQuestions: items.length
      };
    }

    let timedIntervalId = null;

    function updateTimerPills() {
      const isTimed = state.activeMode === 'timed';
      const rem = Number.isFinite(state.timed?.remainingSec) ? state.timed.remainingSec : 1200;
      const label = `⏱ ${formatCountdown(rem)}`;
      const isWarning = rem <= 180 && rem > 60;
      const isDanger = rem <= 60;
      for (const pill of [dom.timedTimerPill, dom.qTimedPill]) {
        if (!pill) continue;
        pill.classList.toggle('hidden', !isTimed);
        if (isTimed) {
          pill.textContent = label;
          pill.classList.toggle('is-warning', isWarning);
          pill.classList.toggle('is-danger', isDanger);
        } else {
          pill.classList.remove('is-warning', 'is-danger');
        }
      }
    }

    function stopTimedCountdown() {
      if (timedIntervalId !== null) {
        window.clearInterval(timedIntervalId);
        timedIntervalId = null;
      }
    }

    function syncTimedCountdown() {
      const shouldRun =
        state.activeMode === 'timed' &&
        !state.timed.submitted &&
        state.timed.items.length > 0 &&
        state.timed.remainingSec > 0;

      updateTimerPills();

      if (!shouldRun) {
        stopTimedCountdown();
        return;
      }

      if (timedIntervalId === null) {
        timedIntervalId = window.setInterval(() => {
          if (state.activeMode !== 'timed' || state.timed.submitted || state.timed.items.length === 0) {
            stopTimedCountdown();
            return;
          }
          state.timed.remainingSec = Math.max(0, (state.timed.remainingSec || 0) - 1);
          saveState(state);
          updateTimerPills();
          if (state.timed.remainingSec <= 0) {
            stopTimedCountdown();
            submitFullExam('timed');
          }
        }, 1000);
      }
    }

    function isExamQuestionAnswered(q, ans) {
      if (!q || !ans) return false;
      if (q._examType === 'mc') {
        return Boolean(ans.selected);
      }
      if (q._examType === 'tf') {
        if (ans.checked) return true;
        const statements = Array.isArray(q.statements) ? q.statements : [];
        if (statements.length === 0) return false;
        const sels = ans.selections || {};
        return statements.every((st) => typeof sels[st.key] === 'boolean');
      }
      if (q._examType === 'sa') {
        return Boolean(ans.checked || ans.done || (ans.note && ans.note.trim().length > 0));
      }
      return false;
    }

    function areAllExamQuestionsAnswered(targetMode = 'timed') {
      const items = getRawList(targetMode);
      if (!items.length) return false;
      const answers = state[targetMode].answers || {};
      return items.every((q) => isExamQuestionAnswered(q, answers[q.id]));
    }

    function maybeAutoSubmitTimed() {
      if (state.activeMode !== 'timed' || state.timed.submitted) return false;
      if (areAllExamQuestionsAnswered('timed')) {
        submitFullExam('timed');
        return true;
      }
      return false;
    }

    function gradePendingTimedAnswers() {
      const items = getRawList('timed');
      const answers = state.timed.answers || {};
      let changed = false;
      for (const q of items) {
        const saved = answers[q.id];
        if (!saved || saved.checked) continue;
        if (q._examType === 'mc' && saved.selected) {
          answers[q.id] = {
            selected: saved.selected,
            checked: true,
            isCorrect: saved.selected === q.answer
          };
          changed = true;
        } else if (q._examType === 'tf') {
          const statements = Array.isArray(q.statements) ? q.statements : [];
          const sels = saved.selections || {};
          if (statements.length > 0 && statements.every((st) => typeof sels[st.key] === 'boolean')) {
            let correctCount = 0;
            for (const st of statements) {
              if (sels[st.key] === st.isTrue) correctCount++;
            }
            answers[q.id] = {
              selections: { ...sels },
              checked: true,
              correctCount,
              isCorrect: correctCount === statements.length
            };
            changed = true;
          }
        } else if (q._examType === 'sa' && (saved.done || (saved.note && saved.note.trim()))) {
          const note = saved.note || '';
          answers[q.id] = {
            note,
            done: true,
            checked: true,
            isCorrect: gradeSaValue(q, note)
          };
          changed = true;
        }
      }
      if (changed) saveState(state);
    }

    function submitFullExam(targetMode = 'exam') {
      const mode = targetMode === 'timed' ? 'timed' : 'exam';
      const modeState = state[mode];
      if (!modeState || modeState.submitted) return;
      const items = getRawList(mode);
      if (!items.length) return;
      const answers = modeState.answers;
      for (const q of items) {
        const saved = answers[q.id] || {};
        if (q._examType === 'mc') {
          const sel = saved.selected || null;
          answers[q.id] = {
            selected: sel,
            checked: true,
            isCorrect: sel === q.answer
          };
        } else if (q._examType === 'tf') {
          const sels = saved.selections || {};
          const statements = Array.isArray(q.statements) ? q.statements : [];
          let correctCount = 0;
          for (const st of statements) {
            if (sels[st.key] === st.isTrue) correctCount++;
          }
          answers[q.id] = {
            selections: { ...sels },
            checked: true,
            correctCount,
            isCorrect: correctCount === statements.length
          };
        } else if (q._examType === 'sa') {
          const note = saved.note || '';
          answers[q.id] = {
            note,
            done: true,
            checked: true,
            isCorrect: gradeSaValue(q, note)
          };
        }
      }
      modeState.submitted = true;
      modeState.lastScore = Number(computeExamScore(mode).total.toFixed(2));
      if (mode === 'timed') {
        stopTimedCountdown();
      }
      saveState(state);
      renderCurrentView();
    }

    function isCalcQuestion(mode, q) {
      if (!q) return false;
      if (mode === 'sa') {
        return q.isCalc !== false && (q.isCalc === true || (Array.isArray(q.steps) && q.steps.length > 0));
      }
      return q.isCalc === true;
    }

    function hasFormulaSteps(q) {
      return Boolean(q && Array.isArray(q.steps) && q.steps.length > 0);
    }

    function getOrderedList(mode) {
      const raw = getRawList(mode);
      const modeState = state[mode];
      if (!Array.isArray(modeState.order) || modeState.order.length === 0) {
        return raw;
      }
      const byId = new Map(raw.map((q) => [q.id, q]));
      const ordered = [];
      const seen = new Set();
      for (const id of modeState.order) {
        if (byId.has(id) && !seen.has(id)) {
          ordered.push(byId.get(id));
          seen.add(id);
        }
      }
      for (const q of raw) {
        if (!seen.has(q.id)) {
          ordered.push(q);
        }
      }
      return ordered;
    }

    function getFilteredList(mode) {
      if (isExamLikeMode(mode)) {
        return getRawList(mode);
      }
      const modeState = state[mode];
      return getOrderedList(mode).filter((q) => {
        if (modeState.partFilter !== 'all' && q.part !== modeState.partFilter) {
          return false;
        }
        if (modeState.calcOnly && !isCalcQuestion(mode, q)) {
          return false;
        }
        return true;
      });
    }

    function updateTabBadges() {
      const mcLen = getRawList('mc').length;
      const tfLen = getRawList('tf').length;
      const saLen = getRawList('sa').length;
      const { targetMc, targetTf, targetSa } = getExamTargetCounts();
      const examLen = targetMc + targetTf + targetSa;
      if (dom.badgeMc) dom.badgeMc.textContent = String(mcLen);
      if (dom.badgeTf) dom.badgeTf.textContent = String(tfLen);
      const tabTf = document.getElementById('tab-tf');
      if (tabTf) {
        tabTf.classList.toggle('hidden', tfLen === 0);
      }
      if (dom.badgeSa) dom.badgeSa.textContent = String(saLen);
      const tabSa = document.getElementById('tab-sa');
      if (tabSa) {
        tabSa.classList.toggle('hidden', saLen === 0);
      }
      if (dom.badgeExam) dom.badgeExam.textContent = String(examLen);
      if (dom.badgeTimed) dom.badgeTimed.textContent = String(examLen);
      const subEl = document.querySelector('.app-subtitle');
      const meta = window.SUBJECT_META && window.SUBJECT_META[ACTIVE_SUBJECT];
      if (subEl && meta) {
        subEl.textContent = `${meta.name} · ${mcLen + tfLen + saLen} câu chuẩn công thức`;
      }
      const iconEl = document.querySelector('.brand-icon');
      if (iconEl && meta) {
        iconEl.textContent = meta.icon;
      }
    }

    function syncModeTabs() {
      for (const tab of dom.modeTabs) {
        const isActive = tab.dataset.mode === state.activeMode;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
      }
    }

    function populatePartFilter(mode) {
      if (!dom.partFilter) return;
      const raw = getRawList(mode);
      const parts = [];
      const seen = new Set();
      for (const q of raw) {
        if (q.part && !seen.has(q.part)) {
          seen.add(q.part);
          parts.push(q.part);
        }
      }

      dom.partFilter.innerHTML = '';
      const allOpt = document.createElement('option');
      allOpt.value = 'all';
      allOpt.textContent = 'Tất cả các phần';
      dom.partFilter.appendChild(allOpt);

      for (const part of parts) {
        const opt = document.createElement('option');
        opt.value = part;
        opt.textContent = part;
        dom.partFilter.appendChild(opt);
      }

      const savedPart = state[mode].partFilter;
      if (savedPart !== 'all' && seen.has(savedPart)) {
        dom.partFilter.value = savedPart;
      } else {
        state[mode].partFilter = 'all';
        dom.partFilter.value = 'all';
      }
    }

    function syncToolbarControls() {
      const mode = state.activeMode;
      const modeState = state[mode];
      const isExam = isExamLikeMode(mode);
      if (dom.partFilter && dom.partFilter.parentElement) {
        dom.partFilter.parentElement.classList.toggle('hidden', isExam);
      }
      if (dom.calcOnlyToggle && dom.calcOnlyToggle.parentElement) {
        dom.calcOnlyToggle.parentElement.classList.toggle('hidden', isExam);
        dom.calcOnlyToggle.checked = Boolean(modeState.calcOnly);
      }
      if (dom.shuffleOptsWrap) {
        dom.shuffleOptsWrap.classList.toggle('hidden', mode === 'sa' || isExam);
      }
      if (dom.shuffleOptionsToggle) {
        dom.shuffleOptionsToggle.checked = Boolean(modeState.shuffleOptions);
      }
      if (dom.quickExamBtn) dom.quickExamBtn.classList.toggle('hidden', isExam);
      if (dom.shuffleBtn) dom.shuffleBtn.classList.toggle('hidden', isExam);
      if (dom.retryWrongBtn) dom.retryWrongBtn.classList.toggle('hidden', isExam);
      if (dom.resetBtn) dom.resetBtn.classList.toggle('hidden', isExam);
      if (dom.clearCacheBtn) dom.clearCacheBtn.classList.toggle('hidden', isExam);
      if (dom.examControls) dom.examControls.classList.toggle('hidden', !isExam);
      if (dom.timedBackPracticeBtn) dom.timedBackPracticeBtn.classList.toggle('hidden', mode !== 'timed');
      if (dom.examInstantToggle) {
        dom.examInstantToggle.checked = isExam ? Boolean(modeState.instantReveal) : false;
        dom.examInstantToggle.disabled = isExam ? Boolean(modeState.submitted) : false;
      }
      if (dom.submitExamBtn) dom.submitExamBtn.disabled = isExam ? Boolean(modeState.submitted) : false;
      if (isExam && dom.examPoolInfo) {
        const { availMc, availTf, availSa } = getExamPoolCounts();
        dom.examPoolInfo.textContent = `Kho chưa dùng: ${availMc.length} TN · ${availTf.length} Đ/S · ${availSa.length} TLN`;
      }
      updateTimerPills();
    }

    function ensureOptionOrder(mode, q, items) {
      const origKeys = items.map((it) => it.key);
      const modeState = state[mode];
      if (!modeState.optionOrders || typeof modeState.optionOrders !== 'object') {
        modeState.optionOrders = {};
      }
      const existing = modeState.optionOrders[q.id];
      const alreadyAnswered = Boolean(modeState.answers?.[q.id]?.selected || modeState.answers?.[q.id]?.checked || (modeState.answers?.[q.id]?.selections && Object.keys(modeState.answers[q.id].selections).length > 0));
      const answerSameSlot =
        isExamLikeMode(mode) &&
        !alreadyAnswered &&
        q.answer &&
        origKeys.length > 1 &&
        existing &&
        existing[q.answer] === q.answer;
      const isValid =
        !answerSameSlot &&
        existing &&
        typeof existing === 'object' &&
        origKeys.every((slot) => typeof existing[slot] === 'string' && origKeys.includes(existing[slot])) &&
        new Set(origKeys.map((slot) => existing[slot])).size === origKeys.length;
      if (isValid) return existing;

      let map = {};
      for (let attempt = 0; attempt < 16; attempt++) {
        const shuffled = fisherYatesShuffle(origKeys);
        const cand = {};
        origKeys.forEach((slot, idx) => {
          cand[slot] = shuffled[idx];
        });
        const ansMoved = !q.answer || origKeys.length <= 1 || cand[q.answer] !== q.answer;
        const anyMoved = origKeys.length <= 1 || origKeys.some((slot) => cand[slot] !== slot);
        map = cand;
        if (ansMoved && anyMoved) break;
      }
      if (q.answer && origKeys.length > 1 && map[q.answer] === q.answer) {
        const other = origKeys.find((k) => k !== q.answer);
        if (other) {
          const tmp = map[other];
          map[other] = map[q.answer];
          map[q.answer] = tmp;
        }
      }
      modeState.optionOrders[q.id] = map;
      saveState(state);
      return map;
    }

    function setStepsExpanded(expanded) {
      if (!dom.toggleStepsBtn || !dom.formulaStepsContent) return;
      dom.toggleStepsBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      dom.formulaStepsContent.classList.toggle('hidden', !expanded);
    }

    function renderFormulaSteps(mode, q) {
      if (!dom.formulaStepsBox || !dom.formulaStepsContent) return;

      const showSteps =
        mode === 'sa'
          ? hasFormulaSteps(q)
          : Boolean(q && q.isCalc === true && hasFormulaSteps(q));

      if (!showSteps) {
        dom.formulaStepsBox.classList.add('hidden');
        dom.formulaStepsContent.innerHTML = '';
        setStepsExpanded(false);
        return;
      }

      dom.formulaStepsBox.classList.remove('hidden');
      dom.formulaStepsContent.innerHTML = '';

      q.steps.forEach((step, idx) => {
        const card = document.createElement('div');
        card.className = 'step-card';

        const labelEl = document.createElement('div');
        labelEl.className = 'step-num';
        labelEl.textContent = step.label || `Bước ${idx + 1}`;
        card.appendChild(labelEl);

        const textEl = document.createElement('div');
        textEl.className = 'step-math';
        setRichText(textEl, step.text || '');
        card.appendChild(textEl);

        dom.formulaStepsContent.appendChild(card);
      });

      // SA mode expands formula steps by default; MC/TF start collapsed
      setStepsExpanded(mode === 'sa');
    }

    function hideFeedback() {
      if (!dom.feedbackBox) return;
      dom.feedbackBox.className = 'feedback-box hidden';
      dom.feedbackBox.innerHTML = '';
    }

    function showFeedback(variant, titleText, detailText) {
      if (!dom.feedbackBox) return;
      dom.feedbackBox.className = `feedback-box ${variant}`;
      dom.feedbackBox.innerHTML = '';

      if (titleText) {
        const strong = document.createElement('div');
        strong.className = 'feedback-title';
        strong.textContent = titleText;
        dom.feedbackBox.appendChild(strong);
      }

      if (detailText && typeof detailText === 'object') {
        const dual = document.createElement('div');
        dual.className = 'feedback-dual';
        if (!titleText) dual.style.marginTop = '0';

        const makePart = (cls, partTitle, partText) => {
          const part = document.createElement('div');
          part.className = `feedback-part ${cls}`;

          const partTitleEl = document.createElement('div');
          partTitleEl.className = 'feedback-part-title';
          partTitleEl.textContent = partTitle || '';

          const partBodyEl = document.createElement('div');
          partBodyEl.className = 'feedback-part-body';
          setRichText(partBodyEl, partText || '');

          part.appendChild(partTitleEl);
          part.appendChild(partBodyEl);
          return part;
        };

        if (detailText.wrongTitle || detailText.wrongText) {
          dual.appendChild(makePart('is-wrong', detailText.wrongTitle, detailText.wrongText));
        }
        if (detailText.correctTitle || detailText.correctText) {
          dual.appendChild(makePart('is-correct', detailText.correctTitle, detailText.correctText));
        }
        if (dual.childNodes.length > 0) {
          dom.feedbackBox.appendChild(dual);
        }
      } else if (detailText) {
        const detail = document.createElement('div');
        detail.className = 'feedback-detail';
        if (!titleText) detail.style.marginTop = '0';
        setRichText(detail, detailText);
        dom.feedbackBox.appendChild(detail);
      }
    }

    function extractOptionNoteFromExplanation(explanation, origKey) {
      if (!explanation || !origKey) return '';
      const escapedKey = origKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(
        `(?:^|[;\\n•\\-–]|\\.\\s+)\\s*(?:(?:Phương án|Đáp án|Ý|Câu)\\s+)?(${escapedKey}\\s+(?:sai|không\\s+đúng|chưa\\s+đúng)\\b[^;\\n]*)`,
        'i'
      );
      const m = String(explanation).match(re);
      return m && m[1] ? m[1].trim() : '';
    }

    function buildWrongChoiceFeedback(
      q,
      selectedOrigKey,
      selectedDisplayKey,
      selectedText,
      correctOrigKey,
      correctDisplayKey,
      correctExpText,
      origToDisplay
    ) {
      let wrongText = '';
      const rawOptExp = q && q.optionExplanations && typeof q.optionExplanations === 'object'
        ? q.optionExplanations[selectedOrigKey]
        : '';

      if (typeof rawOptExp === 'string' && rawOptExp.trim()) {
        wrongText = origToDisplay
          ? remapMcExplanation(rawOptExp.trim(), origToDisplay)
          : rawOptExp.trim();
      } else {
        const extracted = extractOptionNoteFromExplanation(q && q.explanation, selectedOrigKey);
        if (extracted) {
          wrongText = origToDisplay
            ? remapMcExplanation(extracted, origToDisplay)
            : extracted;
        }
      }

      if (!wrongText) {
        const cleanSelectedText = String(selectedText || '').trim();
        wrongText = cleanSelectedText
          ? `Bạn chọn ${selectedDisplayKey} (${cleanSelectedText}) — chưa đúng vì không khớp với dữ kiện/kết luận của bài toán (xem đối chiếu bên dưới).`
          : `Bạn chọn ${selectedDisplayKey} — chưa đúng vì không khớp với dữ kiện/kết luận của bài toán (xem đối chiếu bên dưới).`;
      }

      const cleanCorrectExp = String(correctExpText || '').trim();
      const correctText = cleanCorrectExp || `Đáp án đúng là ${correctDisplayKey}.`;

      return {
        wrongTitle: `Vì sao ${selectedDisplayKey} sai:`,
        wrongText,
        correctTitle: `Vì sao ${correctDisplayKey} đúng:`,
        correctText
      };
    }

    function remapMcExplanation(text, origToDisplay) {
      if (!text || !origToDisplay) return text || '';
      const mapKeys = (seq) => seq.replace(/[A-D]/g, (ch) => origToDisplay[ch] || ch);
      return text
        .replace(
          /(Đáp án(?:\s+đúng|\s+chính xác)?(?:\s+là)?\s*[:\-]?\s*)([A-D](?:\s*(?:,|và|hoặc|\/)\s*[A-D])*)(?=$|[\s.,;:)])/gi,
          (_, p1, p2) => p1 + mapKeys(p2)
        )
        .replace(
          /(Chọn(?:\s+đáp án|\s+phương án)?\s*[:\-]?\s*)([A-D])(?=$|[\s.,;:)])/gi,
          (_, p1, p2) => p1 + (origToDisplay[p2] || p2)
        )
        .replace(
          /((?:Phương án|Ý|Câu|Đáp án)\s+)([A-D](?:\s*(?:,|và|\/)\s*[A-D])*)(?=\s+(?:đúng|sai|là|không)\b|[:.])/gi,
          (_, p1, p2) => p1 + mapKeys(p2)
        )
        .replace(
          /(^|[.;:\n]\s*)([A-D])(\s*(?:\.\s+|\s+(?:đúng|sai)\b))/gm,
          (_, p1, p2, p3) => p1 + (origToDisplay[p2] || p2) + p3
        );
    }

    function getMcDisplayKey(mode, q, origKey) {
      const modeState = state[mode];
      if (!modeState || !modeState.shuffleOptions || !origKey) return origKey;
      const map = modeState.optionOrders && modeState.optionOrders[q.id];
      if (!map || typeof map !== 'object') return origKey;
      for (const [disp, orig] of Object.entries(map)) {
        if (orig === origKey) return disp;
      }
      return origKey;
    }

    function remapTfExplanation(text, origToDisplay) {
      if (!text || !origToDisplay) return text || '';
      const mapLetters = (seq) => seq.replace(/[a-d]/g, (ch) => origToDisplay[ch] || ch);
      return text
        .replace(/(^|[\s•(⇒→:;])([a-d](?:\s*,\s*[a-d])*)(?=\))/g, (_, p1, p2) => p1 + mapLetters(p2))
        .replace(/(^|[\s(⇒→:;•])((?:ý|câu|phát biểu|nhận định|mệnh đề|mục|ở)\s+)([a-d](?:\s*(?:,|và|&)\s*[a-d])*)(?=$|[\s.,;:)])/gi, (_, p1, p2, p3) => p1 + p2 + mapLetters(p3))
        .replace(/(^|[\s(⇒→:;•])([a-d](?:\s*(?:,|và|&)\s*[a-d])*)(?=\s+(?:đều|đúng|sai|Đúng|Sai|Đ)\b)/g, (_, p1, p2) => p1 + mapLetters(p2))
        .replace(/(^|[\s•⇒→])([a-d])(?=,)/g, (_, p1, p2) => p1 + (origToDisplay[p2] || p2));
    }

    function buildPerRowTfExplanations(explanations) {
      if (!Array.isArray(explanations) || explanations.length !== 4) return null;
      const byKey = {};
      for (const raw of explanations) {
        const m = typeof raw === 'string' && raw.match(/^\s*(?:[•\-–]\s*)?([a-d])\)\s*(.+)$/s);
        if (!m) return null;
        const key = m[1];
        if (byKey[key]) return null;
        byKey[key] = m[2].trim();
      }
      return byKey.a && byKey.b && byKey.c && byKey.d ? byKey : null;
    }

    function updateProgressAndScore(filtered) {
      const mode = state.activeMode;
      if (isExamLikeMode(mode)) {
        const sc = computeExamScore(mode);
        const modeState = state[mode];
        const showScoreNow = modeState.submitted || modeState.instantReveal;
        if (mode === 'timed') {
          if (dom.scorePill) {
            dom.scorePill.textContent = showScoreNow
              ? `Điểm: ${sc.total.toFixed(2)} / ${sc.maxTotal.toFixed(2)} (${sc.answeredCount}/${sc.totalQuestions} câu)`
              : `Đã làm ${sc.answeredCount} / ${sc.totalQuestions} câu`;
          }
          if (dom.progressBarFill) {
            const pct = showScoreNow
              ? Math.min(100, Math.max(0, (sc.total / (sc.maxTotal || 10)) * 100))
              : (sc.totalQuestions > 0 ? Math.round((sc.answeredCount / sc.totalQuestions) * 100) : 0);
            dom.progressBarFill.style.width = `${pct}%`;
          }
          return;
        }
        if (dom.scorePill) {
          dom.scorePill.textContent = showScoreNow
            ? `${sc.total.toFixed(2)} / ${sc.maxTotal.toFixed(2)} đ`
            : `Đã làm ${sc.answeredCount} / ${sc.totalQuestions} câu`;
        }
        if (dom.progressBarFill) {
          const pct = sc.totalQuestions > 0 ? Math.round((sc.answeredCount / sc.totalQuestions) * 100) : 0;
          dom.progressBarFill.style.width = `${pct}%`;
        }
        return;
      }

      const answers = state[mode].answers;
      const total = filtered.length;
      let count = 0;

      for (const q of filtered) {
        const ans = answers[q.id];
        if (!ans) continue;
        if (mode === 'sa') {
          if (ans.done) count++;
        } else if (ans.checked && ans.isCorrect) {
          count++;
        }
      }

      if (dom.scorePill) {
        dom.scorePill.textContent =
          mode === 'sa'
            ? `${count} / ${total} đã làm`
            : `${count} / ${total} đúng`;
      }

      if (dom.progressBarFill) {
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        dom.progressBarFill.style.width = `${pct}%`;
      }
    }

    function renderGrid(filtered) {
      if (!dom.qGrid) return;
      const mode = state.activeMode;
      const modeState = state[mode];
      const answers = modeState.answers;

      dom.qGrid.innerHTML = '';
      let lastSection = '';
      filtered.forEach((q, idx) => {
        if (isExamLikeMode(mode) && q._examSection && q._examSection !== lastSection) {
          lastSection = q._examSection;
          const lbl = document.createElement('div');
          lbl.className = 'q-grid-section-label';
          lbl.textContent = q._examSection;
          dom.qGrid.appendChild(lbl);
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'q-num-btn';
        btn.textContent = String(idx + 1);
        btn.title = q.num ? String(q.num) : `Câu ${idx + 1}`;

        if (idx === modeState.currentIndex) {
          btn.classList.add('current');
          btn.setAttribute('aria-current', 'step');
        }

        const ans = answers[q.id];
        const qType = isExamLikeMode(mode) ? q._examType : mode;
        const hideGrades = isExamLikeMode(mode) && !modeState.submitted && !modeState.instantReveal;
        if (ans) {
          if (hideGrades) {
            const hasAns =
              (qType === 'mc' && Boolean(ans.selected)) ||
              (qType === 'tf' && ans.selections && Object.keys(ans.selections).length > 0) ||
              (qType === 'sa' && (Boolean(ans.done) || Boolean(ans.note && ans.note.trim())));
            if (hasAns) btn.classList.add('answered');
          } else if (qType === 'mc' && ans.checked) {
            btn.classList.add(ans.isCorrect ? 'correct' : 'wrong');
          } else if (qType === 'tf' && ans.checked) {
            if (ans.correctCount === 4) {
              btn.classList.add('correct');
            } else if (ans.correctCount > 0) {
              btn.classList.add('partial');
            } else {
              btn.classList.add('wrong');
            }
          } else if (qType === 'sa') {
            if (ans.checked) {
              btn.classList.add(ans.isCorrect ? 'correct' : 'wrong');
            } else if (ans.done) {
              btn.classList.add('correct');
            }
          }
        }

        btn.addEventListener('click', () => {
          modeState.currentIndex = idx;
          saveState(state);
          renderCurrentView();
          closeMobileNav();
        });

        dom.qGrid.appendChild(btn);
      });
    }

    function gradeMcQuestion(q, selectedKey) {
      const targetMode = isExamLikeMode(state.activeMode) ? state.activeMode : 'mc';
      const modeState = state[targetMode];
      const isCorrect = selectedKey === q.answer;
      modeState.answers[q.id] = {
        selected: selectedKey,
        checked: true,
        isCorrect
      };
      saveState(state);
      if (targetMode === 'timed' && maybeAutoSubmitTimed()) return;
      renderCurrentView();
    }

    function renderMcBody(q) {
      const targetMode = isExamLikeMode(state.activeMode) ? state.activeMode : 'mc';
      const modeState = state[targetMode];
      const saved = modeState.answers[q.id] || {};
      const wrap = document.createElement('div');
      wrap.className = 'mc-options';

      const rawOptions = Array.isArray(q.options) ? q.options : [];
      let displayEntries;
      if (modeState.shuffleOptions && rawOptions.length > 1) {
        const orderMap = ensureOptionOrder(targetMode, q, rawOptions);
        const byOrig = new Map(rawOptions.map((o) => [o.key, o]));
        displayEntries = rawOptions.map((o) => {
          const origKey = orderMap[o.key];
          const origOpt = byOrig.get(origKey) || o;
          return { displayKey: o.key, origKey: origOpt.key, text: origOpt.text || '' };
        });
      } else {
        displayEntries = rawOptions.map((o) => ({ displayKey: o.key, origKey: o.key, text: o.text || '' }));
      }

      for (const entry of displayEntries) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mc-option';
        btn.dataset.key = entry.origKey;

        if (saved.checked) {
          btn.disabled = true;
          if (entry.origKey === q.answer) {
            btn.classList.add('correct');
          } else if (entry.origKey === saved.selected && !saved.isCorrect) {
            btn.classList.add('wrong');
          }
        } else if (saved.selected === entry.origKey) {
          btn.classList.add('selected');
        }

        const keySpan = document.createElement('span');
        keySpan.className = 'mc-key';
        keySpan.textContent = entry.displayKey;

        const textSpan = document.createElement('span');
        textSpan.className = 'mc-text';
        setRichText(textSpan, entry.text);

        btn.appendChild(keySpan);
        btn.appendChild(textSpan);

        btn.addEventListener('click', () => {
          if (saved.checked) return;
          if (isExamLikeMode(targetMode) && !modeState.instantReveal && !modeState.submitted) {
            modeState.answers[q.id] = { selected: entry.origKey, checked: false };
            saveState(state);
            if (targetMode === 'timed' && maybeAutoSubmitTimed()) return;
            renderCurrentView();
            return;
          }
          gradeMcQuestion(q, entry.origKey);
        });

        wrap.appendChild(btn);
      }

      dom.qBody.appendChild(wrap);

      if (saved.checked) {
        const origToDisplay = {};
        const origToText = {};
        displayEntries.forEach((e) => {
          origToDisplay[e.origKey] = e.displayKey;
          origToText[e.origKey] = e.text;
        });
        const correctDisplayKey = origToDisplay[q.answer] || q.answer;
        const statusTitle = saved.isCorrect
          ? 'Chính xác!'
          : `Chưa đúng. Đáp án đúng là ${correctDisplayKey}.`;
        const isShuffled = modeState.shuffleOptions && rawOptions.length > 1;
        const expText = isShuffled
          ? remapMcExplanation(q.explanation || '', origToDisplay)
          : (q.explanation || '');

        if (!saved.isCorrect) {
          const selectedOrigKey = saved.selected || '';
          const selectedDisplayKey = origToDisplay[selectedOrigKey] || selectedOrigKey;
          const selectedText = origToText[selectedOrigKey] || '';
          const dualDetail = buildWrongChoiceFeedback(
            q,
            selectedOrigKey,
            selectedDisplayKey,
            selectedText,
            q.answer,
            correctDisplayKey,
            expText,
            isShuffled ? origToDisplay : null
          );
          showFeedback('wrong', statusTitle, dualDetail);
        } else {
          showFeedback('correct', statusTitle, expText);
        }
      }
    }

    function gradeTfQuestion(q) {
      const targetMode = isExamLikeMode(state.activeMode) ? state.activeMode : 'tf';
      const modeState = state[targetMode];
      const saved = modeState.answers[q.id] || { selections: {} };
      const selections = saved.selections || {};
      const statements = Array.isArray(q.statements) ? q.statements : [];

      const missing = statements.some((st) => typeof selections[st.key] !== 'boolean');
      if (missing) {
        showFeedback('info', 'Chưa chọn đủ 4 ý', 'Vui lòng chọn Đúng hoặc Sai cho cả 4 ý (a, b, c, d) trước khi kiểm tra.');
        return;
      }

      let correctCount = 0;
      for (const st of statements) {
        if (selections[st.key] === st.isTrue) {
          correctCount++;
        }
      }

      modeState.answers[q.id] = {
        selections: { ...selections },
        checked: true,
        correctCount,
        isCorrect: correctCount === statements.length
      };
      saveState(state);
      if (targetMode === 'timed' && maybeAutoSubmitTimed()) return;
      renderCurrentView();
    }

    function renderTfBody(q) {
      const targetMode = isExamLikeMode(state.activeMode) ? state.activeMode : 'tf';
      const modeState = state[targetMode];
      const saved = modeState.answers[q.id] || { selections: {}, checked: false };
      const selections = saved.selections || {};
      const statements = Array.isArray(q.statements) ? q.statements : [];
      const explanations = Array.isArray(q.explanations) ? q.explanations : [];

      let displayStatements;
      let origToDisplay = null;
      if (modeState.shuffleOptions && statements.length > 1) {
        const orderMap = ensureOptionOrder(targetMode, q, statements);
        origToDisplay = {};
        for (const [disp, orig] of Object.entries(orderMap)) {
          origToDisplay[orig] = disp;
        }
        const byOrig = new Map(statements.map((s) => [s.key, s]));
        displayStatements = statements.map((s) => {
          const origKey = orderMap[s.key];
          const origStmt = byOrig.get(origKey) || s;
          return { displayKey: s.key, origKey: origStmt.key, text: origStmt.text, isTrue: origStmt.isTrue };
        });
      } else {
        displayStatements = statements.map((s) => ({ displayKey: s.key, origKey: s.key, text: s.text, isTrue: s.isTrue }));
      }

      const perRowExpMap = buildPerRowTfExplanations(explanations);

      const list = document.createElement('div');
      list.className = 'tf-list';

      displayStatements.forEach((st) => {
        const userChoice = selections[st.origKey];
        const isRowCorrect = saved.checked && userChoice === st.isTrue;

        const row = document.createElement('div');
        row.className = 'tf-row';
        if (saved.checked) {
          row.classList.add(isRowCorrect ? 'correct' : 'wrong');
        }

        const stmtBox = document.createElement('div');
        stmtBox.className = 'tf-stmt';

        const labelSpan = document.createElement('span');
        labelSpan.className = 'tf-stmt-label';
        labelSpan.textContent = `${st.displayKey})`;

        const textWrap = document.createElement('div');
        textWrap.className = 'tf-stmt-text';

        const textEl = document.createElement('div');
        setRichText(textEl, st.text || '');
        textWrap.appendChild(textEl);

        if (saved.checked) {
          const rawRowExp = perRowExpMap ? perRowExpMap[st.origKey] : '';
          const expText = rawRowExp
            ? (origToDisplay ? remapTfExplanation(rawRowExp, origToDisplay) : rawRowExp)
            : '';
          const expEl = document.createElement('div');
          expEl.className = 'step-note';
          const verdict = isRowCorrect
            ? '✓ Đúng'
            : `✗ Sai (Đáp án: ${st.isTrue ? 'Đúng' : 'Sai'})`;
          setRichText(expEl, expText ? `${verdict} — ${expText}` : verdict);
          textWrap.appendChild(expEl);
        }

        stmtBox.appendChild(labelSpan);
        stmtBox.appendChild(textWrap);

        const actions = document.createElement('div');
        actions.className = 'tf-actions';

        [
          { label: 'Đúng', value: true },
          { label: 'Sai', value: false }
        ].forEach((choice) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tf-btn';
          btn.textContent = choice.label;
          btn.disabled = Boolean(saved.checked);

          if (saved.checked) {
            if (isRowCorrect) {
              if (choice.value === st.isTrue) {
                btn.classList.add('correct');
              }
            } else {
              // Row is wrong: highlight ONLY the actual correct answer in red,
              // and mute/cross out the wrong button the user clicked.
              if (choice.value === st.isTrue) {
                btn.classList.add('reveal-answer');
              } else if (userChoice === choice.value) {
                btn.classList.add('user-wrong');
              }
            }
          } else if (userChoice === choice.value) {
            btn.classList.add('selected');
          }

          btn.addEventListener('click', () => {
            if (saved.checked) return;
            const current = modeState.answers[q.id] || { selections: {}, checked: false };
            current.selections = { ...(current.selections || {}), [st.origKey]: choice.value };
            modeState.answers[q.id] = current;
            saveState(state);
            if (targetMode === 'timed' && !modeState.submitted) {
              const allSelected = statements.length > 0 && statements.every((item) => typeof current.selections[item.key] === 'boolean');
              if (modeState.instantReveal && allSelected) {
                gradeTfQuestion(q);
                return;
              }
              if (!modeState.instantReveal && maybeAutoSubmitTimed()) return;
            }
            renderCurrentView();
          });

          actions.appendChild(btn);
        });

        row.appendChild(stmtBox);
        row.appendChild(actions);
        list.appendChild(row);
      });

      dom.qBody.appendChild(list);

      if (saved.checked) {
        const totalStmts = statements.length || 4;
        const allRight = saved.correctCount === totalStmts;
        let detail = '';
        if (!perRowExpMap && explanations.length) {
          const mapped = origToDisplay
            ? explanations.map((e) => remapTfExplanation(e, origToDisplay))
            : explanations.slice();
          const orderRank = (s) => {
            const m = typeof s === 'string' && s.match(/^\s*(?:[•\-–]\s*)?([a-d])\)/);
            return m ? 'abcd'.indexOf(m[1]) : 99;
          };
          mapped.sort((a, b) => orderRank(a) - orderRank(b));
          detail = mapped.join('\n');
        }
        showFeedback(
          allRight ? 'correct' : 'wrong',
          `Kết quả: Đúng ${saved.correctCount}/${totalStmts} ý.`,
          detail
        );
      }
    }

    function renderSaBody(q) {
      const targetMode = isExamLikeMode(state.activeMode) ? state.activeMode : 'sa';
      const modeState = state[targetMode];
      const saved = modeState.answers[q.id] || { note: '', done: false };

      const wrap = document.createElement('div');
      wrap.className = 'sa-wrap';

      if (q.given) {
        const givenBox = document.createElement('div');
        givenBox.className = 'step-card';

        const givenTitle = document.createElement('div');
        givenTitle.className = 'step-num';
        givenTitle.textContent = 'Dữ kiện';

        const givenText = document.createElement('div');
        givenText.className = 'step-math';
        setRichText(givenText, q.given);

        givenBox.appendChild(givenTitle);
        givenBox.appendChild(givenText);
        wrap.appendChild(givenBox);
      }

      const inputRow = document.createElement('div');
      inputRow.className = 'sa-input-row';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'sa-input';
      input.placeholder = 'Nhập kết quả tính được của bạn để ghi chú...';
      input.value = typeof saved.note === 'string' ? saved.note : '';
      input.setAttribute('aria-label', 'Ghi chú kết quả tính được');

      const isLocked = Boolean(saved.checked || (isExamLikeMode(targetMode) && modeState.submitted));
      input.disabled = isLocked;

      input.addEventListener('input', (e) => {
        if (isLocked) return;
        const prev = modeState.answers[q.id] || { note: '', done: false };
        modeState.answers[q.id] = { ...prev, note: e.target.value };
        saveState(state);
        if (targetMode === 'timed') {
          updateProgressAndScore(getFilteredList('timed'));
        }
      });

      const commitTimedSaInput = () => {
        if (isLocked || targetMode !== 'timed' || modeState.submitted) return;
        const val = input.value;
        if (!val.trim()) return;
        if (modeState.instantReveal) {
          modeState.answers[q.id] = {
            note: val,
            done: true,
            checked: true,
            isCorrect: gradeSaValue(q, val)
          };
          saveState(state);
          if (maybeAutoSubmitTimed()) return;
          renderCurrentView();
        } else {
          maybeAutoSubmitTimed();
        }
      };

      input.addEventListener('change', commitTimedSaInput);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitTimedSaInput();
        }
      });

      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = saved.done ? 'btn btn-primary sa-done-btn' : 'btn btn-secondary sa-done-btn';
      doneBtn.textContent = saved.done ? 'Đã làm ✓' : 'Đánh dấu đã làm';
      doneBtn.disabled = isLocked;

      doneBtn.addEventListener('click', () => {
        if (isLocked) return;
        const prev = modeState.answers[q.id] || { note: input.value, done: false };
        if (targetMode === 'timed' && modeState.instantReveal && !modeState.submitted) {
          modeState.answers[q.id] = {
            note: input.value,
            done: true,
            checked: true,
            isCorrect: gradeSaValue(q, input.value)
          };
          saveState(state);
          if (maybeAutoSubmitTimed()) return;
          renderCurrentView();
          return;
        }
        const nextDone = !prev.done;
        modeState.answers[q.id] = { ...prev, note: input.value, done: nextDone };
        saveState(state);
        if (targetMode === 'timed' && nextDone && maybeAutoSubmitTimed()) return;
        renderCurrentView();
      });

      inputRow.appendChild(input);
      inputRow.appendChild(doneBtn);
      wrap.appendChild(inputRow);

      const hintRow = document.createElement('div');
      hintRow.className = 'sa-hint';
      hintRow.style.display = 'flex';
      hintRow.style.alignItems = 'center';
      hintRow.style.justifyContent = 'space-between';
      hintRow.style.flexWrap = 'wrap';
      hintRow.style.gap = '8px';

      const revealLabel = document.createElement('label');
      revealLabel.className = 'toggle-label';
      revealLabel.style.fontSize = '0.88rem';
      const revealCb = document.createElement('input');
      revealCb.type = 'checkbox';
      revealCb.checked = modeState.revealOnDone !== false;
      revealCb.addEventListener('change', (e) => {
        modeState.revealOnDone = e.target.checked;
        saveState(state);
        renderCurrentView();
      });
      revealLabel.appendChild(revealCb);
      const revealSpan = document.createElement('span');
      revealSpan.textContent = 'Hiện đáp án ngay khi bấm "Đánh dấu đã làm"';
      revealLabel.appendChild(revealSpan);

      const hintText = document.createElement('span');
      hintText.textContent =
        modeState.revealOnDone !== false
          ? 'Bấm "Đánh dấu đã làm" để xem đáp số đối chiếu.'
          : 'Đang ẩn đáp án để tự luyện theo các bước công thức.';

      hintRow.appendChild(revealLabel);
      hintRow.appendChild(hintText);
      wrap.appendChild(hintRow);

      const hideSaReveal = isExamLikeMode(targetMode) && !modeState.instantReveal && !modeState.submitted;
      if (!hideSaReveal && (saved.checked || (saved.done && modeState.revealOnDone !== false)) && (q.answer || q.solution)) {
        const revBox = document.createElement('div');
        revBox.className = 'sa-answer-reveal';
        if (saved.checked) {
          const gradeLine = document.createElement('div');
          gradeLine.style.fontWeight = '700';
          gradeLine.style.marginBottom = '4px';
          gradeLine.style.color = saved.isCorrect ? 'var(--success)' : 'var(--danger)';
          gradeLine.textContent = saved.isCorrect ? '✓ Đúng (+0.25đ)' : '✕ Chưa đúng (0đ)';
          revBox.appendChild(gradeLine);
        }
        if (q.answer) {
          const ansEl = document.createElement('div');
          ansEl.style.fontWeight = '700';
          ansEl.style.marginBottom = q.solution ? '6px' : '0';
          setRichText(ansEl, `Đáp số: ${q.answer}`);
          revBox.appendChild(ansEl);
        }
        if (q.solution) {
          const solEl = document.createElement('div');
          setRichText(solEl, `Lời giải: ${q.solution}`);
          revBox.appendChild(solEl);
        }
        wrap.appendChild(revBox);
      }

      dom.qBody.appendChild(wrap);
    }

    function renderCurrentView() {
      const mode = state.activeMode;
      const workspaceEl = document.querySelector('.workspace');
      const toolbarWrapEl = document.querySelector('.toolbar-wrap');
      const paperRoot = document.getElementById('paper-exam-root');

      if (mode === 'exam' && window.PAPER_EXAM && paperRoot) {
        syncModeTabs();
        if (workspaceEl) workspaceEl.classList.add('hidden');
        if (toolbarWrapEl) toolbarWrapEl.classList.add('hidden');
        paperRoot.classList.remove('hidden');
        const userNameEl = document.getElementById('quiz-user-name');
        const studentName = (userNameEl && userNameEl.textContent.trim()) || 'Thí sinh tự do';
        window.PAPER_EXAM.mount(paperRoot, ACTIVE_SUBJECT, studentName);
        return;
      }

      if (workspaceEl) workspaceEl.classList.remove('hidden');
      if (toolbarWrapEl) toolbarWrapEl.classList.remove('hidden');
      if (paperRoot) paperRoot.classList.add('hidden');
      if (window.PAPER_EXAM) window.PAPER_EXAM.unmount();

      const modeState = state[mode];
      const filtered = getFilteredList(mode);

      syncModeTabs();
      syncToolbarControls();
      updateProgressAndScore(filtered);
      hideFeedback();

      if (filtered.length === 0) {
        if (dom.qBadge) dom.qBadge.textContent = '0 / 0';
        if (dom.qPart) dom.qPart.textContent = isExamLikeMode(mode) ? 'Hết câu hỏi chưa dùng' : 'Không có câu hỏi';
        if (dom.qCalcTag) dom.qCalcTag.classList.add('hidden');
        if (dom.qStem) {
          if (isExamLikeMode(mode) && modeState.exhausted) {
            const { availMc, availTf, availSa } = getExamPoolCounts();
            const { targetMc, targetTf, targetSa } = getExamTargetCounts();
            dom.qStem.innerHTML = '';
            const box = document.createElement('div');
            box.className = 'exam-exhausted-box';
            const msg = document.createElement('div');
            msg.textContent = `Đã hết câu hỏi chưa dùng để tạo đề mới (còn ${availMc.length}/${targetMc} Trắc nghiệm, ${availTf.length}/${targetTf} Đúng/Sai, ${availSa.length}/${targetSa} Trả lời ngắn). Hãy xoá cache đề random để quay vòng lại toàn bộ bộ đề.`;
            const clrBtn = document.createElement('button');
            clrBtn.type = 'button';
            clrBtn.className = 'btn btn-primary btn-sm';
            clrBtn.textContent = 'Xoá cache đề random & Tạo đề mới';
            clrBtn.addEventListener('click', () => clearExamCacheAndRegenerate(mode));
            box.appendChild(msg);
            box.appendChild(clrBtn);
            dom.qStem.appendChild(box);
          } else {
            dom.qStem.textContent = 'Không có câu hỏi nào phù hợp với bộ lọc hiện tại.';
          }
        }
        if (dom.qDiagram) {
          dom.qDiagram.innerHTML = '';
          dom.qDiagram.classList.add('hidden');
        }
        if (dom.qBody) dom.qBody.innerHTML = '';
        if (dom.formulaStepsBox) dom.formulaStepsBox.classList.add('hidden');
        if (dom.checkBtn) dom.checkBtn.classList.add('hidden');
        if (dom.prevBtn) dom.prevBtn.disabled = true;
        if (dom.nextBtn) dom.nextBtn.disabled = true;
        updateCompletionBanner(mode, filtered);
        renderExamSummaryPanel(mode, filtered);
        renderGrid(filtered);
        syncTimedCountdown();
        return;
      }

      if (modeState.currentIndex >= filtered.length) {
        modeState.currentIndex = filtered.length - 1;
      }
      if (modeState.currentIndex < 0) {
        modeState.currentIndex = 0;
      }

      const q = filtered[modeState.currentIndex];
      const qType = isExamLikeMode(mode) ? q._examType : mode;

      if (dom.qBadge) {
        dom.qBadge.textContent = `Câu ${modeState.currentIndex + 1} / ${filtered.length}`;
      }
      if (dom.qPart) {
        dom.qPart.textContent = isExamLikeMode(mode)
          ? (q._examSection || q.part || (mode === 'timed' ? 'Thi thử 20p' : 'Đề thi thử'))
          : (q.part || window.SUBJECT_META?.[ACTIVE_SUBJECT]?.name || 'Toán 12');
      }
      if (dom.qCalcTag) {
        dom.qCalcTag.classList.toggle('hidden', !isCalcQuestion(qType, q));
      }

      const rawStem = String(q.stem || '');
      const engBlankMatch = ACTIVE_SUBJECT === 'tienganh' ? rawStem.match(/^\s*\((\d+)\)\s*(.*)$/) : null;
      const displayStem = engBlankMatch
        ? `Chỗ trống (${engBlankMatch[1]}) ${engBlankMatch[2] || '______'}`
        : rawStem;
      setRichText(dom.qStem, displayStem);

      if (dom.qDiagram) {
        const diagramHtml = window.QUIZ_DIAGRAMS && window.QUIZ_DIAGRAMS[q.id];
        if (diagramHtml) {
          dom.qDiagram.innerHTML = diagramHtml;
          dom.qDiagram.classList.remove('hidden');
          renderMath(dom.qDiagram);
        } else {
          dom.qDiagram.innerHTML = '';
          dom.qDiagram.classList.add('hidden');
        }
      }

      if (dom.qBody) {
        dom.qBody.innerHTML = '';
        if (qType === 'mc') {
          renderMcBody(q);
        } else if (qType === 'tf') {
          renderTfBody(q);
        } else if (qType === 'sa') {
          renderSaBody(q);
        }
      }

      const hideSteps = isExamLikeMode(mode) && !modeState.instantReveal && !modeState.submitted;
      if (hideSteps) {
        if (dom.formulaStepsBox) dom.formulaStepsBox.classList.add('hidden');
      } else {
        renderFormulaSteps(qType, q);
      }

      if (dom.checkBtn) {
        if (qType === 'sa' || (isExamLikeMode(mode) && !modeState.instantReveal)) {
          dom.checkBtn.classList.add('hidden');
        } else {
          dom.checkBtn.classList.remove('hidden');
          const saved = modeState.answers[q.id];
          dom.checkBtn.disabled = Boolean(saved && saved.checked);
        }
      }

      if (dom.retryOneBtn) {
        const saved = modeState.answers[q.id];
        const isDoneOrChecked = Boolean(saved && (saved.checked || saved.done));
        const hideInSubmittedExam = isExamLikeMode(mode) && modeState.submitted;
        dom.retryOneBtn.classList.toggle('hidden', !isDoneOrChecked || hideInSubmittedExam);
      }

      updateCompletionBanner(mode, filtered);
      renderExamSummaryPanel(mode, filtered);

      if (dom.prevBtn) {
        dom.prevBtn.disabled = modeState.currentIndex <= 0;
      }
      if (dom.nextBtn) {
        dom.nextBtn.disabled = modeState.currentIndex >= filtered.length - 1;
      }

      renderGrid(filtered);
      syncTimedCountdown();
      replayCardAnimation();
    }

    function openMobileNav() {
      if (!dom.navPanel || !dom.navBackdrop) return;
      dom.navPanel.classList.add('open');
      dom.navBackdrop.classList.remove('hidden');
      document.body.classList.toggle('nav-open', true);
      if (dom.navToggleBtn) dom.navToggleBtn.setAttribute('aria-expanded', 'true');
      if (dom.navCloseBtn) dom.navCloseBtn.focus();
    }

    function closeMobileNav(restoreFocus = false) {
      if (!dom.navPanel || !dom.navBackdrop) return;
      const wasOpen = dom.navPanel.classList.contains('open');
      dom.navPanel.classList.remove('open');
      dom.navBackdrop.classList.add('hidden');
      document.body.classList.toggle('nav-open', false);
      if (dom.navToggleBtn) dom.navToggleBtn.setAttribute('aria-expanded', 'false');
      if (wasOpen && restoreFocus === true && dom.navToggleBtn) {
        dom.navToggleBtn.focus();
      }
    }

    // Trigger card enter animation cleanly
    const quizCard = document.getElementById('quiz-card');
    function replayCardAnimation() {
      if (!quizCard) return;
      quizCard.classList.remove('card-animate');
      void quizCard.offsetWidth;
      quizCard.classList.add('card-animate');
    }

    // Theme (Light / Dark) persistence
    const THEME_KEY = 'vatly12_theme_v1';
    function applyTheme(theme) {
      const isDark = theme === 'dark';
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      if (dom.themeIcon) dom.themeIcon.textContent = isDark ? '☀️' : '🌙';
      if (dom.themeLabel) dom.themeLabel.textContent = isDark ? 'Sáng' : 'Tối';
    }
    const savedTheme = (() => {
      try {
        return window.localStorage.getItem(THEME_KEY);
      } catch (_e) {
        return null;
      }
    })();
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

    if (dom.themeToggleBtn) {
      dom.themeToggleBtn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = cur === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try {
          window.localStorage.setItem(THEME_KEY, next);
        } catch (_e) {}
      });
    }

    let panelTransitionTimer = null;
    function triggerPanelTransition(cls) {
      const mainEl = document.querySelector('.workspace');
      if (!mainEl) return;
      if (panelTransitionTimer) {
        window.clearTimeout(panelTransitionTimer);
        panelTransitionTimer = null;
      }
      if (quizCard) {
        quizCard.classList.remove('card-animate');
      }
      mainEl.classList.remove('tab-transitioning', 'exam-transitioning');
      void mainEl.offsetWidth;
      mainEl.classList.add(cls);
      panelTransitionTimer = window.setTimeout(() => {
        mainEl.classList.remove(cls);
        panelTransitionTimer = null;
      }, 240);
    }

    // Mode switching
    function switchMode(nextMode, { forceRender = false, animate = true } = {}) {
      if (!MODES.includes(nextMode)) return;
      if (nextMode === state.activeMode && !forceRender) return;
      closeMobileNav();
      state.activeMode = nextMode;
      if (isExamLikeMode(nextMode)) {
        ensureExamInitialized(nextMode);
      }
      saveState(state);
      populatePartFilter(nextMode);
      renderCurrentView();
      if (animate) {
        triggerPanelTransition('tab-transitioning');
      }
    }
    window.QUIZ_SWITCH_MODE = switchMode;

    for (const tab of dom.modeTabs) {
      tab.addEventListener('click', () => {
        switchMode(tab.dataset.mode);
      });
    }

    if (dom.timedBackPracticeBtn) {
      dom.timedBackPracticeBtn.addEventListener('click', () => {
        switchMode('mc');
      });
    }

    const authFormEl = document.getElementById('quiz-auth-form');
    if (authFormEl) {
      authFormEl.addEventListener('submit', () => {
        switchMode('mc', { forceRender: true, animate: false });
      });
    }
    const authOverlayEl = document.getElementById('quiz-auth-overlay');
    if (authOverlayEl && typeof MutationObserver === 'function') {
      let wasOverlayVisible = !authOverlayEl.classList.contains('hidden');
      const authObserver = new MutationObserver(() => {
        const isClosingOrHidden =
          authOverlayEl.classList.contains('hidden') ||
          authOverlayEl.classList.contains('is-closing');
        if (wasOverlayVisible && isClosingOrHidden) {
          switchMode('mc', { forceRender: true, animate: false });
        }
        wasOverlayVisible = !authOverlayEl.classList.contains('hidden') && !authOverlayEl.classList.contains('is-closing');
      });
      authObserver.observe(authOverlayEl, { attributes: true, attributeFilter: ['class'] });
    }

    if (dom.quickExamBtn) {
      dom.quickExamBtn.addEventListener('click', () => {
        closeMobileNav();
        state.activeMode = 'exam';
        ensureExamInitialized('exam');
        saveState(state);
        populatePartFilter('exam');
        renderCurrentView();
        triggerPanelTransition('tab-transitioning');
      });
    }
    if (dom.examInstantToggle) {
      dom.examInstantToggle.addEventListener('change', (e) => {
        const mode = isExamLikeMode(state.activeMode) ? state.activeMode : 'exam';
        if (state[mode].submitted) return;
        state[mode].instantReveal = Boolean(e.target.checked);
        if (mode === 'timed' && state.timed.instantReveal) {
          gradePendingTimedAnswers();
          if (maybeAutoSubmitTimed()) return;
        }
        saveState(state);
        renderCurrentView();
      });
    }
    if (dom.newExamBtn) {
      dom.newExamBtn.addEventListener('click', () => {
        const mode = isExamLikeMode(state.activeMode) ? state.activeMode : 'exam';
        generateRandomExam(mode);
        renderCurrentView();
        triggerPanelTransition('exam-transitioning');
      });
    }
    if (dom.submitExamBtn) {
      dom.submitExamBtn.addEventListener('click', () => {
        const mode = isExamLikeMode(state.activeMode) ? state.activeMode : 'exam';
        if (state[mode].submitted) return;
        const sc = computeExamScore(mode);
        if (sc.answeredCount < sc.totalQuestions) {
          if (!window.confirm(`Bạn đã làm ${sc.answeredCount}/${sc.totalQuestions} câu. Nộp bài và chấm điểm ngay?`)) {
            return;
          }
        }
        submitFullExam(mode);
      });
    }
    if (dom.clearExamCacheBtn) {
      dom.clearExamCacheBtn.addEventListener('click', () => {
        if (!window.confirm('Xoá cache các câu đã tạo đề random để quay vòng lại toàn bộ bộ câu hỏi?')) return;
        const mode = isExamLikeMode(state.activeMode) ? state.activeMode : 'exam';
        clearExamCacheAndRegenerate(mode);
      });
    }

    // Part filter
    if (dom.partFilter) {
      dom.partFilter.addEventListener('change', (e) => {
        const modeState = state[state.activeMode];
        modeState.partFilter = e.target.value;
        modeState.currentIndex = 0;
        saveState(state);
        renderCurrentView();
      });
    }

    // Calc-only toggle
    if (dom.calcOnlyToggle) {
      dom.calcOnlyToggle.addEventListener('change', (e) => {
        const modeState = state[state.activeMode];
        modeState.calcOnly = Boolean(e.target.checked);
        modeState.currentIndex = 0;
        saveState(state);
        renderCurrentView();
      });
    }

    // Shuffle-options toggle (A/B/C/D & a/b/c/d)
    if (dom.shuffleOptionsToggle) {
      dom.shuffleOptionsToggle.addEventListener('change', (e) => {
        const mode = state.activeMode;
        if (mode === 'sa') return;
        state[mode].shuffleOptions = Boolean(e.target.checked);
        saveState(state);
        renderCurrentView();
      });
    }

    // Shuffle
    if (dom.shuffleBtn) {
      dom.shuffleBtn.addEventListener('click', () => {
        const mode = state.activeMode;
        const raw = getRawList(mode);
        state[mode].order = fisherYatesShuffle(raw.map((q) => q.id));
        if (state[mode].shuffleOptions && state[mode].optionOrders) {
          for (const q of raw) {
            const saved = state[mode].answers[q.id];
            if (!saved || !saved.checked) {
              delete state[mode].optionOrders[q.id];
            }
          }
        }
        state[mode].currentIndex = 0;
        saveState(state);
        renderCurrentView();
      });
    }

    function retryWrongQuestions(mode) {
      const filtered = getFilteredList(mode);
      const modeState = state[mode];
      const wrongIds = [];
      for (const q of filtered) {
        const saved = modeState.answers[q.id];
        if (!saved) continue;
        if (mode === 'mc' && saved.checked && !saved.isCorrect) wrongIds.push(q.id);
        if (mode === 'tf' && saved.checked && !saved.isCorrect) wrongIds.push(q.id);
      }
      if (wrongIds.length === 0) {
        showFeedback('info', 'Không có câu sai', 'Hiện không có câu nào làm sai trong danh sách đang lọc.');
        return;
      }
      for (const id of wrongIds) {
        delete modeState.answers[id];
      }
      const firstIdx = filtered.findIndex((q) => wrongIds.includes(q.id));
      modeState.currentIndex = firstIdx >= 0 ? firstIdx : 0;
      saveState(state);
      renderCurrentView();
    }

    function renderExamSummaryPanel(mode, filtered) {
      if (!dom.examSummaryPanel) return;
      if (mode !== 'timed' || !state.timed.submitted || filtered.length === 0) {
        dom.examSummaryPanel.classList.add('hidden');
        dom.examSummaryPanel.innerHTML = '';
        return;
      }

      const sc = computeExamScore('timed');
      const totalSec = state.timed.durationSec || 20 * 60;
      const elapsedSec = Math.max(0, totalSec - (state.timed.remainingSec || 0));

      dom.examSummaryPanel.className = 'feedback-box info exam-summary-panel';
      dom.examSummaryPanel.innerHTML = `
        <div class="exam-summary-header" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <div style="font-weight:700;font-size:1.05rem;">Tổng điểm: ${sc.total.toFixed(2)} / ${sc.maxTotal.toFixed(2)} điểm</div>
          <div class="exam-summary-time" style="font-weight:600;font-size:0.92rem;">⏱ Thời gian đã làm: ${formatCountdown(elapsedSec)} / ${formatCountdown(totalSec)}</div>
        </div>
        <div class="exam-summary-grid">
          <div class="exam-part-chip">Phần I: Trắc nghiệm<strong>${sc.mcCorrect}/${sc.mcTotal} câu (${sc.mcScore.toFixed(2)} / ${sc.mcMax.toFixed(2)} đ)</strong></div>
          ${sc.tfTotal > 0 ? `<div class="exam-part-chip">Phần II: Đúng / Sai<strong>${sc.tfFull}/${sc.tfTotal} trọn vẹn (${sc.tfScore.toFixed(2)} / ${sc.tfMax.toFixed(2)} đ)</strong></div>` : ''}
          ${sc.saTotal > 0 ? `<div class="exam-part-chip">Phần III: Trả lời ngắn<strong>${sc.saCorrect}/${sc.saTotal} câu (${sc.saScore.toFixed(2)} / ${sc.saMax.toFixed(2)} đ)</strong></div>` : ''}
        </div>
      `;

      const reviewWrap = document.createElement('div');
      reviewWrap.className = 'exam-review-wrap';
      const reviewTitle = document.createElement('div');
      reviewTitle.className = 'exam-review-title';
      reviewTitle.textContent = 'Danh sách từng câu (bấm vào câu để xem lại đáp án & lời giải):';
      reviewWrap.appendChild(reviewTitle);

      const reviewList = document.createElement('div');
      reviewList.className = 'exam-review-list';
      filtered.forEach((q, idx) => {
        const ans = state.timed.answers[q.id] || {};
        const itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = 'exam-review-item';
        const leftSpan = document.createElement('span');
        const rightSpan = document.createElement('strong');

        if (q._examType === 'mc') {
          leftSpan.textContent = `Câu ${idx + 1} (TN)`;
          const dispAns = getMcDisplayKey(mode, q, q.answer);
          const dispSel = getMcDisplayKey(mode, q, ans.selected);
          if (!ans.selected) {
            itemBtn.classList.add('is-unanswered');
            rightSpan.textContent = `— (ĐA: ${dispAns})`;
          } else if (ans.isCorrect) {
            itemBtn.classList.add('is-correct');
            rightSpan.textContent = `✓ ${dispAns}`;
          } else {
            itemBtn.classList.add('is-wrong');
            rightSpan.textContent = `✕ ${dispSel} (ĐA: ${dispAns})`;
          }
        } else if (q._examType === 'tf') {
          const hasAny = ans.selections && Object.keys(ans.selections).length > 0;
          const cc = ans.correctCount || 0;
          const pts = tfPointsForCount(cc);
          leftSpan.textContent = `Câu ${idx + 1} (Đ/S)`;
          if (!hasAny) {
            itemBtn.classList.add('is-unanswered');
            rightSpan.textContent = '— (0.00đ)';
          } else if (cc === 4) {
            itemBtn.classList.add('is-correct');
            rightSpan.textContent = `4/4 (+${pts.toFixed(2)}đ)`;
          } else {
            itemBtn.classList.add('is-wrong');
            rightSpan.textContent = `${cc}/4 (+${pts.toFixed(2)}đ)`;
          }
        } else {
          const hasInput = Boolean((ans.note && ans.note.trim()) || ans.done);
          leftSpan.textContent = `Câu ${idx + 1} (TLN)`;
          if (!hasInput && !ans.isCorrect) {
            itemBtn.classList.add('is-unanswered');
            rightSpan.textContent = `— (ĐA: ${q.answer})`;
          } else if (ans.isCorrect) {
            itemBtn.classList.add('is-correct');
            rightSpan.textContent = `✓ ${q.answer}`;
          } else {
            itemBtn.classList.add('is-wrong');
            rightSpan.textContent = `✕ (ĐA: ${q.answer})`;
          }
        }

        itemBtn.appendChild(leftSpan);
        itemBtn.appendChild(rightSpan);
        itemBtn.addEventListener('click', () => {
          state.timed.currentIndex = idx;
          saveState(state);
          renderCurrentView();
        });
        reviewList.appendChild(itemBtn);
      });

      reviewWrap.appendChild(reviewList);
      dom.examSummaryPanel.appendChild(reviewWrap);

      const btnRow = document.createElement('div');
      btnRow.style.display = 'flex';
      btnRow.style.gap = '8px';
      btnRow.style.flexWrap = 'wrap';
      const nextExamBtn = document.createElement('button');
      nextExamBtn.type = 'button';
      nextExamBtn.className = 'btn btn-primary btn-sm';
      nextExamBtn.textContent = 'Làm đề thi thử 20p mới';
      nextExamBtn.addEventListener('click', () => {
        generateRandomExam('timed');
        renderCurrentView();
      });
      btnRow.appendChild(nextExamBtn);
      dom.examSummaryPanel.appendChild(btnRow);
    }

    function updateCompletionBanner(mode, filtered) {
      if (!dom.completionBanner) return;
      if (mode === 'timed') {
        dom.completionBanner.classList.add('hidden');
        dom.completionBanner.innerHTML = '';
        return;
      }
      if (mode === 'exam') {
        if (!state.exam.submitted || filtered.length === 0) {
          dom.completionBanner.classList.add('hidden');
          dom.completionBanner.innerHTML = '';
          return;
        }
        const sc = computeExamScore();
        dom.completionBanner.className = 'feedback-box info';
        dom.completionBanner.innerHTML = `
          <div style="font-weight:700;font-size:1.05rem;margin-bottom:4px;">Tổng điểm: ${sc.total.toFixed(2)} / ${sc.maxTotal.toFixed(2)} điểm</div>
          <div class="exam-summary-grid">
            <div class="exam-part-chip">Phần I: Trắc nghiệm<strong>${sc.mcCorrect}/${sc.mcTotal} câu (${sc.mcScore.toFixed(2)} / ${sc.mcMax.toFixed(2)} đ)</strong></div>
            ${sc.tfTotal > 0 ? `<div class="exam-part-chip">Phần II: Đúng / Sai<strong>${sc.tfFull}/${sc.tfTotal} trọn vẹn (${sc.tfScore.toFixed(2)} / ${sc.tfMax.toFixed(2)} đ)</strong></div>` : ''}
            ${sc.saTotal > 0 ? `<div class="exam-part-chip">Phần III: Trả lời ngắn<strong>${sc.saCorrect}/${sc.saTotal} câu (${sc.saScore.toFixed(2)} / ${sc.saMax.toFixed(2)} đ)</strong></div>` : ''}
          </div>
        `;
        const reviewWrap = document.createElement('div');
        reviewWrap.className = 'exam-review-wrap';
        const reviewTitle = document.createElement('div');
        reviewTitle.className = 'exam-review-title';
        reviewTitle.textContent = 'Danh sách đáp án đúng / sai (bấm vào câu để xem chi tiết):';
        reviewWrap.appendChild(reviewTitle);

        const reviewList = document.createElement('div');
        reviewList.className = 'exam-review-list';
        filtered.forEach((q, idx) => {
          const ans = state.exam.answers[q.id] || {};
          const itemBtn = document.createElement('button');
          itemBtn.type = 'button';
          itemBtn.className = 'exam-review-item';
          const leftSpan = document.createElement('span');
          const rightSpan = document.createElement('strong');
          if (q._examType === 'mc') {
            const dispAns = getMcDisplayKey('exam', q, q.answer);
            const dispSel = getMcDisplayKey('exam', q, ans.selected);
            if (ans.isCorrect) {
              itemBtn.classList.add('is-right');
              leftSpan.textContent = `Câu ${idx + 1} (TN)`;
              rightSpan.textContent = `✓ ${dispAns}`;
            } else {
              itemBtn.classList.add('is-wrong');
              leftSpan.textContent = `Câu ${idx + 1} (TN)`;
              rightSpan.textContent = ans.selected ? `✕ ${dispSel} (ĐA: ${dispAns})` : `— (ĐA: ${dispAns})`;
            }
          } else if (q._examType === 'tf') {
            const cc = ans.correctCount || 0;
            const pts = tfPointsForCount(cc);
            itemBtn.classList.add(cc === 4 ? 'is-right' : cc > 0 ? 'is-partial' : 'is-wrong');
            leftSpan.textContent = `Câu ${idx + 1} (Đ/S)`;
            rightSpan.textContent = `${cc}/4 (+${pts.toFixed(2)}đ)`;
          } else {
            if (ans.isCorrect) {
              itemBtn.classList.add('is-right');
              leftSpan.textContent = `Câu ${idx + 1} (TLN)`;
              rightSpan.textContent = `✓ ${q.answer}`;
            } else {
              itemBtn.classList.add('is-wrong');
              leftSpan.textContent = `Câu ${idx + 1} (TLN)`;
              rightSpan.textContent = `✕ (ĐA: ${q.answer})`;
            }
          }
          itemBtn.appendChild(leftSpan);
          itemBtn.appendChild(rightSpan);
          itemBtn.addEventListener('click', () => {
            state.exam.currentIndex = idx;
            saveState(state);
            renderCurrentView();
          });
          reviewList.appendChild(itemBtn);
        });
        reviewWrap.appendChild(reviewList);
        dom.completionBanner.appendChild(reviewWrap);
        const btnRow = document.createElement('div');
        btnRow.style.display = 'flex';
        btnRow.style.gap = '8px';
        btnRow.style.flexWrap = 'wrap';
        const nextExamBtn = document.createElement('button');
        nextExamBtn.type = 'button';
        nextExamBtn.className = 'btn btn-primary btn-sm';
        nextExamBtn.textContent = 'Tạo đề random mới (không trùng)';
        nextExamBtn.addEventListener('click', () => {
          generateRandomExam();
          renderCurrentView();
        });
        btnRow.appendChild(nextExamBtn);
        dom.completionBanner.appendChild(btnRow);
        return;
      }

      if (!filtered.length) {
        dom.completionBanner.classList.add('hidden');
        return;
      }
      let doneCount = 0;
      let correctCount = 0;
      let wrongCount = 0;
      for (const q of filtered) {
        const saved = state[mode].answers[q.id];
        if (mode === 'sa') {
          if (saved && saved.done) doneCount++;
        } else if (saved && saved.checked) {
          doneCount++;
          if (saved.isCorrect) correctCount++;
          else wrongCount++;
        }
      }
      if (doneCount < filtered.length) {
        dom.completionBanner.classList.add('hidden');
        return;
      }
      dom.completionBanner.classList.remove('hidden');
      dom.completionBanner.innerHTML = '';

      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.style.marginBottom = '8px';
      title.textContent =
        mode === 'sa'
          ? `🎉 Đã hoàn thành toàn bộ ${filtered.length}/${filtered.length} câu Trả lời ngắn!`
          : `🎉 Đã hoàn thành ${filtered.length}/${filtered.length} câu — Đúng: ${correctCount}, Chưa đúng: ${wrongCount}.`;
      dom.completionBanner.appendChild(title);

      const btnRow = document.createElement('div');
      btnRow.style.display = 'flex';
      btnRow.style.gap = '8px';
      btnRow.style.flexWrap = 'wrap';

      if (wrongCount > 0) {
        const rwBtn = document.createElement('button');
        rwBtn.type = 'button';
        rwBtn.className = 'btn btn-primary btn-sm';
        rwBtn.textContent = `↻ Làm lại ${wrongCount} câu sai`;
        rwBtn.addEventListener('click', () => retryWrongQuestions(mode));
        btnRow.appendChild(rwBtn);
      }

      const raBtn = document.createElement('button');
      raBtn.type = 'button';
      raBtn.className = 'btn btn-secondary btn-sm';
      raBtn.textContent = '↺ Làm lại tất cả';
      raBtn.addEventListener('click', () => {
        for (const q of filtered) {
          delete state[mode].answers[q.id];
        }
        state[mode].currentIndex = 0;
        saveState(state);
        renderCurrentView();
      });
      btnRow.appendChild(raBtn);
      dom.completionBanner.appendChild(btnRow);
    }

    // Retry wrong questions
    if (dom.retryWrongBtn) {
      dom.retryWrongBtn.addEventListener('click', () => {
        retryWrongQuestions(state.activeMode);
      });
    }

    // Retry current single question
    if (dom.retryOneBtn) {
      dom.retryOneBtn.addEventListener('click', () => {
        const mode = state.activeMode;
        const filtered = getFilteredList(mode);
        const q = filtered[state[mode].currentIndex];
        if (!q) return;
        delete state[mode].answers[q.id];
        saveState(state);
        renderCurrentView();
      });
    }

    // Clear all localStorage cache across all 3 modes
    if (dom.clearCacheBtn) {
      dom.clearCacheBtn.addEventListener('click', () => {
        if (!window.confirm('Xóa toàn bộ cache câu đã làm ở cả 3 chế độ (Trắc nghiệm, Đúng/Sai, Trả lời ngắn)?')) {
          return;
        }
        window.localStorage.removeItem(STORAGE_KEY);
        const fresh = createDefaultState();
        fresh.activeMode = state.activeMode;
        state.mc = fresh.mc;
        state.tf = fresh.tf;
        state.sa = fresh.sa;
        populatePartFilter(state.activeMode);
        renderCurrentView();
      });
    }

    // Reset current mode
    if (dom.resetBtn) {
      dom.resetBtn.addEventListener('click', () => {
        const mode = state.activeMode;
        if (!window.confirm('Bạn có chắc muốn đặt lại toàn bộ tiến độ của phần này?')) {
          return;
        }
        state[mode] = createDefaultModeState();
        saveState(state);
        populatePartFilter(mode);
        renderCurrentView();
      });
    }

    // Formula steps toggle
    if (dom.toggleStepsBtn) {
      dom.toggleStepsBtn.addEventListener('click', () => {
        const isExpanded = dom.toggleStepsBtn.getAttribute('aria-expanded') === 'true';
        setStepsExpanded(!isExpanded);
      });
    }

    // Check button
    if (dom.checkBtn) {
      dom.checkBtn.addEventListener('click', () => {
        const mode = state.activeMode;
        const filtered = getFilteredList(mode);
        const q = filtered[state[mode].currentIndex];
        if (!q) return;
        const qType = isExamLikeMode(mode) ? q._examType : mode;

        if (qType === 'mc') {
          const saved = state[mode].answers[q.id];
          if (!saved || !saved.selected) {
            showFeedback('info', 'Chưa chọn đáp án', 'Vui lòng chọn một phương án A, B, C hoặc D.');
            return;
          }
          if (!saved.checked) {
            gradeMcQuestion(q, saved.selected);
          }
        } else if (qType === 'tf') {
          gradeTfQuestion(q);
        }
      });
    }

    // Prev / Next buttons
    if (dom.prevBtn) {
      dom.prevBtn.addEventListener('click', () => {
        const modeState = state[state.activeMode];
        if (modeState.currentIndex > 0) {
          modeState.currentIndex--;
          saveState(state);
          renderCurrentView();
        }
      });
    }

    if (dom.nextBtn) {
      dom.nextBtn.addEventListener('click', () => {
        const mode = state.activeMode;
        const filtered = getFilteredList(mode);
        const modeState = state[mode];
        if (modeState.currentIndex < filtered.length - 1) {
          modeState.currentIndex++;
          saveState(state);
          renderCurrentView();
        }
      });
    }

    // Keyboard navigation (ArrowLeft / ArrowRight when not in input/textarea/select, Escape for mobile drawer)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dom.navPanel && dom.navPanel.classList.contains('open')) {
        e.preventDefault();
        closeMobileNav(true);
        return;
      }
      const active = document.activeElement;
      if (active) {
        const tag = active.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable) {
          return;
        }
      }
      if (e.key === 'ArrowLeft') {
        if (dom.prevBtn && !dom.prevBtn.disabled) {
          e.preventDefault();
          dom.prevBtn.click();
        }
      } else if (e.key === 'ArrowRight') {
        if (dom.nextBtn && !dom.nextBtn.disabled) {
          e.preventDefault();
          dom.nextBtn.click();
        }
      }
    });

    // Mobile drawer handlers
    if (dom.navToggleBtn) {
      dom.navToggleBtn.addEventListener('click', openMobileNav);
    }
    if (dom.navCloseBtn) {
      dom.navCloseBtn.addEventListener('click', () => closeMobileNav(true));
    }
    if (dom.navBackdrop) {
      dom.navBackdrop.addEventListener('click', () => closeMobileNav());
    }
    if (window.matchMedia) {
      const desktopMedia = window.matchMedia('(min-width: 901px)');
      const handleDesktopChange = (e) => {
        if (e.matches) closeMobileNav();
      };
      if (typeof desktopMedia.addEventListener === 'function') {
        desktopMedia.addEventListener('change', handleDesktopChange);
      } else if (typeof desktopMedia.addListener === 'function') {
        desktopMedia.addListener(handleDesktopChange);
      }
    }

    // Initial render
    if (isExamLikeMode(state.activeMode)) {
      ensureExamInitialized(state.activeMode);
    }
    if (state.activeMode === 'timed' && state.timed.items.length > 0 && !state.timed.submitted && state.timed.remainingSec <= 0) {
      submitFullExam('timed');
    }
    updateTabBadges();
    populatePartFilter(state.activeMode);
    renderCurrentView();

    // Ensure KaTeX renders if auto-render finished loading slightly after DOMContentLoaded
    window.addEventListener('load', () => {
      renderMath(dom.qStem);
      renderMath(dom.qBody);
      renderMath(dom.formulaStepsContent);
      renderMath(dom.feedbackBox);
    });
  });
})();
