/* 4-Page A4 Paper Exam module for vatly12-quiz ("Đề thi thử" tab) */
(function () {
  'use strict';

  const TF_SCORE_TABLE = [0, 0.1, 0.25, 0.5, 1.0];
  const SUBJECT_CONFIG = {
    dialy: { label: 'Địa lí', duration: '45 phút', counts: { mc: 18, tf: 4, sa: 6 } },
    lichsu: { label: 'Lịch sử', duration: '45 phút', counts: { mc: 24, tf: 4, sa: 0 } },
    tienganh: { label: 'Tiếng Anh', duration: '50 phút', counts: { mc: 40, tf: 0, sa: 0 } },
  };

  const state = {
    root: null,
    subject: 'dialy',
    studentName: 'Thí sinh tự do',
    exam: null,
    answers: { mc: {}, tf: {}, sa: {} },
    submitted: false,
    result: null,
    wrongExpanded: false,
    secondsElapsed: 0,
    timerId: null,
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function roundScore(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function shuffleArray(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function loadPrevIds(subject) {
    try {
      const raw = window.localStorage.getItem(`paper_exam_prev_ids_${subject}`);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  function savePrevIds(subject, exam) {
    try {
      const ids = [
        ...(exam.mc || []).map((q) => q.id),
        ...(exam.tf || []).map((q) => q.id),
        ...(exam.sa || []).map((q) => q.id),
      ].filter(Boolean);
      window.localStorage.setItem(`paper_exam_prev_ids_${subject}`, JSON.stringify(ids));
    } catch {}
  }

  function loadSeenIds(subject) {
    try {
      const raw = window.localStorage.getItem(`paper_exam_seen_${subject}`);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  function saveSeenIds(subject, bank, exam, prevSeen) {
    try {
      const next = new Set(prevSeen || []);
      const addSection = (bankList, pickedList) => {
        const pickedIds = new Set((pickedList || []).map((q) => q.id));
        const remaining = (bankList || []).filter((q) => !next.has(q.id) && !pickedIds.has(q.id));
        if (remaining.length === 0) {
          for (const q of bankList || []) next.delete(q.id);
        }
        for (const id of pickedIds) next.add(id);
      };
      addSection(bank?.mc, exam?.mc);
      addSection(bank?.tf, exam?.tf);
      addSection(bank?.sa, exam?.sa);
      window.localStorage.setItem(`paper_exam_seen_${subject}`, JSON.stringify([...next]));
    } catch {}
  }

  function pickDiverseOrder(items) {
    const groups = new Map();
    for (const q of shuffleArray(items)) {
      const key = String(q.part || '__default__');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(q);
    }
    const keys = shuffleArray([...groups.keys()]);
    const ordered = [];
    let added = true;
    while (added) {
      added = false;
      for (const k of keys) {
        const arr = groups.get(k);
        if (arr && arr.length > 0) {
          ordered.push(arr.shift());
          added = true;
        }
      }
    }
    return ordered;
  }

  function pickWithMaxRepeat(items, targetCount, prevIds, maxRepeatRatio = 0.25, seenIds = new Set()) {
    if (targetCount <= 0 || items.length === 0) return [];
    const want = Math.min(targetCount, items.length);
    const unseen = pickDiverseOrder(items.filter((q) => !seenIds.has(q.id) && !prevIds.has(q.id)));
    if (unseen.length >= want) {
      return unseen.slice(0, want);
    }
    const freshNotPrev = pickDiverseOrder(items.filter((q) => seenIds.has(q.id) && !prevIds.has(q.id)));
    const fresh = unseen.concat(freshNotPrev);
    const recent = pickDiverseOrder(items.filter((q) => prevIds.has(q.id)));
    const maxRepeat = Math.floor(want * maxRepeatRatio);
    let picked = [];
    if (fresh.length >= want) {
      picked = fresh.slice(0, want);
    } else {
      const needRecent = Math.min(recent.length, want - fresh.length);
      const allowRecent = fresh.length + maxRepeat >= want ? needRecent : needRecent;
      picked = fresh.concat(recent.slice(0, allowRecent));
    }
    return shuffleArray(picked);
  }

  function getBank(subject) {
    const banks = window.SUBJECT_BANKS || {};
    const diagramsMap = window.DIAGRAMS_BY_SUBJECT || {};
    const globalDiagrams = window.QUIZ_DIAGRAMS || {};
    let data = banks[subject];
    if (!data) {
      if (subject === 'dialy') data = window.DIALY_DATA;
      else if (subject === 'lichsu') data = window.LICHSU_DATA;
      else if (subject === 'tienganh') data = window.TIENGANH_DATA;
    }
    let diagrams = diagramsMap[subject];
    if (!diagrams) {
      if (subject === 'dialy') diagrams = window.DIALY_DIAGRAMS || {};
      else if (subject === 'lichsu') diagrams = window.LICHSU_DIAGRAMS || {};
      else if (subject === 'tienganh') diagrams = window.TIENGANH_DIAGRAMS || {};
    }
    diagrams = diagrams || {};
    const attach = (q) => {
      const html = diagrams[q.id] || globalDiagrams[q.id] || '';
      return { ...q, passageHtml: typeof html === 'string' ? html : '' };
    };
    return {
      mc: Array.isArray(data?.mc) ? data.mc.map(attach) : [],
      tf: Array.isArray(data?.tf) ? data.tf.map(attach) : [],
      sa: Array.isArray(data?.sa) ? data.sa.map(attach) : [],
    };
  }

  function pickMcBlocksWithPassages(mcList, targetCount, prevIds, seenIds = new Set()) {
    if (targetCount <= 0 || mcList.length === 0) return [];
    const blockMap = new Map();
    const blocks = [];
    for (const q of mcList) {
      const pHtml = (q.passageHtml || '').trim();
      if (pHtml) {
        let blk = blockMap.get(pHtml);
        if (!blk) {
          blk = { passageHtml: pHtml, items: [] };
          blockMap.set(pHtml, blk);
          blocks.push(blk);
        }
        blk.items.push(q);
      } else {
        blocks.push({ passageHtml: '', items: [q] });
      }
    }

    const unseenBlocks = shuffleArray(blocks.filter((b) => b.items.every((q) => !seenIds.has(q.id) && !prevIds.has(q.id))));
    const freshBlocks = shuffleArray(blocks.filter((b) => b.items.some((q) => seenIds.has(q.id)) && b.items.every((q) => !prevIds.has(q.id))));
    const recentBlocks = shuffleArray(blocks.filter((b) => b.items.some((q) => prevIds.has(q.id))));
    const maxRepeatItems = Math.floor(targetCount * 0.25);
    const orderedBlocks = unseenBlocks.concat(freshBlocks).concat(recentBlocks);
    const chosenBlocks = [];
    let total = 0;
    let repeatedCount = 0;
    for (const blk of orderedBlocks) {
      const blkRepeat = blk.items.filter((q) => prevIds.has(q.id)).length;
      if (blkRepeat > 0 && repeatedCount + blkRepeat > maxRepeatItems && freshBlocks.length > 0) {
        continue;
      }
      if (total + blk.items.length <= targetCount) {
        chosenBlocks.push(blk);
        total += blk.items.length;
        repeatedCount += blkRepeat;
        if (total === targetCount) break;
      }
    }
    if (total < targetCount) {
      for (const blk of orderedBlocks) {
        if (chosenBlocks.includes(blk)) continue;
        const need = targetCount - total;
        chosenBlocks.push({ passageHtml: blk.passageHtml, items: blk.items.slice(0, need) });
        total += Math.min(need, blk.items.length);
        if (total >= targetCount) break;
      }
    }

    const result = [];
    let num = 1;
    chosenBlocks.forEach((blk, bIdx) => {
      const startNum = num;
      const endNum = num + blk.items.length - 1;
      const oldToNew = new Map();
      const staged = blk.items.map((q) => {
        const qNum = num++;
        const m = String(q.stem || '').match(/^\s*\((\d+)\)\s*(.*)$/);
        if (m) oldToNew.set(m[1], String(qNum));
        return { q, qNum, blankMatch: m };
      });

      let remappedPassage = blk.passageHtml;
      if (remappedPassage && oldToNew.size > 0) {
        remappedPassage = remappedPassage.replace(
          /(<strong>\s*)\((\d+)\)(\s*<\/strong>)/gi,
          (full, p1, n, p3) => (oldToNew.has(n) ? `${p1}(${oldToNew.get(n)})${p3}` : full)
        );
        remappedPassage = remappedPassage.replace(
          /\bfrom\s+\d+\s+to\s+\d+\b/gi,
          `from ${startNum} to ${endNum}`
        );
      }

      const groupId = blk.passageHtml ? `pg_${bIdx}` : '';
      for (const item of staged) {
        const stem = item.blankMatch
          ? `Chỗ trống (${item.qNum}) ${item.blankMatch[2] || '______'}`
          : item.q.stem;
        result.push({
          ...item.q,
          stem,
          number: item.qNum,
          passageGroupId: groupId,
          passageHtml: remappedPassage,
        });
      }
    });
    return result;
  }

  function shuffleMcOptions(q) {
    const opts = Array.isArray(q.options) ? q.options : [];
    if (opts.length < 2) return q;
    if (opts.some((o) => /\b(cả\s+[a-d]|tất cả\s+(các\s+)?(đáp án|phương án|ý)\s+trên)\b/i.test(o.text || ''))) {
      return q;
    }
    const letters = ['A', 'B', 'C', 'D'];
    const indices = shuffleArray(opts.map((_, i) => i));
    const oldToNew = {};
    const newOptions = indices.map((oldIdx, newIdx) => {
      const oldKey = String(opts[oldIdx].key || letters[oldIdx]).toUpperCase();
      const newKey = letters[newIdx] || oldKey;
      oldToNew[oldKey] = newKey;
      return { key: newKey, text: opts[oldIdx].text };
    });
    const newOptExp = {};
    if (q.optionExplanations && typeof q.optionExplanations === 'object') {
      for (const [k, v] of Object.entries(q.optionExplanations)) {
        newOptExp[oldToNew[String(k).toUpperCase()] || k] = v;
      }
    }
    const oldAns = String(q.answer || '').trim().toUpperCase();
    const newAns = oldToNew[oldAns] || oldAns;
    let newExp = String(q.explanation || '');
    if (newExp && oldAns && newAns !== oldAns) {
      newExp = newExp.replace(
        /(Đáp án(?:\s+đúng)?(?:\s+là)?\s*:?\s*)([A-D])(?![A-Za-zÀ-ỹ])/g,
        (_, prefix) => `${prefix}${newAns}`
      );
      newExp = newExp.replace(
        /(Chọn\s+)([A-D])(?![A-Za-zÀ-ỹ])/g,
        (_, prefix) => `${prefix}${newAns}`
      );
    }
    return { ...q, options: newOptions, answer: newAns, explanation: newExp, optionExplanations: newOptExp };
  }

  function shuffleTfStatements(q) {
    const stmts = Array.isArray(q.statements) ? q.statements : [];
    if (stmts.length < 2) return q;
    const keys = ['a', 'b', 'c', 'd'];
    const indices = shuffleArray(stmts.map((_, i) => i));
    const rawExps = Array.isArray(q.explanations) ? q.explanations : [];
    const newStmts = [];
    const newExps = [];
    indices.forEach((oldIdx, newIdx) => {
      const st = stmts[oldIdx];
      const nk = keys[newIdx] || st.key;
      newStmts.push({ ...st, key: nk });
      if (rawExps[oldIdx]) {
        const cleaned = String(rawExps[oldIdx]).replace(/^•?\s*[a-d]\)\s*/i, '');
        newExps.push(`• ${nk}) ${cleaned}`);
      }
    });
    return { ...q, statements: newStmts, explanations: newExps.length ? newExps : rawExps };
  }

  function normalizeSaText(raw) {
    return String(raw ?? '')
      .trim()
      .toLowerCase()
      .replace(/,/g, '.')
      .replace(/\s+/g, ' ');
  }

  function parseSaNumber(raw) {
    const s = normalizeSaText(raw).replace(/\s+/g, '');
    if (!/^[+-]?\d+(\.\d+)?$/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function isSaCorrect(userVal, q) {
    const normUser = normalizeSaText(userVal);
    if (!normUser) return false;
    const accepted = Array.isArray(q.accepted) && q.accepted.length
      ? q.accepted
      : [q.answer].filter((v) => v !== undefined && v !== null);
    for (const acc of accepted) {
      if (normUser === normalizeSaText(acc)) return true;
    }
    const uNum = parseSaNumber(userVal);
    if (uNum !== null) {
      const tol = Number(q.tolerance) > 0 ? Number(q.tolerance) : 0.01;
      for (const acc of accepted) {
        const aNum = parseSaNumber(acc);
        if (aNum !== null && Math.abs(uNum - aNum) <= tol) return true;
      }
    }
    return false;
  }

  function buildNewExam(subject) {
    const cfg = SUBJECT_CONFIG[subject] || SUBJECT_CONFIG.dialy;
    const bank = getBank(subject);
    const prevIds = loadPrevIds(subject);
    const seenIds = loadSeenIds(subject);
    const mc = pickMcBlocksWithPassages(bank.mc, Math.min(cfg.counts.mc, bank.mc.length), prevIds, seenIds).map(shuffleMcOptions);
    const tf = pickWithMaxRepeat(bank.tf, Math.min(cfg.counts.tf, bank.tf.length), prevIds, 0.25, seenIds).map((q, i) =>
      shuffleTfStatements({ ...q, number: i + 1 })
    );
    const sa = pickWithMaxRepeat(bank.sa, Math.min(cfg.counts.sa, bank.sa.length), prevIds, 0.25, seenIds).map((q, i) => ({
      ...q,
      number: i + 1,
    }));

    state.exam = {
      examId: `paper_${Date.now().toString(36).toUpperCase()}`,
      subject,
      subjectLabel: cfg.label,
      duration: cfg.duration,
      maxScore: roundScore(mc.length * 0.25 + tf.length * 1.0 + sa.length * 0.25),
      mc,
      tf,
      sa,
    };
    savePrevIds(subject, state.exam);
    saveSeenIds(subject, bank, state.exam, seenIds);
    state.answers = { mc: {}, tf: {}, sa: {} };
    state.submitted = false;
    state.result = null;
    state.wrongExpanded = false;
    state.secondsElapsed = 0;
  }

  function buildFourPagePlan(exam) {
    const pages = [[], [], [], []];
    const mc = exam.mc || [];
    const tf = exam.tf || [];
    const sa = exam.sa || [];

    if (exam.subject === 'dialy') {
      pages[0].push({ type: 'heading', part: 'I' });
      pages[0].push({ type: 'mc', items: mc.slice(0, 10) });
      pages[1].push({ type: 'mc', items: mc.slice(10) });
      if (tf.length) {
        pages[1].push({ type: 'heading', part: 'II' });
        pages[1].push({ type: 'tf', items: tf.slice(0, 2) });
      }
      if (tf.length > 2) pages[2].push({ type: 'tf', items: tf.slice(2) });
      if (sa.length) {
        pages[2].push({ type: 'heading', part: 'III' });
        pages[2].push({ type: 'sa', items: sa.slice(0, 2) });
      }
      if (sa.length > 2) pages[3].push({ type: 'sa', items: sa.slice(2) });
    } else if (exam.subject === 'lichsu') {
      pages[0].push({ type: 'heading', part: 'I' });
      pages[0].push({ type: 'mc', items: mc.slice(0, 10) });
      pages[1].push({ type: 'mc', items: mc.slice(10, 20) });
      pages[2].push({ type: 'mc', items: mc.slice(20) });
      if (tf.length) {
        pages[2].push({ type: 'heading', part: 'II' });
        pages[2].push({ type: 'tf', items: tf.slice(0, 2) });
      }
      if (tf.length > 2) pages[3].push({ type: 'tf', items: tf.slice(2) });
    } else {
      pages[0].push({ type: 'heading', part: 'I' });
      pages[0].push({ type: 'mc', items: mc.slice(0, 10) });
      pages[1].push({ type: 'mc', items: mc.slice(10, 20) });
      pages[2].push({ type: 'mc', items: mc.slice(20, 30) });
      pages[3].push({ type: 'mc', items: mc.slice(30) });
    }
    return pages;
  }

  function renderPartHeading(part) {
    if (part === 'I') {
      return `<h3 class="paper-part-heading">Phần I. Câu trắc nghiệm nhiều phương án lựa chọn</h3>
        <p class="paper-part-note">Thí sinh trả lời các câu hỏi sau. Mỗi câu hỏi thí sinh chỉ chọn một phương án (bấm để tô đỏ).</p>`;
    }
    if (part === 'II') {
      return `<h3 class="paper-part-heading">Phần II. Câu trắc nghiệm đúng sai</h3>
        <p class="paper-part-note">Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh tích ✓ vào cột Đúng hoặc Sai.</p>`;
    }
    return `<h3 class="paper-part-heading">Phần III. Câu trắc nghiệm trả lời ngắn</h3>
      <p class="paper-part-note">Thí sinh tự tính toán và điền kết quả vào ô vuông bên dưới mỗi câu.</p>`;
  }

  function renderDataTable(table) {
    if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows)) return '';
    const ths = table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
    const trs = table.rows
      .map((row) => `<tr>${row.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
      .join('');
    return `<table class="paper-data-table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
  }

  function gradeExam() {
    const exam = state.exam;
    if (!exam) return;
    let mcScore = 0;
    let tfScore = 0;
    let saScore = 0;
    let mcCorrect = 0;
    let tfFullCorrect = 0;
    let saCorrect = 0;
    const wrongItems = [];
    const graded = { mc: {}, tf: {}, sa: {} };

    for (const q of exam.mc) {
      const u = String(state.answers.mc[q.id] || '').toUpperCase();
      const k = String(q.answer || '').toUpperCase();
      const ok = Boolean(u && u === k);
      if (ok) {
        mcScore += 0.25;
        mcCorrect += 1;
      } else {
        wrongItems.push({
          part: 'Phần I',
          number: q.number,
          stem: q.stem,
          userAnswer: u || '(Bỏ trống)',
          correctAnswer: k,
          explanation: q.explanation || '',
        });
      }
      graded.mc[q.id] = { correct: ok, userAnswer: u, correctAnswer: k, explanation: q.explanation || '' };
    }

    for (const q of exam.tf) {
      const userMap = state.answers.tf[q.id] || {};
      const stmts = q.statements || [];
      let rightCnt = 0;
      const stResults = {};
      stmts.forEach((st) => {
        const uv = typeof userMap[st.key] === 'boolean' ? userMap[st.key] : null;
        const kv = Boolean(st.isTrue);
        const ok = uv !== null && uv === kv;
        if (ok) rightCnt += 1;
        stResults[st.key] = { user: uv, key: kv, correct: ok };
      });
      const sc = TF_SCORE_TABLE[Math.min(rightCnt, 4)] || 0;
      tfScore += sc;
      const fullOk = stmts.length > 0 && rightCnt === stmts.length;
      if (fullOk) tfFullCorrect += 1;
      else {
        const expText = Array.isArray(q.explanations) && q.explanations.length
          ? q.explanations.join('\n')
          : (q.explanation || '');
        wrongItems.push({
          part: 'Phần II',
          number: q.number,
          stem: q.stem,
          userAnswer: stmts.map((s) => `${s.key}:${stResults[s.key].user === true ? 'Đ' : stResults[s.key].user === false ? 'S' : '—'}`).join(', '),
          correctAnswer: stmts.map((s) => `${s.key}:${s.isTrue ? 'Đ' : 'S'}`).join(', '),
          explanation: expText,
        });
      }
      graded.tf[q.id] = {
        correct: fullOk,
        score: sc,
        stResults,
        explanation: Array.isArray(q.explanations) && q.explanations.length ? q.explanations.join('\n') : (q.explanation || ''),
      };
    }

    for (const q of exam.sa) {
      const u = String(state.answers.sa[q.id] || '').trim();
      const ok = isSaCorrect(u, q);
      const ansDisplay = String(q.answer ?? (Array.isArray(q.accepted) ? q.accepted[0] : '') ?? '');
      if (ok) {
        saScore += 0.25;
        saCorrect += 1;
      } else {
        wrongItems.push({
          part: 'Phần III',
          number: q.number,
          stem: q.stem,
          userAnswer: u || '(Bỏ trống)',
          correctAnswer: ansDisplay,
          explanation: q.explanation || q.solution || '',
        });
      }
      graded.sa[q.id] = { correct: ok, userAnswer: u, correctAnswer: ansDisplay, explanation: q.explanation || q.solution || '' };
    }

    state.submitted = true;
    state.wrongExpanded = false; // Thu gọn mặc định theo yêu cầu, bấm để hiện full
    state.result = {
      totalScore: roundScore(mcScore + tfScore + saScore),
      maxScore: exam.maxScore,
      mcScore: roundScore(mcScore),
      tfScore: roundScore(tfScore),
      saScore: roundScore(saScore),
      mcCorrect,
      mcTotal: exam.mc.length,
      tfFullCorrect,
      tfTotal: exam.tf.length,
      saCorrect,
      saTotal: exam.sa.length,
      wrongItems,
      graded,
    };
    stopTimer();
    render();
  }

  function countAnswered() {
    if (!state.exam) return { done: 0, total: 0 };
    const mcDone = state.exam.mc.filter((q) => Boolean(state.answers.mc[q.id])).length;
    const tfDone = state.exam.tf.filter((q) => {
      const m = state.answers.tf[q.id] || {};
      return (q.statements || []).every((s) => typeof m[s.key] === 'boolean');
    }).length;
    const saDone = state.exam.sa.filter((q) => String(state.answers.sa[q.id] || '').trim() !== '').length;
    return {
      done: mcDone + tfDone + saDone,
      total: state.exam.mc.length + state.exam.tf.length + state.exam.sa.length,
    };
  }

  function startTimer() {
    stopTimer();
    state.timerId = window.setInterval(() => {
      state.secondsElapsed += 1;
      const el = state.root && state.root.querySelector('#paper-timer-text');
      if (el) {
        const mm = String(Math.floor(state.secondsElapsed / 60)).padStart(2, '0');
        const ss = String(state.secondsElapsed % 60).padStart(2, '0');
        el.textContent = `${mm}:${ss}`;
      }
    }, 1000);
  }

  function stopTimer() {
    if (state.timerId) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function downloadResultJson() {
    if (!state.exam || !state.result) return;
    const payload = {
      examId: state.exam.examId,
      subject: state.exam.subject,
      studentName: state.studentName,
      submittedAt: new Date().toISOString(),
      totalScore: state.result.totalScore,
      maxScore: state.result.maxScore,
      answers: state.answers,
      wrongItems: state.result.wrongItems,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.exam.examId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function render() {
    if (!state.root || !state.exam) return;
    const exam = state.exam;
    const prog = countAnswered();
    const mm = String(Math.floor(state.secondsElapsed / 60)).padStart(2, '0');
    const ss = String(state.secondsElapsed % 60).padStart(2, '0');

    let resultHtml = '';
    if (state.submitted && state.result) {
      const r = state.result;
      const wrongCnt = r.wrongItems.length;
      const listCls = state.wrongExpanded ? 'paper-wrong-list' : 'paper-wrong-list is-collapsed';
      const toggleLabel = state.wrongExpanded
        ? `Thu gọn danh sách câu sai (${wrongCnt})`
        : `Xem full câu sai & lời giải (${wrongCnt} câu)`;
      const wrongHtml = wrongCnt === 0
        ? '<p class="paper-wrong-explain">Xuất sắc! Bạn không sai câu nào.</p>'
        : r.wrongItems
            .map(
              (item) => `
              <div class="paper-wrong-item">
                <div class="paper-wrong-head">${escapeHtml(item.part)} — Câu ${item.number}</div>
                <div class="paper-wrong-meta">
                  <span class="paper-ans-user">Bạn chọn/điền: ${escapeHtml(item.userAnswer)}</span>
                  <span class="paper-ans-key">Đáp án đúng: ${escapeHtml(item.correctAnswer)}</span>
                </div>
                ${item.explanation ? `<p class="paper-wrong-explain">${escapeHtml(item.explanation)}</p>` : ''}
              </div>`
            )
            .join('');

      resultHtml = `
        <section class="paper-result-panel" id="paper-result-panel">
          <div class="paper-result-header">
            <div>
              <h2 class="paper-result-title">Kết quả bài thi giấy A4 — ${escapeHtml(exam.subjectLabel)} (${escapeHtml(state.studentName)})</h2>
              <p class="paper-result-sub">Mã đề: ${escapeHtml(exam.examId)} · Đúng/sai đã được đánh dấu trực tiếp trên 4 trang giấy bên dưới.</p>
            </div>
            <div class="paper-total-score-box">${r.totalScore.toFixed(2)} / ${r.maxScore} đ</div>
          </div>
          <div class="paper-score-breakdown">
            <div class="paper-score-pill"><strong>Phần I (TN):</strong> ${r.mcCorrect}/${r.mcTotal} câu (${r.mcScore.toFixed(2)}đ)</div>
            <div class="paper-score-pill"><strong>Phần II (Đ/S):</strong> ${r.tfFullCorrect}/${r.tfTotal} câu trọn (${r.tfScore.toFixed(2)}đ)</div>
            <div class="paper-score-pill"><strong>Phần III (TLN):</strong> ${r.saCorrect}/${r.saTotal} câu (${r.saScore.toFixed(2)}đ)</div>
          </div>
          <div class="paper-result-actions">
            <button type="button" class="paper-btn" id="paper-toggle-wrong-btn">${toggleLabel}</button>
            <button type="button" class="paper-btn" id="paper-download-json-btn">Tải file bài làm (.json)</button>
          </div>
          <div class="${listCls}" id="paper-wrong-list">${wrongHtml}</div>
        </section>`;
    }

    const pages = buildFourPagePlan(exam);
    let lastPassageKey = '';

    const sheetsHtml = pages
      .map((blocks, pIdx) => {
        const bannerHtml =
          pIdx === 0
            ? `<div class="a4-header-banner">
                <div class="a4-banner-top">
                  <span>TRƯỜNG THPT — BỘ ĐỀ ÔN TẬP</span>
                  <span>Môn: ${escapeHtml(exam.subjectLabel)} · Thời gian: ${escapeHtml(exam.duration)}</span>
                </div>
                <div class="a4-banner-title">ĐỀ CƯƠNG ÔN TẬP CUỐI KÌ I – BẢN THI THỬ GIẤY (4 TRANG A4)</div>
                <div class="a4-banner-meta">
                  <span>Họ và tên thí sinh: <strong>${escapeHtml(state.studentName)}</strong></span>
                  <span>Mã đề: <strong>${escapeHtml(exam.examId)}</strong></span>
                </div>
              </div>`
            : '';

        const bodyHtml = blocks
          .map((blk) => {
            if (blk.type === 'heading') return renderPartHeading(blk.part);
            if (blk.type === 'mc') {
              return blk.items
                .map((q) => {
                  let passageBlock = '';
                  const pKey = q.passageGroupId || (q.passageHtml ? q.passageHtml.slice(0, 60) : '');
                  if (q.passageHtml && pKey && pKey !== lastPassageKey) {
                    lastPassageKey = pKey;
                    passageBlock = `<div class="paper-passage-box">${q.passageHtml}</div>`;
                  }
                  const sel = state.answers.mc[q.id] || '';
                  const gr = state.result?.graded?.mc?.[q.id];
                  const optsHtml = (q.options || [])
                    .map((opt) => {
                      let cls = 'paper-mc-option';
                      if (!state.submitted && sel === opt.key) cls += ' is-selected';
                      if (gr) {
                        if (opt.key === gr.correctAnswer) cls += gr.correct ? ' is-correct' : ' is-answer-key';
                        else if (opt.key === gr.userAnswer && !gr.correct) cls += ' is-wrong';
                      }
                      return `<button type="button" class="${cls}" data-mc-qid="${escapeHtml(q.id)}" data-key="${escapeHtml(opt.key)}" ${state.submitted ? 'disabled' : ''}>
                        <span>${escapeHtml(opt.key)}.</span><span>${escapeHtml(opt.text)}</span>
                      </button>`;
                    })
                    .join('');
                  const expHtml = gr && !gr.correct && gr.explanation
                    ? `<div class="paper-inline-explain">Đáp án đúng: ${escapeHtml(gr.correctAnswer)}\n${escapeHtml(gr.explanation)}</div>`
                    : '';
                  return `${passageBlock}
                    <div class="paper-mc-question">
                      <p class="paper-q-stem"><span class="paper-q-num">Câu ${q.number}:</span> ${escapeHtml(q.stem)}</p>
                      <div class="paper-mc-grid">${optsHtml}</div>
                      ${expHtml}
                    </div>`;
                })
                .join('');
            }
            if (blk.type === 'tf') {
              return blk.items
                .map((q) => {
                  const userMap = state.answers.tf[q.id] || {};
                  const gr = state.result?.graded?.tf?.[q.id];
                  const rows = (q.statements || [])
                    .map((st) => {
                      const val = userMap[st.key];
                      const sr = gr?.stResults?.[st.key];
                      let tCls = 'paper-tf-cell' + (val === true ? ' is-checked' : '');
                      let fCls = 'paper-tf-cell' + (val === false ? ' is-checked' : '');
                      if (sr) {
                        if (sr.user === true) tCls += sr.correct ? ' is-correct-choice' : ' is-wrong-choice';
                        if (sr.user === false) fCls += sr.correct ? ' is-correct-choice' : ' is-wrong-choice';
                        if (!sr.correct) {
                          if (sr.key === true) tCls += ' is-missed-key';
                          else fCls += ' is-missed-key';
                        }
                      }
                      return `<tr>
                        <td><strong>${escapeHtml(st.key)})</strong> ${escapeHtml(st.text)}</td>
                        <td class="${tCls}" data-tf-qid="${escapeHtml(q.id)}" data-st-key="${escapeHtml(st.key)}" data-val="true"><span class="paper-tf-mark">✓</span></td>
                        <td class="${fCls}" data-tf-qid="${escapeHtml(q.id)}" data-st-key="${escapeHtml(st.key)}" data-val="false"><span class="paper-tf-mark">✓</span></td>
                      </tr>`;
                    })
                    .join('');
                  const expHtml = gr && !gr.correct && gr.explanation
                    ? `<div class="paper-inline-explain">${escapeHtml(gr.explanation)}</div>`
                    : '';
                  const tfDataHtml = q.passageHtml ? `<div class="paper-diagram-wrap">${q.passageHtml}</div>` : '';
                  return `<div class="paper-tf-question">
                    <p class="paper-q-stem"><span class="paper-q-num">Câu ${q.number}:</span> ${escapeHtml(q.stem)}</p>
                    ${tfDataHtml}
                    <table class="paper-tf-table">
                      <thead><tr><th>Nội dung phát biểu</th><th>Đúng</th><th>Sai</th></tr></thead>
                      <tbody>${rows}</tbody>
                    </table>
                    ${expHtml}
                  </div>`;
                })
                .join('');
            }
            if (blk.type === 'sa') {
              return blk.items
                .map((q) => {
                  const val = state.answers.sa[q.id] || '';
                  const gr = state.result?.graded?.sa?.[q.id];
                  const inCls = 'paper-sa-input' + (gr ? (gr.correct ? ' is-correct' : ' is-wrong') : '');
                  const badge = gr
                    ? `<span class="paper-sa-key-badge">${gr.correct ? '✓ Chính xác' : `Đáp án đúng: ${escapeHtml(gr.correctAnswer)}`}</span>`
                    : '';
                  const expHtml = gr && !gr.correct && gr.explanation
                    ? `<div class="paper-inline-explain">${escapeHtml(gr.explanation)}</div>`
                    : '';
                  const saDataHtml = q.passageHtml ? `<div class="paper-diagram-wrap">${q.passageHtml}</div>` : '';
                  return `<div class="paper-sa-question">
                    <p class="paper-q-stem"><span class="paper-q-num">Câu ${q.number}:</span> ${escapeHtml(q.stem)}</p>
                    ${renderDataTable(q.table)}${saDataHtml}
                    <div class="paper-sa-box-wrap">
                      <span class="paper-sa-label">Đáp án:</span>
                      <input type="text" class="${inCls}" data-sa-qid="${escapeHtml(q.id)}" value="${escapeHtml(val)}" placeholder="Điền số..." ${state.submitted ? 'disabled' : ''} />
                      ${badge}
                    </div>
                    ${expHtml}
                  </div>`;
                })
                .join('');
            }
            return '';
          })
          .join('');

        const endMark = pIdx === 3
          ? `<div class="paper-end-mark">------- HẾT -------</div>
             ${!state.submitted ? `<div class="paper-bottom-submit-bar">
               <span class="paper-bottom-submit-note">Bạn có thể nộp bài ngay bất cứ lúc nào (hệ thống sẽ chấm các câu đã làm).</span>
               <button type="button" class="paper-btn paper-btn-primary" id="paper-bottom-submit-btn">Nộp bài ngay (${prog.done}/${prog.total})</button>
             </div>` : ''}`
          : '';
        return `<article class="a4-sheet" id="paper-a4-${pIdx + 1}">
          <div>
            ${bannerHtml}
            <div class="a4-page-body">${bodyHtml}</div>
            ${endMark}
          </div>
          <div class="a4-page-footer">Trang ${pIdx + 1} / 4 — Đề thi thử giấy A4 (${escapeHtml(exam.subjectLabel)})</div>
        </article>`;
      })
      .join('');

    state.root.innerHTML = `
      <div class="paper-topbar">
        <div class="paper-topbar-left">
          <button type="button" id="paper-back-practice-btn" class="paper-btn paper-btn-back">← Ôn tập</button>
          <span class="paper-badge">📄 Đề thi thử giấy (4 trang A4)</span>
          <span class="paper-badge">⏱ <span id="paper-timer-text">${mm}:${ss}</span></span>
          <span class="paper-badge">Đã làm: <strong id="paper-prog-text">${prog.done} / ${prog.total}</strong></span>
        </div>
        <div class="paper-topbar-right">
          <button type="button" class="paper-btn" id="paper-new-btn">🔄 Tạo đề A4 mới</button>
          <button type="button" class="paper-btn paper-btn-primary" id="paper-submit-btn" ${state.submitted ? 'disabled' : ''}>${state.submitted ? 'Đã nộp bài' : 'Nộp bài & Chấm điểm'}</button>
        </div>
      </div>
      ${resultHtml}
      <div class="paper-sheets-stack">${sheetsHtml}</div>
    `;

    bindEvents();
  }

  function bindEvents() {
    if (!state.root) return;
    const backBtn = state.root.querySelector('#paper-back-practice-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (typeof window.QUIZ_SWITCH_MODE === 'function') {
          window.QUIZ_SWITCH_MODE('mc');
        } else {
          document.getElementById('tab-mc')?.click();
        }
      });
    }
    const newBtn = state.root.querySelector('#paper-new-btn');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        buildNewExam(state.subject);
        startTimer();
        render();
      });
    }
    const submitBtn = state.root.querySelector('#paper-submit-btn');
    if (submitBtn) {
      submitBtn.addEventListener('click', gradeExam);
    }
    const bottomSubmitBtn = state.root.querySelector('#paper-bottom-submit-btn');
    if (bottomSubmitBtn) {
      bottomSubmitBtn.addEventListener('click', () => {
        gradeExam();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    const toggleWrongBtn = state.root.querySelector('#paper-toggle-wrong-btn');
    if (toggleWrongBtn) {
      toggleWrongBtn.addEventListener('click', () => {
        state.wrongExpanded = !state.wrongExpanded;
        const listEl = state.root.querySelector('#paper-wrong-list');
        if (listEl) listEl.classList.toggle('is-collapsed', !state.wrongExpanded);
        const cnt = state.result?.wrongItems?.length || 0;
        toggleWrongBtn.textContent = state.wrongExpanded
          ? `Thu gọn danh sách câu sai (${cnt})`
          : `Xem full câu sai & lời giải (${cnt} câu)`;
      });
    }
    const dlBtn = state.root.querySelector('#paper-download-json-btn');
    if (dlBtn) dlBtn.addEventListener('click', downloadResultJson);

    state.root.querySelectorAll('[data-mc-qid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.submitted) return;
        const qid = btn.getAttribute('data-mc-qid');
        const key = btn.getAttribute('data-key');
        state.answers.mc[qid] = key;
        state.root.querySelectorAll(`[data-mc-qid="${CSS.escape(qid)}"]`).forEach((b) => {
          b.classList.toggle('is-selected', b.getAttribute('data-key') === key);
        });
        updateProgressLabel();
      });
    });

    state.root.querySelectorAll('[data-tf-qid]').forEach((cell) => {
      cell.addEventListener('click', () => {
        if (state.submitted) return;
        const qid = cell.getAttribute('data-tf-qid');
        const stKey = cell.getAttribute('data-st-key');
        const val = cell.getAttribute('data-val') === 'true';
        if (!state.answers.tf[qid]) state.answers.tf[qid] = {};
        state.answers.tf[qid][stKey] = val;
        state.root
          .querySelectorAll(`[data-tf-qid="${CSS.escape(qid)}"][data-st-key="${CSS.escape(stKey)}"]`)
          .forEach((c) => {
            c.classList.toggle('is-checked', (c.getAttribute('data-val') === 'true') === val);
          });
        updateProgressLabel();
      });
    });

    state.root.querySelectorAll('[data-sa-qid]').forEach((inp) => {
      inp.addEventListener('input', () => {
        if (state.submitted) return;
        const qid = inp.getAttribute('data-sa-qid');
        state.answers.sa[qid] = inp.value;
        updateProgressLabel();
      });
    });
  }

  function updateProgressLabel() {
    const p = countAnswered();
    const el = state.root && state.root.querySelector('#paper-prog-text');
    if (el) el.textContent = `${p.done} / ${p.total}`;
    const bEl = state.root && state.root.querySelector('#paper-bottom-submit-btn');
    if (bEl) bEl.textContent = `Nộp bài ngay (${p.done}/${p.total})`;
  }

  window.PAPER_EXAM = {
    mount(rootEl, subject, studentName) {
      state.root = rootEl;
      state.studentName = studentName || 'Thí sinh tự do';
      if (!state.exam || state.subject !== subject) {
        state.subject = subject || 'dialy';
        buildNewExam(state.subject);
      }
      if (!state.submitted) startTimer();
      render();
    },
    unmount() {
      stopTimer();
    },
  };
})();
