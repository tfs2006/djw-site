(() => {
  'use strict';
  const dialog = document.getElementById('witness');
  if (!dialog?.showModal) return;

  dialog.innerHTML = `
    <div class="w-sheet">
      <div class="w-title">
        <h2 id="witness-heading" tabindex="-1" autofocus>Your Witness card</h2>
        <button type="button" class="w-close" aria-label="Close Witness card">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>
        </button>
      </div>
      <canvas width="1680" height="780" role="img"></canvas>
      <div class="w-fields">
        <div>
          <label for="w-alias">Alias <span>(optional)</span></label>
          <input id="w-alias" maxlength="24" placeholder="Anonymous" autocomplete="off" spellcheck="false">
        </div>
        <div>
          <label for="w-fragment">Fragment</label>
          <div class="w-pick">
            <select id="w-fragment"></select>
            <button type="button" class="w-roll" aria-label="Pick a random fragment" title="Pick a random fragment">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h3q3 0 5 4l4 6q1.5 2 4 2h4m-4-4 4 4-4 4M2 18h3q2 0 4-3m5-6q1-3 4-3h4m-4-4 4 4-4 4"/></svg>
            </button>
          </div>
        </div>
      </div>
      <div class="w-actions">
        <button type="button" class="w-save">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5"/></svg>
          Download PNG
        </button>
        <a><span aria-live="polite"></span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
        </a>
      </div>
      <p>Your alias stays in this tab.</p>
    </div>`;

  const find = selector => dialog.querySelector(selector);
  const input = find('input');
  const select = find('select');
  const link = find('a');
  const canvas = find('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const songs = Array.from({ length: 25 }, (_, index) => {
    const key = String(index + 1).padStart(2, '0');
    const song = window.BOOK?.find(entry => entry.phase === 'song' && entry.key === key);
    select.add(new Option(song ? `${key} · ${song.title}` : key, key));
    return song || { key, title: 'The Live Transmission' };
  });

  const gold = '#daba82';
  const ivory = '#f5eede';
  const ink = '#121417';
  const mono = 'Consolas, "Courier New", monospace';
  const display = 'Cinzel, Georgia, serif';
  const tau = 2 * Math.PI;

  function stroke(path, color = gold, width = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(path));
  }

  function type(text, x, y, font, color, tracking = 0, width = 1100) {
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.letterSpacing = tracking + 'px';
    ctx.fillText(text, x + tracking / 2, y, width);
  }

  // Draw one engraved plate per opening. Only the lettering changes on input.
  function plate() {
    ctx.save();
    const glow = ctx.createRadialGradient(630, 380, 25, 630, 380, 710);
    glow.addColorStop(0, '#32302a');
    glow.addColorStop(0.65, '#16191b');
    glow.addColorStop(1, '#090b0e');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1260, 780);
    const foil = ctx.createLinearGradient(1260, 0, 1680, 780);
    foil.addColorStop(0, '#d3a76b');
    foil.addColorStop(0.46, '#fae6bd');
    foil.addColorStop(1, '#c5985d');
    ctx.fillStyle = foil;
    ctx.fillRect(1260, 0, 420, 780);
    // Incised frame and perforation
    stroke('M110 30H1150Q1150 110 1230 110V670Q1150 670 1150 750H110Q110 670 30 670V110Q110 110 110 30Z');
    stroke('M17 17H1243V763H17Z', gold, 3);
    stroke('M1280 17H1663V763H1280Z M1292 29H1651V751H1292Z', ink);
    for (const x of [56, 1204]) {
      for (const y of [56, 724]) {
        ctx.fillStyle = gold;
        ctx.fill(new Path2D(`M${x} ${y - 25} l5 20 20 5 -20 5 -5 20 -5 -20 -20 -5 20 -5Z`));
      }
    }
    ctx.setLineDash([12, 11]);
    stroke('M1260 0V780', '#896b43', 5);
    ctx.setLineDash([]);
    ctx.globalCompositeOperation = 'destination-out';
    for (const y of [0, 780]) {
      ctx.beginPath();
      ctx.arc(1260, y, 45, 0, tau);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // Interlaced waveforms converge on the eye of the Voice.
    ctx.translate(630, 388);
    for (let n = -12; n <= 12; n++) {
      const h = n * 12;
      stroke(`M-600 ${h} Q-475 ${-h * 1.8} -350 0 T-100 0 M600 ${h} Q475 ${-h * 1.8} 350 0 T100 0`, '#daba8277', 1.4);
    }
    for (let n = 0; n < 120; n++) {
      const length = n % 5 === 0 ? 151 : 132;
      stroke(`M0 114V${length}`, gold, n % 5 === 0 ? 3 : 1.5);
      ctx.rotate(tau / 120);
    }
    for (const radius of [97, 102, 136]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, tau);
      ctx.stroke();
    }
    const eye = new Path2D('M-187 0Q0 -156 187 0Q0 156 -187 0Z');
    ctx.fillStyle = ink;
    ctx.fill(eye);
    ctx.lineWidth = 5;
    ctx.stroke(eye);
    for (let n = 0; n < 84; n++) {
      stroke(`M0 ${n % 3 ? 30 : 40}V70`, gold, 2.6);
      ctx.rotate(tau / 84);
    }
    ctx.shadowColor = '#ff3017';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ff5740';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, tau);
    ctx.fill();
    ctx.restore();
  }

  let background;
  function render() {
    if (!background) return;
    const { key, title, act } = songs[select.selectedIndex];
    const alias = input.value.trim() || 'Anonymous';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(background, 0, 0);
    type('DAVID J WOODBURY', 630, 92, '30px ' + mono, gold, 8);
    type('ANAMNESIS', 630, 206, '500 114px ' + display, ivory, 13);
    type('WITNESS', 630, 593, '34px ' + mono, gold, 10);
    type(alias, 630, 688, 'italic 84px Georgia, serif', ivory, 0, 988);
    type('FRAGMENT', 1470, 128, '35px ' + mono, ink, 6);
    type(key, 1470, 356, '500 224px ' + display, ink, 0, 308);
    stroke('M1340 401H1600 M1340 580H1600', ink);
    // Balance longer song titles over two lines on the stub.
    const distance = index => Math.abs(index - title.length / 2);
    const spaces = Array.from(title.matchAll(/ /g), match => match.index);
    const middle = spaces.sort((a, b) => distance(a) - distance(b))[0];
    const lines = title.length > 12 && middle ? [title.slice(0, middle), title.slice(middle + 1)] : [title];
    lines.forEach((line, i) => type(line, 1470, (lines.length === 1 ? 506 : 479) + i * 53, 'italic 47px Georgia, serif', ink, 0, 307));
    type(act ? `ACT ${act}  ·  03:33` : '03:33', 1470, 668, '32px ' + mono, ink, 2, 307);
    canvas.setAttribute('aria-label', `ANAMNESIS Witness card for ${alias}, Fragment ${key}, ${title}`);
    if (link.hash !== '#fragment-' + key) {
      select.title = title;
      link.href = '#fragment-' + key;
      link.querySelector('span').textContent = 'Open Fragment ' + key;
    }
  }

  function open() {
    dialog.showModal();
    plate();
    background = canvas.cloneNode();
    background.getContext('2d', { willReadFrequently: true }).drawImage(canvas, 0, 0);
    render();
    document.fonts?.ready.then(() => { if (dialog.open) render(); });
  }

  input.addEventListener('input', render);
  select.addEventListener('change', render);
  find('.w-roll').addEventListener('click', () => {
    select.selectedIndex = (select.selectedIndex + 1 + Math.floor(Math.random() * 24)) % 25;
    render();
  });
  find('.w-save').addEventListener('click', () => {
    const file = document.createElement('a');
    file.download = `anamnesis-witness-${select.value}.png`;
    // Keep the download inside the user gesture, including in mobile browsers.
    file.href = canvas.toDataURL();
    file.click();
  });
  link.addEventListener('click', () => dialog.close());
  find('.w-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { if (!dialog.open) background = null; });
  document.querySelectorAll('[data-witness]').forEach(button => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', open);
    button.hidden = false;
  });
})();
