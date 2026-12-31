(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const menu = $('.world-menu');
  const summary = menu.querySelector('summary');
  const room = $('#room');
  const sound = $('.sound');
  const preview = $('#screening');
  const video = $('#video-home video');
  const tape = $('#tape');
  const cast = $('.cast');
  const bio = $('#case-file');
  const castName = $('.cast-name');

  function setFile(open) {
    bio.hidden = !open;
    castName.setAttribute('aria-expanded', String(open));
  }

  function dismiss(event) {
    if (!menu.contains(event.target)) menu.open = false;
    if (!cast.contains(event.target)) setFile(false);
  }
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('focusin', dismiss);
  menu.addEventListener('click', event => {
    if (event.target.closest('a,button')) {
      menu.open = false;
      summary.focus({preventScroll:true});
    }
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (menu.open) { menu.open = false; summary.focus(); }
    if (!bio.hidden) { setFile(false); castName.focus(); }
  });

  // Each portrait and its story lead to one of the recordings.
  const people = [
    {
      name:'The Voice', src:'assets/anamnesis/house.jpg', shot:'',
      alt:$('.portrait').alt, key:'02',
      note:'David stopped halfway through a line to check the level. Someone in the back row sang the rest. He hadn’t written it yet.'
    },
    {
      name:'The Handler', src:'anamnesis-live/art/david.jpg', shot:'handler',
      alt:'David at the desk with the tape recorder', key:'01',
      note:'They gave David the recorder because he knew how to fix it. When he opened the case, the first tape was already running.'
    },
    {
      name:'The Choir', src:'anamnesis-live/art/choir.jpg', shot:'choir',
      alt:'The nine members of the choir in black and gold', key:'03',
      note:'Nine voices watch from the bridge. They stop counting at three. Listen for the person in the room who keeps going.'
    }
  ];
  let person = 0;
  const portrait = $('.portrait');
  function showPerson(delta) {
    person = (person + delta + people.length) % people.length;
    const entry = people[person];
    if (delta) {
      portrait.classList.remove('reveal');
      portrait.onload = () => portrait.classList.add('reveal');
      if (entry.shot) portrait.dataset.cast = entry.shot;
      else delete portrait.dataset.cast;
      portrait.alt = entry.alt;
      portrait.src = entry.src;
    }
    $('.cast-name small').textContent = '0' + (person+1) + ' / 03';
    $('.cast-name b').textContent = entry.name;
    $('#case-file p').textContent = entry.note;
    $('#case-file a').textContent = 'Open Fragment ' + entry.key + ' →';
    $('#case-file a').href = '#fragment-' + entry.key;
  }
  $('#cast-back').onclick = () => showPerson(-1);
  $('#cast-forward').onclick = () => showPerson(1);
  castName.onclick = () => setFile(bio.hidden);
  $('#case-file a').onclick = () => setFile(false);
  showPerson(0);
  cast.hidden = false;

  if (!reduced.matches) {
    const particles = $('.motes');
    for (let i = 0; i < 46; i++) {
      const mote = document.createElement('i');
      mote.style.left = Math.random() * 100 + '%';
      mote.style.top = Math.random() * 110 + '%';
      mote.style.animationDuration = (7 + 10 * Math.random()) + 's';
      mote.style.animationDelay = -16 * Math.random() + 's';
      particles.appendChild(mote);
    }
    const visibility = new IntersectionObserver(([entry]) => {
      particles.hidden = !entry.isIntersecting;
    });
    visibility.observe($('#anamnesis'));
  }

  // Only one source plays at a time. No media starts on arrival.
  const film = $('#short');
  const media = [room, video, tape, film];
  const silenceOthers = active => media.forEach(item => {
    if (item !== active) item.pause();
  });
  for (const item of media) item.addEventListener('play', () => {
    if (!item.paused) silenceOthers(item);
  });
  window.addEventListener('pagehide', () => silenceOthers(null));
  function roomState() {
    sound.setAttribute('aria-pressed', String(!room.paused));
    $('.sound-label').textContent = room.paused ? 'Ambience off' : 'Ambience on';
    sound.title = room.paused ? 'Turn on room ambience' : 'Turn off room ambience';
  }
  room.onplay = room.onpause = roomState;
  room.volume = .65;
  sound.onclick = () => {
    if (!room.paused) return room.pause();
    silenceOthers(room);
    room.play().catch(error => {
      if (error.name !== 'AbortError') {
        roomState();
        $('.sound-label').textContent = 'Try again';
        sound.title = 'Ambience unavailable. Try again.';
        room.load();
      }
    });
  };
  sound.hidden = false;

  // Move the same player into a lightbox so the preview retains its position.
  if (preview.showModal) {
    $('#open-preview').onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      silenceOthers(video);
      $('#video-slot').appendChild(video);
      preview.showModal();
      video.play().catch(() => {}); // Native controls remain available.
    };
    preview.querySelector('button').onclick = () => preview.close();
    preview.onclick = event => {
      if (event.target === preview) preview.close();
    };
    preview.onclose = () => {
      video.pause();
      $('#video-home').appendChild(video);
    };
  }

  // The five excerpts share one player. No excerpt is fetched until chosen.
  const cinema = $('#file-player');
  if (cinema.showModal) {
    const files = Array.from(document.querySelectorAll('.file'));
    const panels = Array.from(cinema.querySelectorAll('.context'));
    const [back, next] = cinema.querySelectorAll('.film-nav button');
    let active = 0;
    function screen(index) {
      active = (index + files.length) % files.length;
      const title = panels[active].querySelector('h2').textContent;
      panels.forEach((panel,i) => { panel.hidden = i !== active; });
      if (!cinema.open) cinema.showModal();
      film.setAttribute('aria-label', title + ' • Captioned short film');
      cinema.setAttribute('aria-label', title + ' • The Witness Files');
      silenceOthers(film);
      film.src = files[active].href;
      film.play().catch(() => {}); // Playback remains available through native controls.
    }
    for (const trigger of document.querySelectorAll('[data-file]')) {
      trigger.setAttribute('aria-haspopup','dialog');
      trigger.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        screen(Number(trigger.dataset.file)-1);
      };
    }
    back.onclick = () => screen(active-1);
    next.onclick = () => screen(active+1);
    cinema.querySelector('.close-file').onclick = () => cinema.close();
    cinema.onclick = event => {
      if (event.target === cinema || event.target.closest('a')) cinema.close();
    };
    cinema.onclose = () => {
      if (cinema.open) return;
      film.pause();
      film.removeAttribute('src');
      film.load();
    };
  }

  // Native disclosures work without script. Direct links reveal the correct topic.
  const sets = Array.from(document.querySelectorAll('.qa-set'));
  const topics = Array.from(document.querySelectorAll('.topics button'));
  const guide = $('#faq');
  function selectTopic(i) {
    sets.forEach((set,j) => { set.hidden = i !== j; });
    topics.forEach((btn,j) => btn.setAttribute('aria-pressed',String(i === j)));
    const img = guide.querySelector('img');
    const path = 'anamnesis-live/art/' + sets[i].dataset.art + '.jpg';
    if (img.getAttribute('src') !== path) img.src = path;
  }
  topics.forEach((button,i) => {
    button.onclick = () => {
      selectTopic(i);
      if (location.hash.startsWith('#q-')) history.replaceState(history.state, '', '#faq');
    };
  });
  selectTopic(0);
  $('.topics').hidden = false;
  function openDetail(hash, scroll) {
    if (hash === '#touring') $('#touring').open = true;
    if (!hash.startsWith('#q-')) return;
    const answer = document.getElementById(hash.slice(1));
    if (!answer?.matches('.answer')) return;
    const set = answer.parentElement;
    selectTopic(sets.indexOf(set));
    set.querySelectorAll('.answer').forEach(row => { row.open = row === answer; });
    if (scroll) {
      const destination = answer === set.firstElementChild ? guide : answer;
      destination.scrollIntoView({block:'start'});
      answer.querySelector('summary').focus({preventScroll:true});
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
      openDetail(link.hash, link.hash === location.hash);
  });
  window.addEventListener('hashchange', () => openDetail(location.hash,true));
  openDetail(location.hash,false);

  // Use the show's own running order for the player, scene targets and times.
  if (!Array.isArray(window.BOOK)) return;
  const songs = window.BOOK.filter(cue => cue.phase === 'song');
  const stills = {
    '01':'print', '02':'guitar', '03':'c6', '04':'tape', '05':'three',
    '06':'palm', '07':'l4', '08':'l1', '09':'mist', '10':'archive',
    '11':'echo', '12':'radio', '13':'corridor', '14':'deal', '15':'empty',
    '16':'c5', '17':'david', '18':'demand', '19':'reel', '20':'erase',
    '21':'phones', '22':'veil', '23':'seed', '24':'name', '25':'eye', E:'cabin'
  };
  const keyOf = song => song.key === 'E' ? 'whiteout' : song.key;
  const format = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  const play = $('#play');
  const scrub = $('#scrub');
  const list = $('.tapes');
  const clue = $('#email-clue');
  const status = $('#deck-status');
  const svg = $('.wave svg');
  const rows = [];
  let selected = -1;
  let peaks = {};
  let filter = 'All';
  let copyTimer;
  let lastClue = '';

  function insertIcon(button) {
    const icon = play.querySelector('svg').cloneNode(true);
    button.appendChild(icon);
  }
  function sync() {
    const playing = !tape.paused && !tape.ended;
    const title = songs[selected].title;
    play.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + title);
    play.querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play');
    rows.forEach((row,i) => {
      const audible = i === selected && playing;
      row.setAttribute('aria-current', String(i === selected));
      row.setAttribute('aria-label', (audible ? 'Pause ' : 'Play ') + row.dataset.track);
      row.querySelector('use').setAttribute('href', audible ? '#i-pause' : '#i-play');
    });
  }

  function recordingURL(index, second=0) {
    const tag = '#fragment-' + keyOf(songs[index]);
    return new URL('/' + tag + (second > 0 ? '-t' + second : ''),location.origin).href;
  }
  function addressClue(seconds) {
    const second = Math.floor(seconds);
    const url = recordingURL(selected,second);
    if (lastClue === url) return;
    lastClue = url;
    const song = songs[selected];
    const key = song.key === 'E' ? 'Encore' : 'Fragment ' + song.key;
    const title = key + ' • ' + song.title + ' at ' + format(second);
    const body = title + '\r\n' + url + '\r\n\r\nHere’s what I heard…\r\n';
    clue.href = 'mailto:woa@4ourmedia.com?subject=' + encodeURIComponent('ANAMNESIS • ' + title) + '&body=' + encodeURIComponent(body);
  }
  clue.onclick = () => { tape.pause(); addressClue(tape.currentTime); };
  function progress() {
    const seconds = tape.currentTime || 0;
    addressClue(seconds);
    const length = Number.isFinite(tape.duration) && tape.duration > 0 ? tape.duration : songs[selected].dur;
    scrub.max = length;
    scrub.value = seconds;
    scrub.setAttribute('aria-valuetext', format(seconds) + ' of ' + format(length));
    $('#elapsed').textContent = format(seconds);
    $('#duration').textContent = format(length);
    const bars = svg.children;
    const position = Math.round(bars.length * seconds / length);
    for (let i=0; i<bars.length; i++) bars[i].classList.toggle('played', i < position);
  }
  function waveform() {
    const data = peaks[songs[selected].key] || [];
    const bars = data.map((height,i) => {
      const bar = document.createElementNS('http://www.w3.org/2000/svg','rect');
      bar.setAttribute('x', String(4*i));
      bar.setAttribute('y', String(50-height/2));
      bar.setAttribute('width','2.5');
      bar.setAttribute('height', String(height));
      return bar;
    });
    svg.replaceChildren(...bars);
    progress();
  }
  function revealSong() {
    const row = rows[selected];
    const distance = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (distance < 0 || distance + row.offsetHeight > list.clientHeight)
      list.scrollTop += distance - (list.clientHeight - row.offsetHeight)/2;
  }
  function filterList(act) {
    filter = act;
    for (const btn of $('.filters').children) btn.setAttribute('aria-pressed', String(btn.dataset.act === act));
    rows.forEach((row,i) => row.hidden = act !== 'All' && songs[i].act !== act);
    list.scrollTop = 0;
  }
  function failed() { status.textContent = 'Couldn’t load. Press play to retry.'; sync(); }
  function start() {
    silenceOthers(tape);
    if (tape.error) tape.load();
    tape.play().catch(error => {
      if (error.name !== 'AbortError') failed();
    });
  }
  function choose(index, autoplay = false) {
    const song = songs[index];
    if (index !== selected) {
      if (selected >= 0 && location.hash.startsWith('#fragment-') &&
          !location.hash.startsWith('#fragment-' + keyOf(song) + '-t')) {
        history.replaceState(history.state, '', '#fragment-' + keyOf(song));
      }
      clearTimeout(copyTimer);
      $('#copy-song span').textContent = 'Copy link';
      tape.pause();
      selected = index;
      tape.preload = 'none';
      tape.src = '/anamnesis-live/' + song.file;
      status.textContent = '';
      $('#track-key').textContent = song.key === 'E' ? 'Unnumbered encore' : 'Act ' + song.act + '   /   Fragment ' + song.key;
      $('#track-title').textContent = song.title;
      $('#still').src = '/anamnesis-live/art/' + stills[song.key] + '.jpg';
      $('#scene').href = '/anamnesis-live/?fragment=' + keyOf(song);
      $('#scene').setAttribute('aria-label','Start the show at ' + song.title);
      waveform();
      sync();
    }
    if (filter !== 'All' && song.act !== filter) filterList('All');
    revealSong();
    if (autoplay) start();
  }
  function toggle() {
    if (tape.paused) start();
    else tape.pause();
  }
  function step(delta) {
    const position = (selected + delta + songs.length) % songs.length;
    choose(position, !tape.paused);
  }

  for (const act of ['All','I','II','III','IV','Encore']) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = act.startsWith('I') ? 'Act ' + act : act;
    btn.dataset.act = act;
    btn.onclick = () => filterList(act);
    $('.filters').appendChild(btn);
  }
  songs.forEach((song,i) => {
    const row = document.createElement('button');
    row.dataset.track = (song.key === 'E' ? 'Encore' : 'Fragment ' + song.key) + ', ' + song.title;
    row.type = 'button';
    row.appendChild(document.createElement('small')).textContent = song.key === 'E' ? 'EN' : song.key;
    row.appendChild(document.createElement('span')).textContent = song.title;
    row.appendChild(document.createElement('small')).textContent = format(song.dur);
    insertIcon(row);
    row.onclick = () => i === selected ? toggle() : choose(i, true);
    list.appendChild(row);
    rows.push(row);
  });
  tape.onplay = sync;
  tape.onpause = () => { if (!tape.error) status.textContent = ''; sync(); };
  tape.onwaiting = () => { if (!tape.paused) status.textContent = 'Buffering…'; };
  tape.onplaying = () => { status.textContent = ''; sync(); };
  tape.ontimeupdate = tape.onloadedmetadata = progress;
  tape.onerror = failed;
  tape.onended = () => {
    if (selected < songs.length - 1) choose(selected + 1,true);
    else sync();
  };
  scrub.oninput = () => {
    const target = scrub.valueAsNumber;
    if (!tape.readyState) tape.preload = 'metadata';
    tape.currentTime = target;
    progress();
  };
  play.onclick = toggle;
  $('#prev-track').onclick = () => step(-1);
  $('#next-track').onclick = () => step(1);
  $('#random').onclick = () => step(1 + Math.floor(Math.random() * (songs.length-1)));

  $('#copy-song').onclick = async () => {
    const index = selected;
    const url = recordingURL(index);
    try {
      await navigator.clipboard.writeText(url);
      if (index !== selected) return;
      $('#copy-song span').textContent = 'Link copied';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { $('#copy-song span').textContent = 'Copy link'; }, 2200);
    } catch {
      window.prompt('Copy this recording link', url);
    }
  };

  // A Witness card or a cast note selects a recording without auto-playing it.
  function fromHash(hash) {
    const parts = hash.match(/^#fragment-(\d\d|whiteout)(?:-t(\d{1,4}))?$/);
    if (!parts) return;
    const index = songs.findIndex(song => parts[1] === keyOf(song));
    if (index < 0) return;
    choose(index);
    if (parts[2]) {
      tape.pause();
      tape.preload = 'metadata';
      tape.currentTime = Math.min(Number(parts[2]),Math.floor(songs[index].dur));
      progress();
    }
    const distance = play.getBoundingClientRect().bottom - $('#music').getBoundingClientRect().top;
    const head = $('header').offsetHeight;
    if (distance + head + 22 > window.innerHeight) {
      $('.record').scrollIntoView({block:'end'});
    } else {
      $('#music').scrollIntoView({block:'start'});
    }
    play.focus({preventScroll:true});
  }
  window.addEventListener('hashchange', () => fromHash(location.hash));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#fragment-"]');
    if (link && link.hash === location.hash) fromHash(location.hash);
  });
  $('#deck').hidden = false;
  $('#order-fallback').hidden = true;
  filterList('All');
  choose(0);
  fromHash(location.hash);
  fetch('/assets/anamnesis/peaks.json')
    .then(response => response.json())
    .then(values => { peaks = values; waveform(); })
    .catch(() => {}); // The seek bar works without the decorative waveform.
})();
