(() => {
  'use strict';

  function getActiveSubject() {
    return (typeof window.ACTIVE_SUBJECT === 'string' && window.ACTIVE_SUBJECT) || 'tienganh';
  }

  function getQuizStateKey() {
    const sub = getActiveSubject();
    return sub === 'vatly' ? QUIZ_STATE_KEY : `hcung_hk1_quiz_state_${sub}`;
  }

  let selectedLoginSubject = getActiveSubject();
  let pendingEvents = [];

  function queueEvent(action, detail) {
    pendingEvents.push({ action, detail: String(detail || '').slice(0, 160) });
    if (pendingEvents.length > 20) {
      pendingEvents = pendingEvents.slice(-20);
    }
  }
  const QUIZ_STATE_KEY = 'vatly12_hk1_quiz_state_v1';
  const AUTH_SESSION_KEY = 'vatly12_auth_session_v1';
  const DEVICE_UID_KEY = 'vatly12_device_uid_v1';
  const HEARTBEAT_MS = 10000;

  // Auto-detect backend URL: same origin for local dev/LAN, Render backend for GitHub Pages / public static hosts
  const DEFAULT_PUBLIC_API_BASE = 'https://sh12-license-server.onrender.com';
  const API_BASE = (() => {
    if (typeof window.QUIZ_API_BASE === 'string' && window.QUIZ_API_BASE.trim()) {
      return window.QUIZ_API_BASE.replace(/\/+$/, '');
    }
    const h = location.hostname || '';
    if (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      /^192\.168\./.test(h) ||
      /^10\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
    ) {
      return location.origin;
    }
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      return DEFAULT_PUBLIC_API_BASE;
    }
    return 'http://localhost:8787';
  })();

  let heartbeatTimer = null;
  let syncDebounceTimer = null;
  let countdownTimer = null;
  let clientPublicIp = '';
  let cachedDeviceId = '';
  let inMemorySession = null;
  let fbDetectResult = { status: 'not_detected', detail: 'Trình duyệt thường (không mở từ FB)' };

  function getOrCreateDeviceId() {
    try {
      let id = localStorage.getItem(DEVICE_UID_KEY);
      if (id && id.length >= 8) {
        cachedDeviceId = id;
        return id;
      }
      if (cachedDeviceId && cachedDeviceId.length >= 8) return cachedDeviceId;
      const rand = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      id = 'dev_' + rand.slice(0, 14);
      cachedDeviceId = id;
      localStorage.setItem(DEVICE_UID_KEY, id);
      return id;
    } catch {
      if (!cachedDeviceId || cachedDeviceId.length < 8) {
        cachedDeviceId = 'dev_' + Math.random().toString(36).slice(2, 14);
      }
      return cachedDeviceId;
    }
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      if (!raw) {
        inMemorySession = null;
        return null;
      }
      const parsed = JSON.parse(raw);
      inMemorySession = parsed;
      return parsed;
    } catch {
      return inMemorySession;
    }
  }

  function saveSession(session) {
    inMemorySession = session || null;
    try {
      if (session) {
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(AUTH_SESSION_KEY);
      }
    } catch { }
  }

  function getWebGLGpu() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) return '';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (!ext) return String(gl.getParameter(gl.RENDERER) || '');
      return String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || gl.getParameter(gl.RENDERER) || '');
    } catch {
      return '';
    }
  }

  function guessAppleModel(ua, w, h, dpr) {
    if (!/iPhone|iPad/i.test(ua)) return '';
    const key = `${Math.min(w, h)}x${Math.max(w, h)}@${dpr}`;
    const map = {
      '375x667@2': 'iPhone SE / 6s / 7 / 8',
      '414x736@3': 'iPhone 6s+/7+/8+',
      '375x812@3': 'iPhone X / XS / 11 Pro / 12 mini / 13 mini',
      '414x896@2': 'iPhone XR / 11',
      '414x896@3': 'iPhone XS Max / 11 Pro Max',
      '390x844@3': 'iPhone 12 / 13 / 14 / 16e',
      '428x926@3': 'iPhone 12 Pro Max / 13 Pro Max / 14 Plus',
      '393x852@3': 'iPhone 14 Pro / 15 / 15 Pro / 16',
      '430x932@3': 'iPhone 14 Pro Max / 15 Plus / 15 Pro Max / 16 Plus',
      '402x874@3': 'iPhone 16 Pro',
      '440x956@3': 'iPhone 16 Pro Max',
    };
    return map[key] || (/iPad/i.test(ua) ? 'iPad' : 'iPhone');
  }

  async function detectDeviceInfo() {
    const ua = navigator.userAgent || '';
    let platform = 'PC';
    if (/iPhone/i.test(ua)) platform = 'iPhone';
    else if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) platform = 'iPad';
    else if (/Android/i.test(ua)) platform = 'Android';

    let os = 'Unknown OS';
    if (/Windows NT 10\.0/i.test(ua)) os = 'Windows 10/11';
    else if (/Windows NT/i.test(ua)) os = 'Windows';
    else if (/iPhone OS ([\d_]+)/i.test(ua)) os = 'iOS ' + RegExp.$1.replace(/_/g, '.');
    else if (/CPU OS ([\d_]+)/i.test(ua)) os = 'iPadOS ' + RegExp.$1.replace(/_/g, '.');
    else if (/Android ([\d.]+)/i.test(ua)) os = 'Android ' + RegExp.$1;
    else if (/Mac OS X ([\d_]+)/i.test(ua)) os = 'macOS ' + RegExp.$1.replace(/_/g, '.');
    else if (/Linux/i.test(ua)) os = 'Linux';

    let browser = 'Unknown';
    if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i.test(ua)) browser = 'Facebook In-App';
    else if (/MessengerForiOS|Orca-Android/i.test(ua)) browser = 'Messenger In-App';
    else if (/Zalo/i.test(ua)) browser = 'Zalo In-App';
    else if (/Instagram/i.test(ua)) browser = 'Instagram In-App';
    else if (/BytedanceWebview|TikTok/i.test(ua)) browser = 'TikTok In-App';
    else if (/EdgA|EdgiOS|Edg\//i.test(ua)) browser = 'Edge';
    else if (/CriOS|Chrome\//i.test(ua)) browser = 'Chrome';
    else if (/FxiOS|Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Safari\//i.test(ua)) browser = 'Safari';

    let deviceModel = guessAppleModel(ua, window.screen.width, window.screen.height, window.devicePixelRatio || 1);
    if (!deviceModel) {
      const androidModelMatch = ua.match(/Android [^;]+;\s*([^;)]+)/i);
      if (androidModelMatch && androidModelMatch[1] && androidModelMatch[1].trim() !== 'K') {
        deviceModel = androidModelMatch[1].trim();
      } else if (/Windows/i.test(ua)) {
        deviceModel = 'Windows PC';
      } else if (/Macintosh/i.test(ua)) {
        deviceModel = 'Mac';
      }
    }

    // High-entropy Client Hints on Android Chrome (gets real model even when UA is frozen as "Android 10; K")
    if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
      try {
        const he = await navigator.userAgentData.getHighEntropyValues(['model', 'platformVersion']);
        if (he.model) deviceModel = he.model;
        if (platform === 'Android' && he.platformVersion) os = `Android ${he.platformVersion}`;
      } catch { }
    }

    const screenStr = `${window.screen.width}x${window.screen.height} (@${window.devicePixelRatio || 1}x)`;
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const gpu = getWebGLGpu();
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const network = conn ? `${conn.effectiveType || ''} ${conn.downlink ? conn.downlink + 'Mbps' : ''}`.trim() : '';

    return {
      deviceId: getOrCreateDeviceId(),
      platform,
      deviceModel,
      os,
      browser,
      screen: screenStr,
      cores: Number(navigator.hardwareConcurrency) || 0,
      memory: Number(navigator.deviceMemory) || 0,
      timezone,
      gpu,
      network,
      ua,
    };
  }

  async function detectFacebookApp() {
    const ua = navigator.userAgent || '';
    const ref = document.referrer || '';

    if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i.test(ua)) {
      fbDetectResult = {
        status: 'in_app_browser',
        detail: 'Đang mở trực tiếp trong App Facebook',
      };
      return fbDetectResult;
    }
    if (/MessengerForiOS|Orca-Android/i.test(ua)) {
      fbDetectResult = {
        status: 'in_app_browser',
        detail: 'Đang mở trực tiếp trong App Messenger',
      };
      return fbDetectResult;
    }
    if (/(^|\.)(facebook\.com|fb\.com|messenger\.com)$/i.test((() => { try { return new URL(ref).hostname; } catch { return ''; } })())) {
      fbDetectResult = {
        status: 'from_fb_referrer',
        detail: `Mở từ liên kết Facebook (${ref.slice(0, 60)})`,
      };
      return fbDetectResult;
    }
    if (typeof navigator.getInstalledRelatedApps === 'function') {
      try {
        const apps = await navigator.getInstalledRelatedApps();
        if (Array.isArray(apps) && apps.length > 0) {
          const fb = apps.find((a) => /facebook|katana|orca|messenger/i.test(String(a.id || a.url || '')));
          if (fb) {
            fbDetectResult = {
              status: 'detected_related_app',
              detail: `Phát hiện app: ${fb.id || fb.url}`,
            };
            return fbDetectResult;
          }
        }
      } catch { }
    }

    fbDetectResult = {
      status: 'not_detected',
      detail: 'Trình duyệt thường (OS sandbox không cho liệt kê app)',
    };
    return fbDetectResult;
  }

  // Optional active URI probe when user explicitly clicks the FB probe button
  function probeFacebookUriScheme() {
    return new Promise((resolve) => {
      let resolved = false;
      const finish = (found, detail) => {
        if (resolved) return;
        resolved = true;
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('blur', onBlur);
        if (found) {
          fbDetectResult = { status: 'uri_scheme_opened', detail };
        }
        resolve(fbDetectResult);
      };

      const onVis = () => {
        if (document.hidden) finish(true, 'Đã kích hoạt được app Facebook (fb://)');
      };
      const onBlur = () => {
        finish(true, 'Thiết bị phản hồi giao thức fb:// (có app Facebook)');
      };

      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('blur', onBlur);

      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = 'fb://';
      document.body.appendChild(iframe);
      setTimeout(() => {
        iframe.remove();
        finish(false, fbDetectResult.detail);
      }, 1200);
    });
  }

  async function fetchPublicIp() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch('https://api.ipify.org?format=json', { signal: controller.signal });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.ip === 'string') {
          clientPublicIp = data.ip;
        }
      }
    } catch { } finally {
      clearTimeout(timer);
    }
  }

  function readQuizProgress() {
    try {
      const raw = localStorage.getItem(getQuizStateKey());
      if (!raw) return null;
      const st = JSON.parse(raw);
      const activeMode = st.activeMode || 'mc';
      const modeState = st[activeMode] || {};
      const currentQuestion = (Number(modeState.currentIndex) || 0) + 1;

      const mcAns = st.mc?.answers || {};
      const tfAns = st.tf?.answers || {};
      const saAns = st.sa?.answers || {};

      let mcCorrect = 0;
      let mcAnswered = 0;
      let tfCorrect = 0;
      let tfAnswered = 0;
      let saCorrect = 0;
      let saAnswered = 0;

      if (window.QUIZ_DATA) {
        const mcList = window.QUIZ_DATA.mc || [];
        for (const q of mcList) {
          const a = mcAns[q.id];
          if (a && (a.checked || a.selected)) mcAnswered++;
          if (a && a.checked && a.selected === q.answer) mcCorrect++;
        }
        const tfList = window.QUIZ_DATA.tf || [];
        for (const q of tfList) {
          const a = tfAns[q.id];
          const hasSel = Boolean(a && a.selections && Object.keys(a.selections).length > 0);
          if (a && (a.checked || hasSel)) tfAnswered++;
          if (
            a &&
            a.checked &&
            Array.isArray(q.statements) &&
            q.statements.length > 0 &&
            q.statements.every((s) => a.selections && a.selections[s.key] === s.isTrue)
          ) {
            tfCorrect++;
          }
        }
        const saList = window.QUIZ_DATA.sa || [];
        for (const q of saList) {
          const a = saAns[q.id];
          if (a && (a.done || (typeof a.note === 'string' && a.note.trim()))) saAnswered++;
          if (a && a.done) saCorrect++;
        }
      }

      return {
        currentMode: activeMode,
        currentQuestion,
        stats: {
          mcCorrect,
          mcAnswered,
          tfCorrect,
          tfAnswered,
          saCorrect,
          saAnswered,
          examScore: typeof st.exam?.lastScore === 'number' ? st.exam.lastScore : null,
          examSubmitted: Boolean(st.exam?.submitted),
        },
      };
    } catch {
      return null;
    }
  }

  async function apiPost(path, payload) {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  async function apiGet(path) {
    const res = await fetch(`${API_BASE}${path}`);
    return res.json();
  }

  // DOM helpers
  function $(id) {
    return document.getElementById(id);
  }

  const INVALID_NAME_MESSAGE =
    'Vui lòng nhập tên thật hợp lệ từ 2 ký tự trở lên (ví dụ: Vy, Vân, Cường, Nguyễn Văn Khoa).';

  const DUMMY_NAME_TOKENS = new Set([
    'ab', 'ac', 'ad', 'ae', 'ax', 'az', 'bc', 'cd', 'de', 'ef', 'xy', 'xz', 'zz',
    'abc', 'abcd', 'abcde', 'abcdef', 'bcd', 'cde', 'def', 'xyz',
    'qwe', 'qwer', 'qwerty', 'asd', 'asdf', 'zxc', 'zxcv',
    'lol', 'wtf', 'idk', 'bot', 'dev', 'vip', 'pro', 'dm', 'cl', 'vl',
    'test', 'tester', 'admin', 'user', 'guest', 'demo', 'fake',
    'null', 'none', 'name', 'ten', 'khach',
    'hehe', 'hihi', 'haha', 'aaaa', 'bbbb', 'xxxx',
  ]);

  const VIETNAMESE_VOWEL_RE =
    /[aeiouyàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹ]/i;
  const REPEATED_CHAR_RE = /(.)\1{2,}/iu;
  const CONSONANT_CLUSTER_RE = /[bcdfghjklmnpqrstvwxz]{4,}/i;

  function stripVietnameseDiacritics(str) {
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D');
  }

  function validateDisplayName(rawName) {
    const name = String(rawName || '').trim().replace(/\s+/g, ' ');
    if (name.length < 2) {
      return { valid: false, name };
    }
    if (!/^[\p{L}\s]+$/u.test(name)) {
      return { valid: false, name };
    }

    const lowerFull = name.toLowerCase();
    const asciiFull = stripVietnameseDiacritics(lowerFull);
    if (DUMMY_NAME_TOKENS.has(lowerFull) || DUMMY_NAME_TOKENS.has(asciiFull)) {
      return { valid: false, name };
    }

    const words = name.split(' ');
    for (const word of words) {
      if (!word) continue;
      if (
        REPEATED_CHAR_RE.test(word) ||
        (word.length === 2 && word[0].toLowerCase() === word[1].toLowerCase())
      ) {
        return { valid: false, name };
      }
      if (!VIETNAMESE_VOWEL_RE.test(word)) {
        return { valid: false, name };
      }
      if (CONSONANT_CLUSTER_RE.test(word)) {
        return { valid: false, name };
      }
      const lowerWord = word.toLowerCase();
      const asciiWord = stripVietnameseDiacritics(lowerWord);
      if (DUMMY_NAME_TOKENS.has(lowerWord) || DUMMY_NAME_TOKENS.has(asciiWord)) {
        return { valid: false, name };
      }
    }

    return { valid: true, name };
  }

  let modalCloseTimer = null;

  function showGateModal(mode, message, retryAfterSec = 0, note = '') {
      const overlay = $('quiz-auth-overlay');
      const form = $('quiz-auth-form');
      const lockBox = $('quiz-lock-box');
      const lockMsg = $('quiz-lock-message');
      const errEl = $('quiz-auth-error');
      if (!overlay) return;

      if (modalCloseTimer) {
        clearTimeout(modalCloseTimer);
        modalCloseTimer = null;
      }
      overlay.classList.remove('is-closing', 'hidden');
      document.body.classList.add('auth-locked');

      if (countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
      }

      if (mode === 'login') {
        form.classList.remove('hidden');
        lockBox.classList.add('hidden');
        if (errEl) {
          errEl.textContent = message || '';
          errEl.classList.toggle('hidden', !message);
        }
      } else {
        form.classList.add('hidden');
        lockBox.classList.remove('hidden');
        let remaining = Number(retryAfterSec) || 0;
        const customNote = String(note || '').trim();
        const updateLockText = () => {
          if (!lockMsg) return;
          lockMsg.style.whiteSpace = 'pre-line';
          if (mode === 'timeout' && remaining > 0) {
            lockMsg.textContent = `Bạn đang bị tạm khóa bởi quản trị viên. Vui lòng thử lại sau ${remaining} giây.`;
            const base = `Bạn đang bị tạm khóa bởi quản trị viên. Vui lòng thử lại sau ${remaining} giây.`;
            lockMsg.textContent = customNote ? `${base}\n📩 Thông báo: ${customNote}` : base;
          } else {
            lockMsg.textContent = message || 'Phiên truy cập của bạn đã bị khóa.';
            const base = message || 'Phiên truy cập của bạn đã bị khóa.';
            lockMsg.textContent =
              customNote && !base.includes(customNote) ? `${base}\n📩 Thông báo: ${customNote}` : base;
          }
        };
        updateLockText();
        if (mode === 'timeout' && remaining > 0) {
          countdownTimer = setInterval(() => {
            remaining--;
            if (remaining <= 0) {
              clearInterval(countdownTimer);
              countdownTimer = null;
              showGateModal('login', '');
            } else {
              updateLockText();
            }
          }, 1000);
        }
      }
    }

    function hideGateModal() {
      const overlay = $('quiz-auth-overlay');
      if (!overlay || overlay.classList.contains('hidden')) {
        document.body.classList.remove('auth-locked');
        return;
      }
      if (modalCloseTimer) {
        clearTimeout(modalCloseTimer);
      }
      overlay.classList.add('is-closing');
      modalCloseTimer = setTimeout(() => {
        overlay.classList.add('hidden');
        overlay.classList.remove('is-closing');
        document.body.classList.remove('auth-locked');
        modalCloseTimer = null;
      }, 180);
    }

    function updateHeaderUserBadge(session) {
      const badge = $('quiz-user-badge');
      const nameEl = $('quiz-user-name');
      if (!badge || !nameEl) return;
      if (session && session.displayName) {
        nameEl.textContent = session.displayName;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }

    function updateAnnouncement(text) {
      const banner = $('quiz-announcement-banner');
      const msg = $('quiz-announcement-text');
      if (!banner || !msg) return;
      if (text && text.trim()) {
        msg.textContent = text.trim();
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }

    async function sendHeartbeat(action = '') {
      const session = loadSession();
      if (!session || !session.sessionId) return;
      const progress = readQuizProgress();
      const eventsToSend = pendingEvents.splice(0, 20);
      try {
        const data = await apiPost('/api/quiz/heartbeat', {
          sessionId: session.sessionId,
          subject: getActiveSubject(),
          subjectName: (window.SUBJECT_META && window.SUBJECT_META[getActiveSubject()]?.name) || getActiveSubject(),
          currentMode: progress?.currentMode || 'mc',
          currentQuestion: progress?.currentQuestion || 1,
          stats: progress?.stats || {},
          events: eventsToSend,
          clientPublicIp,
          fbStatus: fbDetectResult.status,
          fbDetail: fbDetectResult.detail,
          action,
        });

        if (!data.ok) {
          stopHeartbeat();
          if (data.status === 'kicked') {
            saveSession(null);
            updateHeaderUserBadge(null);
            showGateModal('login', data.error || 'Bạn đã bị quản trị viên đăng xuất.');
          } else if (data.status === 'banned') {
            showGateModal('banned', data.error);
            showGateModal('banned', data.error, 0, data.note || '');
          } else if (data.status === 'timeout') {
            showGateModal('timeout', data.error, data.retryAfterSec);
            showGateModal('timeout', data.error, data.retryAfterSec, data.note || '');
          }
          return;
        }

        if (typeof data.announcement === 'string') {
          updateAnnouncement(data.announcement);
        }
      } catch {
        // Ignore transient network hiccups
      }
    }

    function startHeartbeat() {
      stopHeartbeat();
      heartbeatTimer = setInterval(() => sendHeartbeat(''), HEARTBEAT_MS);
    }

    function stopHeartbeat() {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    }

    function scheduleProgressSync(action = '') {
      if (syncDebounceTimer) clearTimeout(syncDebounceTimer);
      syncDebounceTimer = setTimeout(() => {
        sendHeartbeat(action);
      }, 1000);
    }

    async function handleLoginSubmit(e) {
      e.preventDefault();
      const nameInput = $('quiz-display-name');
      const submitBtn = $('quiz-login-submit');
      const errEl = $('quiz-auth-error');

      const nameCheck = validateDisplayName(nameInput ? nameInput.value : '');
      if (!nameCheck.valid) {
        if (errEl) {
          errEl.textContent = INVALID_NAME_MESSAGE;
          errEl.classList.remove('hidden');
        }
        if (nameInput) nameInput.focus();
        return;
      }
      const displayName = nameCheck.name;

      if (submitBtn) submitBtn.disabled = true;
      try {
        const info = await detectDeviceInfo();
        const existing = loadSession();
        const data = await apiPost('/api/quiz/login', {
          displayName,
          accessKey: '',
          subject: selectedLoginSubject,
          sessionId: existing?.sessionId || '',
          ...info,
          clientPublicIp,
          fbStatus: fbDetectResult.status,
          fbDetail: fbDetectResult.detail,
        });

        if (!data.ok) {
          if (data.status === 'banned') {
            showGateModal('banned', data.error);
            showGateModal('banned', data.error, 0, data.note || '');
          } else if (data.status === 'timeout') {
            showGateModal('timeout', data.error, data.retryAfterSec);
            showGateModal('timeout', data.error, data.retryAfterSec, data.note || '');
          } else {
            if (errEl) {
              errEl.textContent = data.error || 'Đăng nhập thất bại.';
              errEl.classList.remove('hidden');
            }
          }
          return;
        }

        const canonicalSessionId =
          typeof data.sessionId === 'string' ? data.sessionId.trim() : '';
        if (!canonicalSessionId) {
          if (errEl) {
            errEl.textContent = 'Máy chủ không trả về mã phiên hợp lệ.';
            errEl.classList.remove('hidden');
          }
          return;
        }

        const session = {
          sessionId: canonicalSessionId,
          displayName: data.displayName,
          accessKey: data.accessKey,
        };
        saveSession(session);
        if (typeof window.setActiveSubject === 'function') {
          window.setActiveSubject(selectedLoginSubject);
        }
        if (selectedLoginSubject !== getActiveSubject()) {
          const url = new URL(window.location.href);
          url.searchParams.set('subject', selectedLoginSubject);
          window.location.href = url.toString();
          return;
        }
        updateHeaderUserBadge(session);
        updateAnnouncement(data.announcement || '');
        hideGateModal();
        startHeartbeat();
        sendHeartbeat('login_sync');
      } catch {
        if (errEl) {
          errEl.textContent = 'Không kết nối được tới máy chủ quản lý.';
          errEl.classList.remove('hidden');
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    }

    async function handleLogout() {
      const session = loadSession();
      stopHeartbeat();
      if (session?.sessionId) {
        try {
          await apiPost('/api/quiz/logout', { sessionId: session.sessionId });
        } catch { }
      }
      saveSession(null);
      updateHeaderUserBadge(null);
      showGateModal('login', '');
    }

    async function init() {
      await Promise.all([detectFacebookApp(), fetchPublicIp()]);

      try {
        const cfg = await apiGet('/api/quiz/config');
        if (cfg && cfg.ok) {
          updateAnnouncement(cfg.announcement || '');
        }
      } catch { }

      const form = $('quiz-auth-form');
      if (form) form.addEventListener('submit', handleLoginSubmit);

      // Subject selector inside login modal
      const subjectGrid = $('quiz-subject-grid');
      if (subjectGrid) {
        const btns = Array.from(subjectGrid.querySelectorAll('.quiz-subject-btn[data-subject]'));
        const syncBtns = () => {
          for (const b of btns) {
            b.classList.toggle('active', b.getAttribute('data-subject') === selectedLoginSubject);
          }
        };
        syncBtns();
        subjectGrid.addEventListener('click', (e) => {
          const btn = e.target.closest('.quiz-subject-btn[data-subject]');
          if (!btn) return;
          selectedLoginSubject = btn.getAttribute('data-subject') || 'vatly';
          syncBtns();
        });
      }

      // Subject switcher in toolbar + 1-tap pill bar
      const switchSubjectTo = (nextSub) => {
        if (!nextSub) return;
        if (typeof window.setActiveSubject === 'function') {
          window.setActiveSubject(nextSub);
        }
        const url = new URL(window.location.href);
        url.searchParams.set('subject', nextSub);
        window.location.href = url.toString();
      };

      const subjectSwitcher = $('subject-switcher');
      if (subjectSwitcher) {
        subjectSwitcher.value = getActiveSubject();
        subjectSwitcher.addEventListener('change', () => switchSubjectTo(subjectSwitcher.value));
      }

      const subjectPillBar = $('subject-pill-bar');
      if (subjectPillBar) {
        const pills = Array.from(subjectPillBar.querySelectorAll('.subject-pill[data-subject]'));
        const cur = getActiveSubject();
        for (const p of pills) {
          p.classList.toggle('active', p.getAttribute('data-subject') === cur);
        }
        subjectPillBar.addEventListener('click', (e) => {
          const btn = e.target.closest('.subject-pill[data-subject]');
          if (!btn) return;
          const nextSub = btn.getAttribute('data-subject');
          if (nextSub && nextSub !== getActiveSubject()) {
            switchSubjectTo(nextSub);
          }
        });
      }

      const logoutBtn = $('quiz-logout-btn');
      if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

      const retryLoginBtn = $('quiz-retry-login-btn');
      if (retryLoginBtn) {
        retryLoginBtn.addEventListener('click', () => {
          showGateModal('login', '');
        });
      }

      // Sync progress & record user actions whenever user interacts with quiz
      document.addEventListener('click', (e) => {
        const target = e.target;
        if (!target || !target.closest) return;
        const qBadge = document.getElementById('q-badge')?.textContent?.trim() || '';
        if (target.closest('#submit-exam-btn')) {
          const isTimed = document.getElementById('tab-timed')?.classList.contains('active');
          queueEvent('submit_exam', isTimed ? 'Nộp bài Thi thử 20p' : 'Nộp bài Đề A4 thi thử');
          scheduleProgressSync('submit_exam');
        } else if (target.closest('#paper-submit-btn, #paper-bottom-submit-btn')) {
          queueEvent('submit_exam', 'Nộp bài Đề A4 thi thử');
          scheduleProgressSync('submit_exam');
        } else if (target.closest('#paper-new-btn')) {
          queueEvent('new_exam', 'Tạo đề A4 thi thử mới');
          scheduleProgressSync('');
        } else if (target.closest('#check-btn')) {
          queueEvent('answer_check', `Kiểm tra đáp án (${qBadge})`);
          scheduleProgressSync('');
        } else if (target.closest('.mc-option')) {
          const key = target.closest('.mc-option')?.querySelector('.mc-key')?.textContent?.trim() || '';
          queueEvent('select_option', `Chọn đáp án ${key} (${qBadge})`);
          scheduleProgressSync('');
        } else if (target.closest('.tf-btn')) {
          const val = target.closest('.tf-btn')?.textContent?.trim() || '';
          queueEvent('select_tf', `Chọn ${val} (${qBadge})`);
          scheduleProgressSync('');
        } else if (target.closest('.sa-done-btn')) {
          queueEvent('sa_done', `Đánh dấu TLN (${qBadge})`);
          scheduleProgressSync('');
        } else if (target.closest('#retry-wrong-btn')) {
          queueEvent('retry_wrong', 'Bấm làm lại câu sai');
          scheduleProgressSync('');
        } else if (target.closest('#reset-btn')) {
          queueEvent('reset_all', 'Bấm làm lại tất cả');
          scheduleProgressSync('');
        } else if (target.closest('#clear-cache-btn')) {
          queueEvent('clear_cache', 'Xóa cache làm bài');
          scheduleProgressSync('');
        } else if (target.closest('#shuffle-btn')) {
          queueEvent('shuffle_questions', 'Xáo trộn câu hỏi');
          scheduleProgressSync('');
        } else if (target.closest('#new-exam-btn, #quick-exam-btn')) {
          const isTimed = document.getElementById('tab-timed')?.classList.contains('active');
          queueEvent('new_exam', isTimed ? 'Tạo đề Thi thử 20p mới' : 'Tạo đề thi thử mới');
          scheduleProgressSync('');
        } else if (target.closest('.mode-tab, #next-btn, #prev-btn, .q-num-btn, #calc-only-toggle, #shuffle-options-toggle, #paper-back-practice-btn, #timed-back-practice-btn')) {
          scheduleProgressSync('');
        }
      });

      const existing = loadSession();
      if (existing && existing.sessionId) {
        if (!validateDisplayName(existing.displayName).valid) {
          saveSession(null);
          updateHeaderUserBadge(null);
          showGateModal('login', INVALID_NAME_MESSAGE);
          return;
        }
        try {
          const initProgress = readQuizProgress();
          const res = await apiPost('/api/quiz/heartbeat', {
            sessionId: existing.sessionId,
            subject: getActiveSubject(),
            subjectName: (window.SUBJECT_META && window.SUBJECT_META[getActiveSubject()]?.name) || getActiveSubject(),
            currentMode: initProgress?.currentMode || 'mc',
            currentQuestion: initProgress?.currentQuestion || 1,
            stats: initProgress?.stats || {},
            events: pendingEvents.splice(0, 20),
            clientPublicIp,
            fbStatus: fbDetectResult.status,
            fbDetail: fbDetectResult.detail,
          });
          if (res && res.ok) {
            updateHeaderUserBadge(existing);
            updateAnnouncement(res.announcement || '');
            hideGateModal();
            startHeartbeat();
            return;
          }
          if (res && res.status === 'banned') {
            showGateModal('banned', res.error);
            showGateModal('banned', res.error, 0, res.note || '');
            return;
          }
          if (res && res.status === 'timeout') {
            showGateModal('timeout', res.error, res.retryAfterSec);
            showGateModal('timeout', res.error, res.retryAfterSec, res.note || '');
            return;
          }
        } catch { }
        saveSession(null);
      }

      showGateModal('login', '');
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }) ();
