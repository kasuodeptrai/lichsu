(function () {
  const C = {
    fg: 'var(--diagram-fg, #1e293b)',
    muted: 'var(--diagram-muted, #64748b)',
    accent: 'var(--primary, #0f766e)',
    accent2: 'var(--diagram-accent2, #2563eb)',
    warn: 'var(--diagram-warn, #d97706)',
    grid: 'var(--diagram-grid, rgba(100,116,139,0.2))',
    surface: 'var(--surface, #ffffff)'
  };

  let uidSeq = 0;
  function nextId(prefix) {
    return `${prefix}_${++uidSeq}`;
  }

  function svgWrap(w, h, body, cls) {
    return `<svg class="diagram-svg ${cls || ''}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img">${body}</svg>`;
  }

  function axes(x0, y0, x1, y1, xLabel, yLabel, originLabel) {
    const arrId = nextId('arr');
    const arrAccId = nextId('arrAcc');
    return {
      arrAccId,
      svg: `
      <defs>
        <marker id="${arrId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${C.fg}"/>
        </marker>
        <marker id="${arrAccId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${C.accent}"/>
        </marker>
      </defs>
      <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${C.fg}" stroke-width="1.8" marker-end="url(#${arrId})"/>
      <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${C.fg}" stroke-width="1.8" marker-end="url(#${arrId})"/>
      <text x="${x1 - 4}" y="${y0 + 16}" fill="${C.fg}" font-size="12" font-weight="600" text-anchor="end">${xLabel}</text>
      <text x="${x0 - 8}" y="${y1 + 6}" fill="${C.fg}" font-size="12" font-weight="600" text-anchor="end">${yLabel}</text>
      ${originLabel !== false ? `<text x="${x0 - 8}" y="${y0 + 14}" fill="${C.muted}" font-size="11" text-anchor="end">${originLabel || 'O'}</text>` : ''}
    `
    };
  }

  function polyGraph({ xLabel, yLabel, xTicks = [], yTicks = [], segments = [], points = [], origin = 'O', zeroY }) {
    const W = 380, H = 230;
    const x0 = 56, y0 = zeroY ?? 186, x1 = 355, y1 = 22;
    const ax = axes(x0, y0, x1, y1, xLabel, yLabel, origin);
    let body = ax.svg;

    for (const xt of xTicks) {
      body += `<line x1="${xt.x}" y1="${y0 - 3}" x2="${xt.x}" y2="${y0 + 3}" stroke="${C.fg}" stroke-width="1.4"/>`;
      if (xt.guideTop !== undefined) {
        body += `<line x1="${xt.x}" y1="${xt.guideTop}" x2="${xt.x}" y2="${y0}" stroke="${C.muted}" stroke-width="1" stroke-dasharray="3,3"/>`;
      }
      body += `<text x="${xt.x}" y="${y0 + 16}" fill="${C.muted}" font-size="11" text-anchor="middle">${xt.label}</text>`;
    }
    for (const yt of yTicks) {
      body += `<line x1="${x0 - 3}" y1="${yt.y}" x2="${x0 + 3}" y2="${yt.y}" stroke="${C.fg}" stroke-width="1.4"/>`;
      if (yt.guideRight !== undefined) {
        body += `<line x1="${x0}" y1="${yt.y}" x2="${yt.guideRight}" y2="${yt.y}" stroke="${C.muted}" stroke-width="1" stroke-dasharray="3,3"/>`;
      }
      body += `<text x="${x0 - 8}" y="${yt.y + 4}" fill="${C.muted}" font-size="11" text-anchor="end">${yt.label}</text>`;
    }
    for (const seg of segments) {
      body += `<path d="${seg.d}" fill="none" stroke="${seg.color || C.accent}" stroke-width="${seg.width || 2.5}" ${seg.dash ? `stroke-dasharray="${seg.dash}"` : ''} ${seg.arrow ? `marker-end="url(#${ax.arrAccId})"` : ''}/>`;
      if (seg.label) {
        body += `<text x="${seg.lx}" y="${seg.ly}" fill="${seg.color || C.accent}" font-size="12" font-weight="700">${seg.label}</text>`;
      }
    }
    for (const pt of points) {
      body += `<circle cx="${pt.x}" cy="${pt.y}" r="3.6" fill="${pt.color || C.accent}"/>`;
      if (pt.label) {
        body += `<text x="${pt.x + (pt.dx ?? 6)}" y="${pt.y + (pt.dy ?? -6)}" fill="${C.fg}" font-size="11.5" font-weight="700">${pt.label}</text>`;
      }
    }
    return `<div class="diagram-single">${svgWrap(W, H, body)}</div>`;
  }

  function panelGrid(items, cols) {
    const cards = items.map((it) => `
      <figure class="diagram-card">
        ${it.svg}
        <figcaption class="diagram-caption">${it.caption}</figcaption>
      </figure>
    `).join('');
    return `<div class="diagram-grid cols-${cols || 2}">${cards}</div>`;
  }

  function miniAxis(xLabel, yLabel, pathD, extra) {
    const W = 170, H = 130;
    const x0 = 32, y0 = 104, x1 = 152, y1 = 16;
    const mArrId = nextId('mArr');
    let body = `
      <defs>
        <marker id="${mArrId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${C.fg}"/>
        </marker>
      </defs>
      <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${C.fg}" stroke-width="1.5" marker-end="url(#${mArrId})"/>
      <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="${C.fg}" stroke-width="1.5" marker-end="url(#${mArrId})"/>
      <text x="${x1}" y="${y0 + 14}" fill="${C.fg}" font-size="11" font-weight="600" text-anchor="end">${xLabel}</text>
      <text x="${x0 - 6}" y="${y1 + 4}" fill="${C.fg}" font-size="11" font-weight="600" text-anchor="end">${yLabel}</text>
      <text x="${x0 - 6}" y="${y0 + 12}" fill="${C.muted}" font-size="10" text-anchor="end">O</text>
      ${extra || ''}
      <path d="${pathD}" fill="none" stroke="${C.accent}" stroke-width="2.4"/>
    `;
    return svgWrap(W, H, body);
  }

  function gasBox(dots) {
    const W = 150, H = 120;
    const pts = dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${C.accent}"/>`).join('');
    const body = `
      <rect x="20" y="14" width="110" height="92" rx="8" fill="none" stroke="${C.fg}" stroke-width="2.2"/>
      ${pts}
    `;
    return svgWrap(W, H, body);
  }

  const FIVE_GAS_GRAPHS = panelGrid([
    { caption: 'Hình 1: (p – T) thẳng qua O', svg: miniAxis('T', 'p', 'M 54 88 L 138 26', `<line x1="32" y1="104" x2="54" y2="88" stroke="${C.accent}" stroke-width="1.8" stroke-dasharray="3,3"/>`) },
    { caption: 'Hình 2: (p – T) thẳng đứng', svg: miniAxis('T', 'p', 'M 88 26 L 88 104') },
    { caption: 'Hình 3: (p – 1/V) thẳng qua O', svg: miniAxis('1/V', 'p', 'M 54 88 L 138 26', `<line x1="32" y1="104" x2="54" y2="88" stroke="${C.accent}" stroke-width="1.8" stroke-dasharray="3,3"/>`) },
    { caption: 'Hình 4: (p – 1/V) không qua O', svg: miniAxis('1/V', 'p', 'M 42 54 L 138 30') },
    { caption: 'Hình 5: (V – T) thẳng qua O', svg: miniAxis('T', 'V', 'M 54 88 L 138 26', `<line x1="32" y1="104" x2="54" y2="88" stroke="${C.accent}" stroke-width="1.8" stroke-dasharray="3,3"/>`) }
  ], 3);

  const DIAGRAMS = {
    'mc-46': polyGraph({
      xLabel: 'T',
      yLabel: 'V',
      segments: [
        { d: 'M 56 186 L 96 144', color: C.accent, width: 1.7, dash: '4,3' },
        { d: 'M 96 144 L 195 36', color: C.accent, width: 2.4, label: 'p₃', lx: 198, ly: 38 },
        { d: 'M 56 186 L 106 154', color: C.accent2, width: 1.7, dash: '4,3' },
        { d: 'M 106 154 L 260 56', color: C.accent2, width: 2.4, label: 'p₂', lx: 264, ly: 58 },
        { d: 'M 56 186 L 116 164', color: C.warn, width: 1.7, dash: '4,3' },
        { d: 'M 116 164 L 318 90', color: C.warn, width: 2.4, label: 'p₁', lx: 322, ly: 92 }
      ]
    }),

    'mc-80': `<div class="diagram-single">${svgWrap(360, 220, `
      <defs>
        <marker id="triArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${C.accent}"/>
        </marker>
      </defs>
      <rect x="140" y="16" width="80" height="32" rx="8" fill="none" stroke="${C.fg}" stroke-width="1.8"/>
      <text x="180" y="37" fill="${C.fg}" font-size="13" font-weight="700" text-anchor="middle">RẮN</text>
      <rect x="34" y="162" width="84" height="32" rx="8" fill="none" stroke="${C.fg}" stroke-width="1.8"/>
      <text x="76" y="183" fill="${C.fg}" font-size="13" font-weight="700" text-anchor="middle">LỎNG</text>
      <rect x="242" y="162" width="84" height="32" rx="8" fill="none" stroke="${C.fg}" stroke-width="1.8"/>
      <text x="284" y="183" fill="${C.fg}" font-size="13" font-weight="700" text-anchor="middle">KHÍ</text>
      <line x1="146" y1="54" x2="86" y2="154" stroke="${C.accent}" stroke-width="2" marker-end="url(#triArr)"/>
      <text x="102" y="102" fill="${C.accent}" font-size="12" font-weight="700">(1)</text>
      <line x1="274" y1="154" x2="214" y2="54" stroke="${C.accent2}" stroke-width="2" marker-end="url(#triArr)"/>
      <text x="250" y="102" fill="${C.accent2}" font-size="12" font-weight="700">(2)</text>
      <line x1="124" y1="170" x2="234" y2="170" stroke="${C.accent}" stroke-width="2" marker-end="url(#triArr)"/>
      <text x="179" y="162" fill="${C.accent}" font-size="12" font-weight="700" text-anchor="middle">(3)</text>
      <line x1="234" y1="186" x2="124" y2="186" stroke="${C.warn}" stroke-width="2" marker-end="url(#triArr)"/>
      <text x="179" y="204" fill="${C.warn}" font-size="12" font-weight="700" text-anchor="middle">(4)</text>
    `)}</div>`,

    'mc-103': polyGraph({
      xLabel: 'T',
      yLabel: 'V',
      xTicks: [{ x: 196, label: 'T', guideTop: 58 }],
      yTicks: [
        { y: 58, label: 'V₁', guideRight: 196 },
        { y: 128, label: 'V₂', guideRight: 196 }
      ],
      segments: [{ d: 'M 196 58 L 196 128', color: C.accent, width: 2.5 }],
      points: [
        { x: 196, y: 58, label: '(1)', dx: 8, dy: 4 },
        { x: 196, y: 128, label: '(2)', dx: 8, dy: 4 }
      ]
    }),

    'mc-106': panelGrid([
      { caption: 'Hình 1: (V – T) thẳng qua O', svg: miniAxis('T', 'V', 'M 54 88 L 138 26', `<line x1="32" y1="104" x2="54" y2="88" stroke="${C.accent}" stroke-width="1.8" stroke-dasharray="3,3"/>`) },
      { caption: 'Hình 2: (p – V) đường hypebol', svg: miniAxis('V', 'p', 'M 44 24 Q 60 84 140 94') },
      { caption: 'Hình 3: (p – T) thẳng qua O', svg: miniAxis('T', 'p', 'M 54 88 L 138 26', `<line x1="32" y1="104" x2="54" y2="88" stroke="${C.accent}" stroke-width="1.8" stroke-dasharray="3,3"/>`) },
      { caption: 'Hình 4: (V – T) nằm ngang', svg: miniAxis('T', 'V', 'M 42 56 L 140 56') }
    ], 2),

    'mc-108': panelGrid([
      { caption: 'Hình 1: Tập trung sát thành bình', svg: gasBox([[28,24],[45,22],[68,22],[92,22],[118,24],[28,44],[28,70],[28,96],[122,46],[122,72],[122,96],[48,98],[75,98],[102,98]]) },
      { caption: 'Hình 2: Dồn lên phía trên', svg: gasBox([[34,24],[48,28],[62,22],[76,30],[90,23],[104,29],[116,24],[40,38],[56,40],[72,37],[88,41],[106,38],[64,46],[96,46]]) },
      { caption: 'Hình 3: Dồn vào góc dưới', svg: gasBox([[28,74],[38,84],[28,94],[42,96],[54,88],[58,97],[34,68],[48,76],[66,94],[46,64],[74,98],[30,82]]) },
      { caption: 'Hình 4: Phân bố đều khắp bình', svg: gasBox([[36,30],[64,28],[94,32],[116,28],[44,54],[74,50],[104,56],[34,78],[62,74],[90,80],[114,74],[48,94],[82,92],[110,94]]) }
    ], 2),

    'tf-2': polyGraph({
      xLabel: 'τ (thời gian)',
      yLabel: 't (°C)',
      segments: [
        { d: 'M 56 172 Q 160 155 310 38', color: C.accent2, width: 2.5, dash: '5,4', label: 'Chất rắn A', lx: 190, ly: 82 },
        { d: 'M 56 154 L 140 100 L 245 100 L 320 44', color: C.accent, width: 2.6, label: 'Chất rắn B', lx: 165, ly: 118 }
      ]
    }),

    'tf-21': polyGraph({
      xLabel: 'τ (phút)',
      yLabel: 't (°C)',
      zeroY: 146,
      xTicks: [
        { x: 140, label: '6', guideTop: 146 },
        { x: 205, label: '10', guideTop: 146 },
        { x: 300, label: '16', guideTop: 62 }
      ],
      yTicks: [
        { y: 184, label: '−6' },
        { y: 62, label: '9', guideRight: 300 }
      ],
      segments: [{ d: 'M 56 184 L 140 146 L 205 146 L 300 62', color: C.accent, width: 2.6 }],
      points: [
        { x: 56, y: 184 }, { x: 140, y: 146 }, { x: 205, y: 146 }, { x: 300, y: 62 }
      ]
    }),

    'tf-22': polyGraph({
      xLabel: 'τ (phút)',
      yLabel: 't (°C)',
      zeroY: 152,
      xTicks: [
        { x: 96, label: '3' },
        { x: 136, label: '6' },
        { x: 215, label: '13', guideTop: 64 },
        { x: 295, label: '22', guideTop: 64 }
      ],
      yTicks: [
        { y: 184, label: '−15' },
        { y: 64, label: '100', guideRight: 295 }
      ],
      segments: [{ d: 'M 56 184 L 96 152 L 136 152 L 215 64 L 295 64 L 330 34', color: C.accent, width: 2.6 }],
      points: [{ x: 56, y: 184 }, { x: 96, y: 152 }, { x: 136, y: 152 }, { x: 215, y: 64 }, { x: 295, y: 64 }]
    }),

    'tf-23': polyGraph({
      xLabel: 'τ (phút)',
      yLabel: 't (°C)',
      zeroY: 156,
      xTicks: [
        { x: 100, label: '5' },
        { x: 145, label: '10' },
        { x: 265, label: '25', guideTop: 64 },
        { x: 315, label: '30', guideTop: 64 }
      ],
      yTicks: [
        { y: 184, label: '−10' },
        { y: 64, label: '100', guideRight: 315 }
      ],
      segments: [{ d: 'M 56 184 L 100 156 L 145 156 L 265 64 L 315 64', color: C.accent, width: 2.6 }],
      points: [{ x: 56, y: 184 }, { x: 100, y: 156 }, { x: 145, y: 156 }, { x: 265, y: 64 }, { x: 315, y: 64 }]
    }),

    'tf-47': polyGraph({
      xLabel: 'τ',
      yLabel: 't (°C)',
      yTicks: [{ y: 104, label: '232', guideRight: 245 }],
      segments: [
        { d: 'M 56 168 L 140 104 L 245 104 L 320 44', color: C.accent, width: 2.6 },
        { d: 'M 56 178 Q 175 148 310 58', color: C.accent2, width: 2.3, dash: '5,4' }
      ]
    }),

    'tf-48': polyGraph({
      xLabel: 'τ',
      yLabel: 't (°C)',
      zeroY: 152,
      yTicks: [
        { y: 184, label: '−15' },
        { y: 64, label: '100', guideRight: 295 }
      ],
      segments: [{ d: 'M 56 184 L 96 152 L 142 152 L 222 64 L 295 64', color: C.accent, width: 2.6 }],
      points: [
        { x: 56, y: 184, label: 'A', dx: 6, dy: 4 },
        { x: 96, y: 152, label: 'B', dx: -4, dy: -8 },
        { x: 142, y: 152, label: 'C', dx: 4, dy: -8 },
        { x: 222, y: 64, label: 'D', dx: -6, dy: -8 },
        { x: 295, y: 64, label: 'E', dx: 4, dy: -8 }
      ]
    }),

    'tf-49': polyGraph({
      xLabel: 'τ',
      yLabel: 't (°C)',
      yTicks: [{ y: 64, label: '100', guideRight: 295 }],
      segments: [{ d: 'M 56 186 L 140 186 L 225 64 L 295 64', color: C.accent, width: 2.8 }],
      points: [
        { x: 140, y: 186, label: 'A', dx: 2, dy: -8 },
        { x: 225, y: 64, label: 'B', dx: -6, dy: -8 },
        { x: 295, y: 64, label: 'C', dx: 4, dy: -8 }
      ]
    }),

    'tf-50': polyGraph({
      xLabel: 'τ (phút)',
      yLabel: 't (°C)',
      xTicks: [
        { x: 190, label: '50', guideTop: 72 },
        { x: 265, label: '70', guideTop: 72 }
      ],
      yTicks: [
        { y: 168, label: '30' },
        { y: 72, label: '1530', guideRight: 265 }
      ],
      segments: [{ d: 'M 56 168 L 190 72 L 265 72 L 320 34', color: C.accent, width: 2.6 }],
      points: [
        { x: 56, y: 168, label: 'A', dx: 6, dy: 4 },
        { x: 190, y: 72, label: 'B', dx: -6, dy: -8 },
        { x: 265, y: 72, label: 'C', dx: 4, dy: -8 },
        { x: 320, y: 34, label: 'D', dx: 6, dy: 4 }
      ]
    }),

    'tf-57': `<div class="diagram-single">${svgWrap(340, 210, `
      <defs>
        <marker id="engArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${C.accent}"/>
        </marker>
      </defs>
      <rect x="75" y="14" width="130" height="36" rx="8" fill="none" stroke="${C.warn}" stroke-width="2"/>
      <text x="140" y="37" fill="${C.fg}" font-size="13" font-weight="700" text-anchor="middle">Nguồn nóng T₁</text>
      <circle cx="140" cy="105" r="24" fill="none" stroke="${C.accent}" stroke-width="2.2"/>
      <text x="140" y="109" fill="${C.fg}" font-size="11.5" font-weight="700" text-anchor="middle">Tác nhân</text>
      <rect x="75" y="158" width="130" height="36" rx="8" fill="none" stroke="${C.accent2}" stroke-width="2"/>
      <text x="140" y="181" fill="${C.fg}" font-size="13" font-weight="700" text-anchor="middle">Nguồn lạnh T₂</text>
      <line x1="140" y1="50" x2="140" y2="79" stroke="${C.accent}" stroke-width="2.2" marker-end="url(#engArr)"/>
      <text x="150" y="69" fill="${C.warn}" font-size="12.5" font-weight="700">Q₁</text>
      <line x1="140" y1="129" x2="140" y2="156" stroke="${C.accent}" stroke-width="2.2" marker-end="url(#engArr)"/>
      <text x="150" y="146" fill="${C.accent2}" font-size="12.5" font-weight="700">Q₂'</text>
      <line x1="164" y1="105" x2="275" y2="105" stroke="${C.accent}" stroke-width="2.2" marker-end="url(#engArr)"/>
      <text x="225" y="96" fill="${C.accent}" font-size="12.5" font-weight="700">Công A'</text>
    `)}</div>`,

    'tf-69': polyGraph({
      xLabel: 't (°X)',
      yLabel: 't (°Y)',
      xTicks: [{ x: 256, label: '100', guideTop: 52 }],
      yTicks: [
        { y: 158, label: '32' },
        { y: 52, label: '212', guideRight: 256 }
      ],
      segments: [{ d: 'M 56 158 L 296 28', color: C.accent, width: 2.6 }],
      points: [{ x: 56, y: 158 }, { x: 256, y: 52 }]
    }),

    'tf-70': `<div class="diagram-single">${svgWrap(340, 210, `
      <line x1="90" y1="26" x2="90" y2="186" stroke="${C.fg}" stroke-width="3"/>
      <line x1="230" y1="26" x2="230" y2="186" stroke="${C.fg}" stroke-width="3"/>
      <text x="90" y="16" fill="${C.fg}" font-size="12" font-weight="700" text-anchor="middle">T (K)</text>
      <text x="230" y="16" fill="${C.fg}" font-size="12" font-weight="700" text-anchor="middle">T_F (°F)</text>
      <line x1="90" y1="46" x2="230" y2="46" stroke="${C.muted}" stroke-width="1.2" stroke-dasharray="4,3"/>
      <text x="80" y="50" fill="${C.fg}" font-size="11.5" font-weight="600" text-anchor="end">373</text>
      <text x="240" y="50" fill="${C.fg}" font-size="11.5" font-weight="600">212</text>
      <line x1="90" y1="94" x2="230" y2="94" stroke="${C.accent}" stroke-width="1.6" stroke-dasharray="4,3"/>
      <circle cx="90" cy="94" r="4" fill="${C.accent}"/>
      <circle cx="230" cy="94" r="4" fill="${C.accent}"/>
      <text x="80" y="98" fill="${C.accent}" font-size="11.5" font-weight="700" text-anchor="end">A (339)</text>
      <text x="240" y="98" fill="${C.accent}" font-size="11.5" font-weight="700">B (?)</text>
      <line x1="90" y1="166" x2="230" y2="166" stroke="${C.muted}" stroke-width="1.2" stroke-dasharray="4,3"/>
      <text x="80" y="170" fill="${C.fg}" font-size="11.5" font-weight="600" text-anchor="end">273</text>
      <text x="240" y="170" fill="${C.fg}" font-size="11.5" font-weight="600">32</text>
    `)}</div>`,

    'tf-77': polyGraph({
      xLabel: 'τ',
      yLabel: 't (°C)',
      yTicks: [{ y: 74, label: '100', guideRight: 268 }],
      segments: [{ d: 'M 56 186 L 130 186 L 208 74 L 268 74 L 316 38', color: C.accent, width: 2.8 }],
      points: [
        { x: 130, y: 186, label: 'A', dx: 2, dy: -8 },
        { x: 208, y: 74, label: 'B', dx: -6, dy: -8 },
        { x: 268, y: 74, label: 'C', dx: 4, dy: -8 },
        { x: 316, y: 38, label: 'D', dx: 6, dy: 4 }
      ]
    }),

    'tf-105': polyGraph({
      xLabel: 'Q (kJ)',
      yLabel: 't (°C)',
      xTicks: [
        { x: 132, label: '165' },
        { x: 222, label: '375', guideTop: 64 },
        { x: 312, label: '605', guideTop: 64 }
      ],
      yTicks: [{ y: 64, label: '100', guideRight: 312 }],
      segments: [{ d: 'M 56 186 L 132 186 L 222 64 L 312 64', color: C.accent, width: 2.8 }],
      points: [
        { x: 132, y: 186, label: 'A', dx: 2, dy: -8 },
        { x: 222, y: 64, label: 'B', dx: -6, dy: -8 },
        { x: 312, y: 64, label: 'C', dx: 4, dy: -8 }
      ]
    }),

    'tf-106': polyGraph({
      xLabel: 'Q (kJ)',
      yLabel: 't (°C)',
      zeroY: 152,
      xTicks: [
        { x: 145, label: '174' },
        { x: 230, label: '384', guideTop: 64 },
        { x: 316, label: '614', guideTop: 64 }
      ],
      yTicks: [
        { y: 184, label: '−10' },
        { y: 64, label: '100', guideRight: 316 }
      ],
      segments: [{ d: 'M 56 184 L 84 152 L 145 152 L 230 64 L 316 64', color: C.accent, width: 2.6 }],
      points: [
        { x: 56, y: 184, label: 'A', dx: 6, dy: 4 },
        { x: 84, y: 152, label: 'B', dx: -4, dy: -8 },
        { x: 145, y: 152, label: 'C', dx: 4, dy: -8 },
        { x: 230, y: 64, label: 'D', dx: -6, dy: -8 },
        { x: 316, y: 64, label: 'E', dx: 4, dy: -8 }
      ]
    }),

    'tf-107': polyGraph({
      xLabel: 'Q (kJ)',
      yLabel: 't (°C)',
      xTicks: [
        { x: 130, label: '33' },
        { x: 225, label: '75', guideTop: 64 },
        { x: 315, label: '121', guideTop: 64 }
      ],
      yTicks: [{ y: 64, label: '100', guideRight: 315 }],
      segments: [{ d: 'M 56 186 L 130 186 L 225 64 L 315 64', color: C.accent, width: 2.8 }],
      points: [
        { x: 130, y: 186, label: 'A', dx: 2, dy: -8 },
        { x: 225, y: 64, label: 'B', dx: -6, dy: -8 },
        { x: 315, y: 64, label: 'C', dx: 4, dy: -8 }
      ]
    }),

    'tf-108': polyGraph({
      xLabel: 'Q (kJ)',
      yLabel: 't (°C)',
      xTicks: [
        { x: 220, label: '170' },
        { x: 292, label: '177', guideTop: 94 }
      ],
      yTicks: [{ y: 94, label: '3', guideRight: 292 }],
      segments: [{ d: 'M 56 186 L 220 186 L 292 94', color: C.accent, width: 2.8 }],
      points: [
        { x: 220, y: 186, label: 'A', dx: 2, dy: -8 },
        { x: 292, y: 94, label: 'B', dx: 6, dy: -4 }
      ]
    }),

    'tf-110': polyGraph({
      xLabel: 'τ (phút)',
      yLabel: 't (°C)',
      xTicks: [
        { x: 215, label: '50' },
        { x: 290, label: '60', guideTop: 96 }
      ],
      yTicks: [{ y: 96, label: '2', guideRight: 290 }],
      segments: [{ d: 'M 56 186 L 215 186 L 290 96', color: C.accent, width: 2.8 }],
      points: [
        { x: 215, y: 186, label: 'A', dx: 2, dy: -8 },
        { x: 290, y: 96, label: 'B', dx: 6, dy: -4 }
      ]
    }),

    'sa-19': FIVE_GAS_GRAPHS,
    'sa-20': FIVE_GAS_GRAPHS,
    'sa-22': FIVE_GAS_GRAPHS,

    'sa-21': polyGraph({
      xLabel: 'T',
      yLabel: 'V',
      xTicks: [
        { x: 138, label: 'T₁', guideTop: 134 },
        { x: 256, label: 'T₂', guideTop: 58 }
      ],
      yTicks: [
        { y: 58, label: 'V₂', guideRight: 256 },
        { y: 134, label: 'V₁', guideRight: 256 }
      ],
      segments: [
        { d: 'M 56 186 L 138 134', color: C.muted, width: 1.5, dash: '4,3' },
        { d: 'M 138 134 L 256 58', color: C.accent, width: 2.4, arrow: true },
        { d: 'M 256 58 L 256 134', color: C.accent, width: 2.4, arrow: true },
        { d: 'M 256 134 L 138 134', color: C.accent, width: 2.4, arrow: true }
      ],
      points: [
        { x: 138, y: 134, label: '(1)', dx: -18, dy: -8 },
        { x: 256, y: 58, label: '(2)', dx: 6, dy: -4 },
        { x: 256, y: 134, label: '(3)', dx: 8, dy: 4 }
      ]
    }),

    'sa-32': polyGraph({
      xLabel: 'T (K)',
      yLabel: 'V (lít)',
      xTicks: [
        { x: 156, label: 'T₁', guideTop: 122 },
        { x: 256, label: '380', guideTop: 58 }
      ],
      yTicks: [
        { y: 58, label: '20', guideRight: 256 },
        { y: 122, label: '10', guideRight: 156 }
      ],
      segments: [
        { d: 'M 56 186 L 156 122', color: C.muted, width: 1.5, dash: '4,3' },
        { d: 'M 156 122 L 256 58', color: C.accent, width: 2.6, arrow: true }
      ],
      points: [
        { x: 156, y: 122, label: '(1)', dx: -16, dy: -8 },
        { x: 256, y: 58, label: '(2)', dx: 6, dy: -4 }
      ]
    })
  };

  DIAGRAMS['tf-109'] = DIAGRAMS['tf-50'];

  // Địa lí 12 data tables
  DIAGRAMS["geo-tf-6"] = "<table class=\"geo-data-table\"><caption>Tỷ lệ thất nghiệp ở nước ta phân theo thành thị và nông thôn, giai đoạn 2019 - 2022 — (Đơn vị: %)</caption><thead><tr><th>Năm</th><th>2019</th><th>2021</th><th>2022</th></tr></thead><tbody><tr><th scope=\"row\">Cả nước</th><td>2,19</td><td>3,20</td><td>2,34</td></tr><tr><th scope=\"row\">Thành thị</th><td>3,10</td><td>4,33</td><td>2,82</td></tr><tr><th scope=\"row\">Nông thôn</th><td>1,74</td><td>2,50</td><td>2,04</td></tr></tbody><tfoot><tr><td colspan=\"4\">(Nguồn: Niên giám thống kê Việt Nam năm 2022)</td></tr></tfoot></table>";
  DIAGRAMS["geo-sa-4"] = "<table class=\"geo-data-table\"><caption>Tỉ lệ sinh và tỉ lệ tử của nước ta, giai đoạn 2010 - 2022 — (Đơn vị : ‰)</caption><thead><tr><th>Năm</th><th>2010</th><th>2015</th><th>2019</th><th>2020</th><th>2021</th><th>2022</th></tr></thead><tbody><tr><th scope=\"row\">Tỉ lệ sinh</th><td>17,1</td><td>16,2</td><td>16,3</td><td>16,3</td><td>15,7</td><td>15,2</td></tr><tr><th scope=\"row\">Tỉ lệ tử</th><td>6,8</td><td>6,8</td><td>6,3</td><td>6,06</td><td>6,4</td><td>6,1</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-5"] = "<table class=\"geo-data-table\"><caption>Tỉ lệ sinh và tỉ lệ tử của nước ta, giai đoạn 2010 - 2022 — (Đơn vị : ‰)</caption><thead><tr><th>Năm</th><th>2010</th><th>2015</th><th>2019</th><th>2020</th><th>2021</th><th>2022</th></tr></thead><tbody><tr><th scope=\"row\">Tỉ lệ sinh</th><td>17,1</td><td>16,2</td><td>16,3</td><td>16,3</td><td>15,7</td><td>15,2</td></tr><tr><th scope=\"row\">Tỉ lệ tử</th><td>6,8</td><td>6,8</td><td>6,3</td><td>6,06</td><td>6,4</td><td>6,1</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-12"] = "<table class=\"geo-data-table\"><caption>Quy mô dân số và tỉ lệ gia tăng dân số của nước ta, giai đoạn 1999 - 2021</caption><thead><tr><th>Năm</th><th>1999</th><th>2009</th><th>2019</th><th>2021</th></tr></thead><tbody><tr><th scope=\"row\">Quy mô dân số (triệu người)</th><td>76,5</td><td>86,0</td><td>96,5</td><td>98,5</td></tr><tr><th scope=\"row\">Tỉ lệ gia tăng dân số (%)</th><td>1,51</td><td>1,06</td><td>1,15</td><td>0,94</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-16"] = "<table class=\"geo-data-table\"><caption>Cơ cấu dân số phân theo nhóm tuổi ở nước ta giai đoạn 1999 - 2021 — (Đơn vị: %)</caption><thead><tr><th>Năm</th><th>1999</th><th>2009</th><th>2019</th><th>2021</th></tr></thead><tbody><tr><th scope=\"row\">0 - 14 tuổi</th><td>33,1</td><td>24,5</td><td>24,3</td><td>24,1</td></tr><tr><th scope=\"row\">15 - 64 tuổi</th><td>61,1</td><td>69,1</td><td>68,0</td><td>67,6</td></tr><tr><th scope=\"row\">Từ 65 tuổi trở lên</th><td>5,8</td><td>6,4</td><td>7,7</td><td>8,3</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-19"] = "<table class=\"geo-data-table\"><caption>Diện tích cây công nghiệp ở nước ta giai đoạn 2010 - 2021 — (Đơn vị: Nghìn ha)</caption><thead><tr><th>Năm</th><th>2010</th><th>2015</th><th>2020</th><th>2021</th></tr></thead><tbody><tr><th scope=\"row\">Cây công nghiệp hàng năm</th><td>797,6</td><td>676,8</td><td>457,8</td><td>425,9</td></tr><tr><th scope=\"row\">Cây công nghiệp lâu năm</th><td>2015,5</td><td>2150,5</td><td>2185,8</td><td>2200,2</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-20"] = "<table class=\"geo-data-table\"><caption>Diện tích cây công nghiệp ở nước ta giai đoạn 2010 - 2021 — (Đơn vị: Nghìn ha)</caption><thead><tr><th>Năm</th><th>2010</th><th>2015</th><th>2020</th><th>2021</th></tr></thead><tbody><tr><th scope=\"row\">Cây công nghiệp hàng năm</th><td>797,6</td><td>676,8</td><td>457,8</td><td>425,9</td></tr><tr><th scope=\"row\">Cây công nghiệp lâu năm</th><td>2015,5</td><td>2150,5</td><td>2185,8</td><td>2200,2</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-23"] = "<table class=\"geo-data-table\"><caption>Lực lượng lao động và tổng số dân của nước ta giai đoạn 2010 - 2021 — (Đơn vị: triệu người)</caption><thead><tr><th>Năm</th><th>2010</th><th>2015</th><th>2021</th></tr></thead><tbody><tr><th scope=\"row\">Lực lượng lao động</th><td>50,4</td><td>54,3</td><td>50,6</td></tr><tr><th scope=\"row\">Tổng số dân</th><td>87,1</td><td>92,2</td><td>98,5</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-24"] = "<table class=\"geo-data-table\"><caption>Lao động từ 15 tuổi trở lên đang làm việc phân theo thành phần kinh tế ở nước ta, giai đoạn 2010 - 2020 — (Đơn vị: Nghìn người)</caption><thead><tr><th>Năm</th><th>2010</th><th>2016</th><th>2018</th><th>2020</th></tr></thead><tbody><tr><th scope=\"row\">Tổng số</th><td>49124</td><td>53345</td><td>54282,5</td><td>53609,6</td></tr><tr><th scope=\"row\">Kinh tế Nhà nước</th><td>5025</td><td>4702</td><td>4525,9</td><td>4098,4</td></tr><tr><th scope=\"row\">Kinh tế ngoài Nhà nước</th><td>42370</td><td>45025</td><td>45215,4</td><td>44777,4</td></tr><tr><th scope=\"row\">Kinh tế có vốn đầu tư nước ngoài</th><td>1729</td><td>3591</td><td>4541,2</td><td>4733,8</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-25"] = "<table class=\"geo-data-table\"><caption>Lao động từ 15 tuổi trở lên phân theo thành thị và nông thôn của nước ta, giai đoạn 2015 - 2021 — (Đơn vị: Nghìn người)</caption><thead><tr><th>Năm</th><th>2015</th><th>2017</th><th>2020</th><th>2021</th></tr></thead><tbody><tr><th scope=\"row\">Thành thị</th><td>16913,8</td><td>17416,1</td><td>18171,93</td><td>18535</td></tr><tr><th scope=\"row\">Nông thôn</th><td>37352,2</td><td>37403,5</td><td>36671,01</td><td>32025,5</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-28"] = "<table class=\"geo-data-table\"><caption>Tổng số dân và số dân thành thị của nước ta, giai đoạn 2018 - 2021 — (Đơn vị: Nghìn người)</caption><thead><tr><th>Năm</th><th>2018</th><th>2019</th><th>2020</th><th>2021</th></tr></thead><tbody><tr><th scope=\"row\">Tổng số dân</th><td>95385,2</td><td>96484,0</td><td>97582,7</td><td>98506,2</td></tr><tr><th scope=\"row\">Số dân thành thị</th><td>32636,9</td><td>33816,6</td><td>35867,2</td><td>36564,7</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-32"] = "<table class=\"geo-data-table\"><caption>Số dân và sản lượng lương thực của nước ta, giai đoạn 2015 - 2021</caption><thead><tr><th>Năm</th><th>Tổng số dân (nghìn người)</th><th>Sản lượng lương thực (nghìn tấn)</th></tr></thead><tbody><tr><th scope=\"row\">2015</th><td>91713,3</td><td>50379,5</td></tr><tr><th scope=\"row\">2017</th><td>93671,6</td><td>47852,2</td></tr><tr><th scope=\"row\">2019</th><td>96484,0</td><td>48230,9</td></tr><tr><th scope=\"row\">2020</th><td>97582,7</td><td>47325,5</td></tr><tr><th scope=\"row\">2021</th><td>98506,2</td><td>48301,3</td></tr></tbody></table>";
  DIAGRAMS["geo-sa-35"] = "<table class=\"geo-data-table\"><caption>Số dân của nước ta phân theo giới tính, giai đoạn 2010 - 2022 — (Đơn vị: Triệu người)</caption><thead><tr><th>Năm</th><th>2010</th><th>2015</th><th>2020</th><th>2022</th></tr></thead><tbody><tr><th scope=\"row\">Nam</th><td>43,1</td><td>45,8</td><td>48,6</td><td>49,6</td></tr><tr><th scope=\"row\">Nữ</th><td>44,0</td><td>46,4</td><td>49,0</td><td>49,9</td></tr></tbody></table>";

  // Hóa học 12TN, Sinh học (bio-tf-5), Vật lí & Lịch sử tables
  DIAGRAMS["chem-mc-46"] = "<svg class=\"diagram-svg\" viewBox=\"0 0 300 118\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" font-family=\"Inter, system-ui, -apple-system, sans-serif\"><line x1=\"42.0\" y1=\"46.0\" x2=\"90.0\" y2=\"46.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><line x1=\"138.0\" y1=\"46.0\" x2=\"174.0\" y2=\"46.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><line x1=\"212.0\" y1=\"46.0\" x2=\"258.0\" y2=\"46.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><line x1=\"193.0\" y1=\"57.0\" x2=\"193.0\" y2=\"83.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M 72 16 Q 55 46 72 76\" fill=\"none\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M 226 16 Q 243 46 226 76\" fill=\"none\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><text x=\"114\" y=\"52\" fill=\"var(--diagram-fg, #1e293b)\" font-size=\"17\" font-weight=\"700\" text-anchor=\"middle\">CH<tspan dy=\"4\" font-size=\"12\">2</tspan></text><text x=\"193.0\" y=\"52.0\" fill=\"var(--diagram-fg, #1e293b)\" font-size=\"17\" font-weight=\"700\" text-anchor=\"middle\">CH</text><text x=\"193.0\" y=\"101.0\" fill=\"var(--success, #15803d)\" font-size=\"17\" font-weight=\"700\" text-anchor=\"middle\">Cl</text><text x=\"244\" y=\"80\" fill=\"var(--diagram-fg, #1e293b)\" font-size=\"15\" font-weight=\"700\" font-style=\"italic\">n</text></svg>";
  DIAGRAMS["chem-mc-53"] = "<svg class=\"diagram-svg\" viewBox=\"0 0 320 145\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" font-family=\"Inter, system-ui, -apple-system, sans-serif\"><path d=\"M 108 98 C 82 122, 54 100, 30 120 C 22 127, 15 123, 12 116\" fill=\"none\" stroke=\"var(--diagram-accent2, #2563eb)\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M 196 104 C 226 126, 258 106, 288 124 C 297 129, 305 124, 308 115\" fill=\"none\" stroke=\"#14b8a6\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><defs><clipPath id=\"yb1\"><ellipse cx=\"102\" cy=\"68\" rx=\"36\" ry=\"32\"/></clipPath></defs><g transform=\"rotate(-8 102 68)\"><ellipse cx=\"102\" cy=\"68\" rx=\"36\" ry=\"32\" fill=\"var(--surface, #ffffff)\" stroke=\"var(--diagram-accent2, #2563eb)\" stroke-width=\"2.2\"/><g clip-path=\"url(#yb1)\" fill=\"none\" stroke=\"var(--diagram-accent2, #2563eb)\" stroke-linecap=\"round\"><g transform=\"rotate(-32 102 68)\" stroke-width=\"1.6\" opacity=\"0.88\"><path d=\"M 56 54 Q 102 68 148 54\"/><path d=\"M 56 60 Q 102 74 148 60\"/><path d=\"M 56 66 Q 102 80 148 66\"/><path d=\"M 56 72 Q 102 86 148 72\"/><path d=\"M 56 78 Q 102 92 148 78\"/><path d=\"M 56 84 Q 102 98 148 84\"/></g><ellipse cx=\"102\" cy=\"68\" rx=\"33.1\" ry=\"11.5\" transform=\"rotate(38 102 68)\" fill=\"var(--surface, #ffffff)\" stroke=\"none\"/><g transform=\"rotate(38 102 68)\" stroke-width=\"1.7\" opacity=\"0.95\"><path d=\"M 56 58 Q 102 46 148 58\"/><path d=\"M 56 64 Q 102 52 148 64\"/><path d=\"M 56 70 Q 102 58 148 70\"/><path d=\"M 56 76 Q 102 64 148 76\"/><path d=\"M 56 82 Q 102 70 148 82\"/></g><g transform=\"rotate(82 102 68)\" stroke-width=\"1.5\" opacity=\"0.82\"><path d=\"M 58 46 Q 102 56 146 46\"/><path d=\"M 58 52 Q 102 62 146 52\"/><path d=\"M 58 58 Q 102 68 146 58\"/></g></g><ellipse cx=\"102\" cy=\"68\" rx=\"36\" ry=\"32\" fill=\"none\" stroke=\"var(--diagram-accent2, #2563eb)\" stroke-width=\"2.2\"/></g><defs><clipPath id=\"yb2\"><ellipse cx=\"218\" cy=\"66\" rx=\"36\" ry=\"32\"/></clipPath></defs><g transform=\"rotate(10 218 66)\"><ellipse cx=\"218\" cy=\"66\" rx=\"36\" ry=\"32\" fill=\"var(--surface, #ffffff)\" stroke=\"var(--diagram-warn, #d97706)\" stroke-width=\"2.2\"/><g clip-path=\"url(#yb2)\" fill=\"none\" stroke=\"var(--diagram-warn, #d97706)\" stroke-linecap=\"round\"><g transform=\"rotate(-32 218 66)\" stroke-width=\"1.6\" opacity=\"0.88\"><path d=\"M 172 52 Q 218 66 264 52\"/><path d=\"M 172 58 Q 218 72 264 58\"/><path d=\"M 172 64 Q 218 78 264 64\"/><path d=\"M 172 70 Q 218 84 264 70\"/><path d=\"M 172 76 Q 218 90 264 76\"/><path d=\"M 172 82 Q 218 96 264 82\"/></g><ellipse cx=\"218\" cy=\"66\" rx=\"33.1\" ry=\"11.5\" transform=\"rotate(38 218 66)\" fill=\"var(--surface, #ffffff)\" stroke=\"none\"/><g transform=\"rotate(38 218 66)\" stroke-width=\"1.7\" opacity=\"0.95\"><path d=\"M 172 56 Q 218 44 264 56\"/><path d=\"M 172 62 Q 218 50 264 62\"/><path d=\"M 172 68 Q 218 56 264 68\"/><path d=\"M 172 74 Q 218 62 264 74\"/><path d=\"M 172 80 Q 218 68 264 80\"/></g><g transform=\"rotate(82 218 66)\" stroke-width=\"1.5\" opacity=\"0.82\"><path d=\"M 174 44 Q 218 54 262 44\"/><path d=\"M 174 50 Q 218 60 262 50\"/><path d=\"M 174 56 Q 218 66 262 56\"/></g></g><ellipse cx=\"218\" cy=\"66\" rx=\"36\" ry=\"32\" fill=\"none\" stroke=\"var(--diagram-warn, #d97706)\" stroke-width=\"2.2\"/></g><defs><clipPath id=\"yb3\"><ellipse cx=\"160\" cy=\"80\" rx=\"44\" ry=\"40\"/></clipPath></defs><g transform=\"rotate(0 160 80)\"><ellipse cx=\"160\" cy=\"80\" rx=\"44\" ry=\"40\" fill=\"var(--surface-alt, #f8fafc)\" stroke=\"#14b8a6\" stroke-width=\"2.2\"/><g clip-path=\"url(#yb3)\" fill=\"none\" stroke=\"#14b8a6\" stroke-linecap=\"round\"><g transform=\"rotate(-32 160 80)\" stroke-width=\"1.6\" opacity=\"0.88\"><path d=\"M 106 66 Q 160 80 214 66\"/><path d=\"M 106 72 Q 160 86 214 72\"/><path d=\"M 106 78 Q 160 92 214 78\"/><path d=\"M 106 84 Q 160 98 214 84\"/><path d=\"M 106 90 Q 160 104 214 90\"/><path d=\"M 106 96 Q 160 110 214 96\"/></g><ellipse cx=\"160\" cy=\"80\" rx=\"40.5\" ry=\"14.4\" transform=\"rotate(38 160 80)\" fill=\"var(--surface-alt, #f8fafc)\" stroke=\"none\"/><g transform=\"rotate(38 160 80)\" stroke-width=\"1.7\" opacity=\"0.95\"><path d=\"M 106 70 Q 160 58 214 70\"/><path d=\"M 106 76 Q 160 64 214 76\"/><path d=\"M 106 82 Q 160 70 214 82\"/><path d=\"M 106 88 Q 160 76 214 88\"/><path d=\"M 106 94 Q 160 82 214 94\"/></g><g transform=\"rotate(82 160 80)\" stroke-width=\"1.5\" opacity=\"0.82\"><path d=\"M 108 58 Q 160 68 212 58\"/><path d=\"M 108 64 Q 160 74 212 64\"/><path d=\"M 108 70 Q 160 80 212 70\"/></g></g><ellipse cx=\"160\" cy=\"80\" rx=\"44\" ry=\"40\" fill=\"none\" stroke=\"#14b8a6\" stroke-width=\"2.2\"/></g></svg>";
  DIAGRAMS["chem-tf-2"] = "<svg class=\"diagram-svg\" viewBox=\"0 0 420 208\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" font-family=\"Inter, system-ui, -apple-system, sans-serif\"><rect x=\"160\" y=\"14\" width=\"100\" height=\"34\" rx=\"6\" fill=\"var(--surface, #ffffff)\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.8\"/><text x=\"210.0\" y=\"36.0\" fill=\"var(--diagram-fg, #1e293b)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">Nguồn điện</text><path d=\"M 160 31 L 78 31 C 28 31, 28 120, 78 120 L 106 120\" fill=\"none\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.8\"/><path d=\"M 260 31 L 342 31 C 392 31, 392 120, 342 120 L 314 120\" fill=\"none\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.8\"/><circle cx=\"160\" cy=\"31\" r=\"3.6\" fill=\"var(--diagram-accent2, #2563eb)\"/><text x=\"148.0\" y=\"24.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"16\" font-weight=\"700\" text-anchor=\"middle\">−</text><circle cx=\"260\" cy=\"31\" r=\"3.6\" fill=\"var(--diagram-warn, #d97706)\"/><text x=\"272.0\" y=\"24.0\" fill=\"var(--diagram-warn, #d97706)\" font-size=\"16\" font-weight=\"700\" text-anchor=\"middle\">+</text><rect x=\"84\" y=\"72\" width=\"252\" height=\"96\" rx=\"4\" fill=\"var(--surface, #ffffff)\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.8\"/><line x1=\"106.0\" y1=\"94.0\" x2=\"106.0\" y2=\"146.0\" stroke=\"var(--diagram-accent2, #2563eb)\" stroke-width=\"2.8\" stroke-linecap=\"round\"/><text x=\"112.0\" y=\"88.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"12\" font-weight=\"700\" text-anchor=\"middle\">cathode</text><text x=\"95.0\" y=\"114.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"15\" font-weight=\"700\" text-anchor=\"middle\">−</text><line x1=\"314.0\" y1=\"94.0\" x2=\"314.0\" y2=\"146.0\" stroke=\"var(--diagram-warn, #d97706)\" stroke-width=\"2.8\" stroke-linecap=\"round\"/><text x=\"308.0\" y=\"88.0\" fill=\"var(--diagram-warn, #d97706)\" font-size=\"12\" font-weight=\"700\" text-anchor=\"middle\">anode</text><text x=\"325.0\" y=\"114.0\" fill=\"var(--diagram-warn, #d97706)\" font-size=\"15\" font-weight=\"700\" text-anchor=\"middle\">+</text><rect x=\"150\" y=\"92\" width=\"10\" height=\"56\" rx=\"2\" fill=\"var(--diagram-accent2, #2563eb)\"/><line x1=\"155.0\" y1=\"150.0\" x2=\"134.0\" y2=\"178.0\" stroke=\"var(--diagram-muted, #64748b)\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><text x=\"134.0\" y=\"195.0\" fill=\"var(--diagram-fg, #1e293b)\" font-size=\"12.5\" font-weight=\"700\" text-anchor=\"middle\">(1)</text><rect x=\"205\" y=\"92\" width=\"10\" height=\"56\" rx=\"2\" fill=\"#14b8a6\"/><line x1=\"210.0\" y1=\"150.0\" x2=\"210.0\" y2=\"178.0\" stroke=\"var(--diagram-muted, #64748b)\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><text x=\"210.0\" y=\"195.0\" fill=\"var(--diagram-fg, #1e293b)\" font-size=\"12.5\" font-weight=\"700\" text-anchor=\"middle\">(2)</text><rect x=\"260\" y=\"92\" width=\"10\" height=\"56\" rx=\"2\" fill=\"var(--diagram-warn, #d97706)\"/><line x1=\"265.0\" y1=\"150.0\" x2=\"286.0\" y2=\"178.0\" stroke=\"var(--diagram-muted, #64748b)\" stroke-width=\"1.4\" stroke-linecap=\"round\"/><text x=\"286.0\" y=\"195.0\" fill=\"var(--diagram-fg, #1e293b)\" font-size=\"12.5\" font-weight=\"700\" text-anchor=\"middle\">(3)</text></svg>";
  DIAGRAMS["chem-sa-2"] = "<svg class=\"diagram-svg\" viewBox=\"0 0 430 168\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" font-family=\"Inter, system-ui, -apple-system, sans-serif\"><line x1=\"22.0\" y1=\"60.0\" x2=\"44.5\" y2=\"73.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"44.5\" y1=\"73.0\" x2=\"67.0\" y2=\"60.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"67.0\" y1=\"60.0\" x2=\"82.1\" y2=\"68.7\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"96.9\" y1=\"68.7\" x2=\"112.0\" y2=\"60.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"112.0\" y1=\"60.0\" x2=\"134.5\" y2=\"73.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"134.5\" y1=\"73.0\" x2=\"149.6\" y2=\"64.3\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"164.4\" y1=\"64.3\" x2=\"179.5\" y2=\"73.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"179.5\" y1=\"73.0\" x2=\"202.0\" y2=\"60.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"202.0\" y1=\"60.0\" x2=\"217.1\" y2=\"68.7\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"231.9\" y1=\"68.7\" x2=\"247.0\" y2=\"60.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"247.0\" y1=\"60.0\" x2=\"269.5\" y2=\"73.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"269.5\" y1=\"73.0\" x2=\"284.6\" y2=\"64.3\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"299.4\" y1=\"64.3\" x2=\"314.5\" y2=\"73.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"314.5\" y1=\"73.0\" x2=\"337.0\" y2=\"60.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"337.0\" y1=\"60.0\" x2=\"350.4\" y2=\"67.7\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"69.2\" y1=\"60.0\" x2=\"69.2\" y2=\"43.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><line x1=\"64.8\" y1=\"60.0\" x2=\"64.8\" y2=\"43.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><text x=\"67.0\" y=\"31.0\" fill=\"var(--danger, #b91c1c)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">O</text><text x=\"89.5\" y=\"77.5\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">N</text><text x=\"89.5\" y=\"92.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">H</text><line x1=\"132.3\" y1=\"73.0\" x2=\"132.3\" y2=\"90.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><line x1=\"136.7\" y1=\"73.0\" x2=\"136.7\" y2=\"90.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><text x=\"134.5\" y=\"110.0\" fill=\"var(--danger, #b91c1c)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">O</text><text x=\"157.0\" y=\"64.5\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">N</text><text x=\"157.0\" y=\"50.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">H</text><line x1=\"204.2\" y1=\"60.0\" x2=\"204.2\" y2=\"43.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><line x1=\"199.8\" y1=\"60.0\" x2=\"199.8\" y2=\"43.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><text x=\"202.0\" y=\"31.0\" fill=\"var(--danger, #b91c1c)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">O</text><text x=\"224.5\" y=\"77.5\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">N</text><text x=\"224.5\" y=\"92.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">H</text><line x1=\"267.3\" y1=\"73.0\" x2=\"267.3\" y2=\"90.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><line x1=\"271.7\" y1=\"73.0\" x2=\"271.7\" y2=\"90.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><text x=\"269.5\" y=\"110.0\" fill=\"var(--danger, #b91c1c)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">O</text><text x=\"292.0\" y=\"64.5\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">N</text><text x=\"292.0\" y=\"50.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">H</text><line x1=\"339.2\" y1=\"60.0\" x2=\"339.2\" y2=\"43.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><line x1=\"334.8\" y1=\"60.0\" x2=\"334.8\" y2=\"43.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><text x=\"337.0\" y=\"31.0\" fill=\"var(--danger, #b91c1c)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">O</text><text x=\"363.5\" y=\"77.5\" fill=\"var(--danger, #b91c1c)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">OH</text><line x1=\"44.5\" y1=\"73.0\" x2=\"44.5\" y2=\"96.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><text x=\"48.5\" y=\"110.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">NH<tspan dy=\"3\" font-size=\"9.5\">2</tspan></text><line x1=\"179.5\" y1=\"73.0\" x2=\"179.5\" y2=\"97.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"179.5\" y1=\"97.0\" x2=\"158.5\" y2=\"109.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"158.5\" y1=\"109.0\" x2=\"158.5\" y2=\"133.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"158.5\" y1=\"133.0\" x2=\"145.7\" y2=\"140.3\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><text x=\"133.5\" y=\"150.0\" fill=\"var(--danger, #b91c1c)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">HO</text><line x1=\"157.4\" y1=\"134.9\" x2=\"170.6\" y2=\"142.4\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><line x1=\"159.6\" y1=\"131.1\" x2=\"172.8\" y2=\"138.6\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><text x=\"182.5\" y=\"151.0\" fill=\"var(--danger, #b91c1c)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">O</text><line x1=\"247.0\" y1=\"60.0\" x2=\"247.0\" y2=\"38.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"247.0\" y1=\"38.0\" x2=\"228.0\" y2=\"27.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"247.0\" y1=\"38.0\" x2=\"266.0\" y2=\"27.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"314.5\" y1=\"73.0\" x2=\"314.5\" y2=\"97.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"314.5\" y1=\"97.0\" x2=\"334.5\" y2=\"109.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"334.5\" y1=\"109.0\" x2=\"354.5\" y2=\"97.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"354.5\" y1=\"97.0\" x2=\"374.5\" y2=\"109.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><line x1=\"374.5\" y1=\"109.0\" x2=\"386.4\" y2=\"101.9\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><text x=\"402.5\" y=\"100.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"13\" font-weight=\"700\" text-anchor=\"middle\">NH<tspan dy=\"3\" font-size=\"9.5\">2</tspan></text></svg>";
  DIAGRAMS["chem-sa-4"] = "<svg class=\"diagram-svg\" viewBox=\"0 0 226 150\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" font-family=\"Inter, system-ui, -apple-system, sans-serif\"><line x1=\"81.4\" y1=\"123.8\" x2=\"100.0\" y2=\"113.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"100.0\" y1=\"113.0\" x2=\"100.0\" y2=\"83.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"100.0\" y1=\"83.0\" x2=\"74.0\" y2=\"68.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"74.0\" y1=\"68.0\" x2=\"48.0\" y2=\"83.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"48.0\" y1=\"83.0\" x2=\"48.0\" y2=\"113.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"48.0\" y1=\"113.0\" x2=\"66.6\" y2=\"123.8\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"81.7\" y1=\"118.4\" x2=\"95.1\" y2=\"110.6\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.7\" stroke-linecap=\"round\"/><line x1=\"95.1\" y1=\"85.4\" x2=\"74.3\" y2=\"73.4\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.7\" stroke-linecap=\"round\"/><line x1=\"52.5\" y1=\"86.0\" x2=\"52.5\" y2=\"110.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"1.7\" stroke-linecap=\"round\"/><text x=\"74.0\" y=\"133.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"14\" font-weight=\"700\" text-anchor=\"middle\">N</text><line x1=\"100.0\" y1=\"83.0\" x2=\"126.0\" y2=\"68.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><polygon points=\"126.0,68.0 107.9,51.2 104.0,56.8\" fill=\"var(--diagram-fg, #1e293b)\"/><text x=\"98.0\" y=\"57.0\" fill=\"var(--diagram-fg, #1e293b)\" font-size=\"14\" font-weight=\"700\" text-anchor=\"middle\">H</text><line x1=\"126.0\" y1=\"68.0\" x2=\"131.0\" y2=\"38.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"131.0\" y1=\"38.0\" x2=\"159.0\" y2=\"30.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"159.0\" y1=\"30.0\" x2=\"177.0\" y2=\"54.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"177.0\" y1=\"54.0\" x2=\"161.4\" y2=\"72.5\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"148.0\" y1=\"76.1\" x2=\"126.0\" y2=\"68.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><line x1=\"160.0\" y1=\"86.5\" x2=\"170.0\" y2=\"105.0\" stroke=\"var(--diagram-fg, #1e293b)\" stroke-width=\"2.0\" stroke-linecap=\"round\"/><text x=\"156.0\" y=\"84.0\" fill=\"var(--diagram-accent2, #2563eb)\" font-size=\"14\" font-weight=\"700\" text-anchor=\"middle\">N</text></svg>";
  DIAGRAMS["bio-tf-5"] = "<svg viewBox=\"0 0 720 340\" width=\"100%\" role=\"img\" aria-label=\"Hình 1 đến Hình 4: Mở rộng học thuyết Mendel\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:720px;font-family:system-ui,sans-serif\">\n  <!-- Panel 1: Trội không hoàn toàn -->\n  <rect x=\"8\" y=\"8\" width=\"344\" height=\"156\" rx=\"10\" fill=\"var(--surface-alt, #182234)\" stroke=\"var(--diagram-muted, #64748b)\" stroke-width=\"1.5\"/>\n  <text x=\"20\" y=\"30\" fill=\"var(--diagram-accent2, #38bdf8)\" font-size=\"13\" font-weight=\"700\">Hình 1: Trội không hoàn toàn (Hoa phấn)</text>\n  <circle cx=\"65\" cy=\"78\" r=\"20\" fill=\"#ef4444\" stroke=\"var(--diagram-fg, #e2e8f0)\" stroke-width=\"1.5\"/>\n  <text x=\"65\" y=\"82\" text-anchor=\"middle\" fill=\"#fff\" font-size=\"11\" font-weight=\"700\">AA</text>\n  <text x=\"65\" y=\"112\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"11\">Hoa đỏ</text>\n  <text x=\"108\" y=\"83\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"16\" font-weight=\"700\">×</text>\n  <circle cx=\"150\" cy=\"78\" r=\"20\" fill=\"#f8fafc\" stroke=\"var(--diagram-muted, #64748b)\" stroke-width=\"1.5\"/>\n  <text x=\"150\" y=\"82\" text-anchor=\"middle\" fill=\"#0f172a\" font-size=\"11\" font-weight=\"700\">aa</text>\n  <text x=\"150\" y=\"112\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"11\">Hoa trắng</text>\n  <path d=\"M185 78 L230 78\" stroke=\"var(--diagram-fg, #e2e8f0)\" stroke-width=\"2\" marker-end=\"url(#bio-arrow)\"/>\n  <circle cx=\"275\" cy=\"78\" r=\"24\" fill=\"#f472b6\" stroke=\"var(--diagram-fg, #e2e8f0)\" stroke-width=\"1.5\"/>\n  <text x=\"275\" y=\"82\" text-anchor=\"middle\" fill=\"#0f172a\" font-size=\"12\" font-weight=\"700\">F₁: Aa</text>\n  <text x=\"275\" y=\"118\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"11\">100% Hoa hồng</text>\n  <text x=\"180\" y=\"146\" text-anchor=\"middle\" fill=\"var(--diagram-muted, #94a3b8)\" font-size=\"11\">Kiểu hình trung gian (F₂: 1 đỏ : 2 hồng : 1 trắng)</text>\n\n  <!-- Panel 2: Tương tác gene màu lông chuột -->\n  <rect x=\"368\" y=\"8\" width=\"344\" height=\"156\" rx=\"10\" fill=\"var(--surface-alt, #182234)\" stroke=\"var(--diagram-muted, #64748b)\" stroke-width=\"1.5\"/>\n  <text x=\"380\" y=\"30\" fill=\"var(--diagram-accent2, #38bdf8)\" font-size=\"13\" font-weight=\"700\">Hình 2: Tương tác gene (Màu lông chuột)</text>\n  <rect x=\"386\" y=\"48\" width=\"90\" height=\"36\" rx=\"6\" fill=\"var(--surface, #0f172a)\" stroke=\"#a16207\" stroke-width=\"1.5\"/>\n  <text x=\"431\" y=\"65\" text-anchor=\"middle\" fill=\"#facc15\" font-size=\"11\" font-weight=\"700\">A-B-</text>\n  <text x=\"431\" y=\"79\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10\">Lông lang (9/16)</text>\n  <rect x=\"495\" y=\"48\" width=\"90\" height=\"36\" rx=\"6\" fill=\"var(--surface, #0f172a)\" stroke=\"#64748b\" stroke-width=\"1.5\"/>\n  <text x=\"540\" y=\"65\" text-anchor=\"middle\" fill=\"#cbd5e1\" font-size=\"11\" font-weight=\"700\">A-bb</text>\n  <text x=\"540\" y=\"79\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10\">Lông đen (3/16)</text>\n  <rect x=\"604\" y=\"48\" width=\"92\" height=\"36\" rx=\"6\" fill=\"var(--surface, #0f172a)\" stroke=\"#e2e8f0\" stroke-width=\"1.5\"/>\n  <text x=\"650\" y=\"65\" text-anchor=\"middle\" fill=\"#f8fafc\" font-size=\"11\" font-weight=\"700\">aaB- / aabb</text>\n  <text x=\"650\" y=\"79\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10\">Lông trắng (4/16)</text>\n  <text x=\"540\" y=\"114\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"11\">Gene không allele (A/a và B/b) cùng quy định</text>\n  <text x=\"540\" y=\"132\" text-anchor=\"middle\" fill=\"var(--diagram-muted, #94a3b8)\" font-size=\"11\">tỉ lệ kiểu hình F₂ = 9 : 3 : 4 (át chế lặn)</text>\n\n  <!-- Panel 3: Đa allele nhóm máu ABO -->\n  <rect x=\"8\" y=\"176\" width=\"344\" height=\"156\" rx=\"10\" fill=\"var(--surface-alt, #182234)\" stroke=\"var(--diagram-muted, #64748b)\" stroke-width=\"1.5\"/>\n  <text x=\"20\" y=\"198\" fill=\"var(--diagram-accent2, #38bdf8)\" font-size=\"13\" font-weight=\"700\">Hình 3: Gene đa allele (Nhóm máu ABO)</text>\n  <text x=\"180\" y=\"220\" text-anchor=\"middle\" fill=\"var(--diagram-warn, #fbbf24)\" font-size=\"11\" font-weight=\"700\">3 allele: Iᴬ = Iᴮ &gt; Iᴼ</text>\n  <rect x=\"24\" y=\"234\" width=\"72\" height=\"44\" rx=\"6\" fill=\"var(--surface, #0f172a)\" stroke=\"#38bdf8\" stroke-width=\"1.2\"/>\n  <text x=\"60\" y=\"253\" text-anchor=\"middle\" fill=\"#38bdf8\" font-size=\"12\" font-weight=\"700\">Nhóm A</text>\n  <text x=\"60\" y=\"269\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10\">IᴬIᴬ, IᴬIᴼ</text>\n  <rect x=\"104\" y=\"234\" width=\"72\" height=\"44\" rx=\"6\" fill=\"var(--surface, #0f172a)\" stroke=\"#34d399\" stroke-width=\"1.2\"/>\n  <text x=\"140\" y=\"253\" text-anchor=\"middle\" fill=\"#34d399\" font-size=\"12\" font-weight=\"700\">Nhóm B</text>\n  <text x=\"140\" y=\"269\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10\">IᴮIᴮ, IᴮIᴼ</text>\n  <rect x=\"184\" y=\"234\" width=\"72\" height=\"44\" rx=\"6\" fill=\"var(--surface, #0f172a)\" stroke=\"#f472b6\" stroke-width=\"1.2\"/>\n  <text x=\"220\" y=\"253\" text-anchor=\"middle\" fill=\"#f472b6\" font-size=\"12\" font-weight=\"700\">Nhóm AB</text>\n  <text x=\"220\" y=\"269\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10\">IᴬIᴮ (đồng trội)</text>\n  <rect x=\"264\" y=\"234\" width=\"72\" height=\"44\" rx=\"6\" fill=\"var(--surface, #0f172a)\" stroke=\"#94a3b8\" stroke-width=\"1.2\"/>\n  <text x=\"300\" y=\"253\" text-anchor=\"middle\" fill=\"#cbd5e1\" font-size=\"12\" font-weight=\"700\">Nhóm O</text>\n  <text x=\"300\" y=\"269\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10\">IᴼIᴼ</text>\n  <text x=\"180\" y=\"308\" text-anchor=\"middle\" fill=\"var(--diagram-muted, #94a3b8)\" font-size=\"11\">6 kiểu gene → 4 kiểu hình nhóm máu</text>\n\n  <!-- Panel 4: Gene đa hiệu -->\n  <rect x=\"368\" y=\"176\" width=\"344\" height=\"156\" rx=\"10\" fill=\"var(--surface-alt, #182234)\" stroke=\"var(--diagram-muted, #64748b)\" stroke-width=\"1.5\"/>\n  <text x=\"380\" y=\"198\" fill=\"var(--diagram-accent2, #38bdf8)\" font-size=\"13\" font-weight=\"700\">Hình 4: Gene đa hiệu (Hồng cầu hình liềm)</text>\n  <rect x=\"386\" y=\"238\" width=\"96\" height=\"42\" rx=\"8\" fill=\"var(--surface, #0f172a)\" stroke=\"#ef4444\" stroke-width=\"1.5\"/>\n  <text x=\"434\" y=\"256\" text-anchor=\"middle\" fill=\"#f87171\" font-size=\"11\" font-weight=\"700\">1 Allele đột biến</text>\n  <text x=\"434\" y=\"271\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10\">(HbS)</text>\n  <path d=\"M484 259 L522 228 M484 259 L522 259 M484 259 L522 290\" stroke=\"var(--diagram-fg, #e2e8f0)\" stroke-width=\"1.5\" marker-end=\"url(#bio-arrow)\"/>\n  <rect x=\"526\" y=\"213\" width=\"168\" height=\"24\" rx=\"4\" fill=\"var(--surface, #0f172a)\" stroke=\"var(--diagram-muted, #64748b)\"/>\n  <text x=\"610\" y=\"229\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10.5\">Hồng cầu biến dạng (hình liềm)</text>\n  <rect x=\"526\" y=\"247\" width=\"168\" height=\"24\" rx=\"4\" fill=\"var(--surface, #0f172a)\" stroke=\"var(--diagram-muted, #64748b)\"/>\n  <text x=\"610\" y=\"263\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10.5\">Thiếu máu, tắc nghẽn mạch</text>\n  <rect x=\"526\" y=\"281\" width=\"168\" height=\"24\" rx=\"4\" fill=\"var(--surface, #0f172a)\" stroke=\"var(--diagram-muted, #64748b)\"/>\n  <text x=\"610\" y=\"297\" text-anchor=\"middle\" fill=\"var(--diagram-fg, #e2e8f0)\" font-size=\"10.5\">Suy tim, tổn thương não/lách</text>\n  <defs>\n    <marker id=\"bio-arrow\" viewBox=\"0 0 10 10\" refX=\"8\" refY=\"5\" markerWidth=\"6\" markerHeight=\"6\" orient=\"auto-start-reverse\">\n      <path d=\"M 0 1 L 10 5 L 0 9 z\" fill=\"var(--diagram-fg, #e2e8f0)\"/>\n    </marker>\n  </defs>\n</svg>";
  DIAGRAMS["tf-25"] = "<table class=\"geo-data-table\"><caption>Bảng nhiệt độ nóng chảy của một số chất</caption><thead><tr><th>Chất</th><th>Nhôm</th><th>Nước đá</th><th>Rượu</th><th>Sắt</th><th>Đồng</th><th>Thủy ngân</th><th>Muối ăn</th></tr></thead><tbody><tr><th scope=\"row\">Nhiệt độ nóng chảy (°C)</th><td>660</td><td>0</td><td>−117</td><td>1535</td><td>1083</td><td>−39</td><td>801</td></tr></tbody></table>";
  DIAGRAMS["tf-26"] = "<table class=\"geo-data-table\"><caption>Bảng nhiệt độ nóng chảy và nhiệt độ sôi của một số chất</caption><thead><tr><th>Chất</th><th>Chì</th><th>Nước</th><th>Oxi</th><th>Rượu</th><th>Thủy ngân</th></tr></thead><tbody><tr><th scope=\"row\">Nhiệt độ nóng chảy (°C)</th><td>327</td><td>0</td><td>−219</td><td>−117</td><td>−39</td></tr><tr><th scope=\"row\">Nhiệt độ sôi (°C)</th><td>1613</td><td>100</td><td>−183</td><td>78</td><td>357</td></tr></tbody></table>";
  DIAGRAMS["tf-36"] = "<table class=\"geo-data-table\"><caption>Bảng nhiệt độ không khí tại Hà Nội trong một ngày mùa đông</caption><thead><tr><th>Giờ</th><th>1h</th><th>4h</th><th>7h</th><th>10h</th><th>13h</th><th>16h</th><th>19h</th><th>22h</th></tr></thead><tbody><tr><th scope=\"row\">Nhiệt độ (°C)</th><td>13</td><td>13</td><td>13</td><td>18</td><td>18</td><td>20</td><td>17</td><td>12</td></tr></tbody></table>";
  DIAGRAMS["tf-81"] = "<table class=\"geo-data-table\"><caption>Bảng thang đo của một số loại nhiệt kế</caption><thead><tr><th>Loại nhiệt kế</th><th>Thủy ngân</th><th>Rượu</th><th>Kim loại</th><th>Y tế</th></tr></thead><tbody><tr><th scope=\"row\">Giới hạn đo (°C)</th><td>−10 đến 110</td><td>−30 đến 60</td><td>0 đến 400</td><td>34 đến 42</td></tr></tbody></table>";
  DIAGRAMS["his-tf-4"] = "<table class=\"geo-data-table\"><caption>Các mốc thắng lợi tiêu biểu trong kháng chiến chống thực dân Pháp (1945–1954)</caption><thead><tr><th>Năm</th><th>Sự kiện / Chiến dịch tiêu biểu</th></tr></thead><tbody><tr><th scope=\"row\">1947</th><td>Chiến dịch Việt Bắc thu – đông</td></tr><tr><th scope=\"row\">1950</th><td>Chiến dịch Biên giới thu – đông (trận mở đầu: Đông Khê)</td></tr><tr><th scope=\"row\">1951</th><td>Đại hội II của Đảng; thành lập Mặt trận Liên Việt</td></tr><tr><th scope=\"row\">1953–1954</th><td>Tiến công chiến lược Đông – Xuân và Chiến dịch Điện Biên Phủ</td></tr></tbody></table>";

  window.QUIZ_DIAGRAMS = DIAGRAMS;
})();
