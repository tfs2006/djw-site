(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const pieces = all('[data-category]');
  const filters = $('.filters');
  filters.hidden = false;
  for (const button of all('button', filters)) {
    button.onclick = () => {
      const filter = button.dataset.filter;
      for (const other of all('button', filters)) other.setAttribute('aria-pressed', other === button);
      for (const piece of pieces) piece.hidden = filter !== 'all' && piece.dataset.category !== filter;
      $('#results').textContent = pieces.filter(piece => !piece.hidden).length + ' pieces shown';
    };
  }

  // Leave real store and MP4 links available on browsers without dialog support.
  const look = $('#look');
  if (!look.showModal) return;
  const player = $('#player');
  const video = $('video', player);
  for (const dialog of [look, player]) {
    $('.close', dialog).onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  }

  function showPiece(id) {
    const piece = document.getElementById(id);
    const source = $('h3 a', piece);
    const photo = $('.large', look);
    const flip = $('#flip');
    const { detail, label } = piece.dataset;
    const front = $('.picture img', piece);
    function changePhoto(showDetail) {
      photo.src = showDetail ? 'media/' + detail + '.webp' : front.src;
      photo.alt = showDetail ? source.textContent.trim() + ' — ' + label : front.alt;
      flip.textContent = showDetail ? 'Full view' : label;
      flip.onclick = () => changePhoto(!showDetail);
    }
    flip.hidden = !detail;
    changePhoto(false);
    $('#look-title').textContent = source.textContent;
    $('.tiny', look).textContent = $('.type', piece).textContent;
    $('.description', look).textContent = $('.story p', piece).textContent;
    $('.buy', look).href = source.href;
    $('.buy span', look).textContent = 'Shop now · ' + $('.price', piece).textContent + ' USD';
    $('.listen', look).replaceChildren($('.story a', piece).cloneNode(true));
    look.showModal();
    look.scrollTop = 0;
  }
  $('.pins').hidden = false;
  for (const button of all('[data-look]')) {
    button.hidden = false;
    button.onclick = () => showPiece(button.dataset.look);
  }

  // Times are seconds in the published cuts.
  const edits = {
    collection: [[0,'voice'],[4.98,'chair'],[8.51,'tape'],[10.02,'device'],[13.08,'whiteout'],
      [16.26,'admit'],[18.30,'eye'],[20.39,'seal'],[21.91,'archive']],
    scan: [[0,'device'],[10.42,'archive']],
    whiteout: [[0,'whiteout']]
  };
  const lastShot = { collection: 24.51, scan: 16.27, whiteout: 15 };
  const fallback = $('#fallback');
  const reel = $('.reel', player);
  let follow = true;
  for (const event of ['pointerdown', 'touchstart', 'wheel', 'focusin']) {
    reel.addEventListener(event, () => { follow = false; }, { passive: true });
  }
  const play = () => video.play().catch(() => {
    // Native controls remain available when automatic playback is blocked.
    if (video.error) fallback.hidden = false;
  });
  video.onerror = () => { if (player.open) fallback.hidden = false; };

  function cueRow([start, id]) {
    const piece = document.getElementById(id);
    const row = document.createElement('li');
    const seek = document.createElement('button');
    const shop = $('h3 a', piece).cloneNode(true);
    const name = shop.textContent.trim();
    const thumb = $('.picture img', piece).cloneNode();
    thumb.alt = '';
    shop.prepend(thumb);
    shop.setAttribute('aria-label', 'Shop ' + name);
    const time = '0:' + String(Math.round(start)).padStart(2, '0');
    seek.type = 'button';
    seek.append($('.trailer svg').cloneNode(true), time);
    seek.setAttribute('aria-label', 'Replay ' + name + ' at ' + time);
    seek.onclick = () => {
      video.currentTime = start + 0.05;
      play();
    };
    row.append(seek, shop);
    return row;
  }

  function showFilm(link) {
    const key = link.dataset.film;
    const cues = edits[key];
    const rows = cues.map(cueRow);
    let previous = -1;
    follow = key === 'collection' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('#film-title').textContent = $('.film[data-film="' + key + '"] strong').textContent;
    $('ol', player).replaceChildren(...rows);
    $('#help').textContent = {
      collection: 'Tap a time to replay a scene or a name to shop.',
      scan: 'Scan at 0:05 for the song or 0:13 for the full show. On one device? Use the links below.',
      whiteout: 'Look for the warning on the left sleeve at 0:09.'
    }[key];
    const extras = key === 'scan' ? ['device', 'archive'] : key === 'whiteout' ? ['whiteout'] : [];
    $('#extras').replaceChildren(...extras.map(id => $('#' + id + ' .story a').cloneNode(true)));
    video.ontimeupdate = () => {
      const time = video.currentTime;
      const active = cues.findIndex(([start], i) => time >= start &&
        time < (cues[i+1] ? cues[i+1][0] : lastShot[key]));
      if (active === previous) return;
      if (previous >= 0) rows[previous].removeAttribute('data-active');
      previous = active;
      if (active < 0) return;
      const row = rows[active];
      row.setAttribute('data-active', '');
      if (!follow || reel.scrollHeight <= reel.clientHeight) return;
      const view = reel.getBoundingClientRect();
      const box = row.getBoundingClientRect();
      if (box.bottom > view.bottom || box.top < view.top) {
        reel.scrollTop += box.top - view.top - (view.height - box.height) / 2;
      }
    };
    fallback.hidden = true;
    $('a', fallback).href = link.href;
    const captions = document.createElement('track');
    captions.kind = 'captions';
    captions.label = 'English';
    captions.srclang = 'en';
    captions.src = 'media/' + key + '.vtt';
    video.replaceChildren(captions);
    video.src = link.href;
    player.showModal();
    reel.scrollTop = 0;
    play();
  }
  for (const link of all('a[data-film]')) {
    link.onclick = event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      showFilm(link);
    };
  }
  player.onclose = () => {
    video.pause();
    video.ontimeupdate = null;
    video.removeAttribute('src');
    video.replaceChildren();
    video.load();
  };
  window.addEventListener('pagehide', () => video.pause());
})();
