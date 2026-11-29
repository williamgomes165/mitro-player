(function () {
  'use strict';

  var CONTROLS_VIDEO = ['play-large', 'play', 'progress', 'current-time', 'duration', 'mute', 'volume', 'captions', 'settings', 'pip', 'airplay', 'fullscreen'];
  var CONTROLS_VIDEO_DL = ['play-large', 'play', 'progress', 'current-time', 'duration', 'mute', 'volume', 'captions', 'settings', 'pip', 'airplay', 'download', 'fullscreen'];
  var CONTROLS_AUDIO = ['play', 'progress', 'current-time', 'duration', 'mute', 'volume', 'settings'];
  var PLYR_OPTS = { storage: { enabled: true, key: 'mitro-plyr' } };
  var L10N = window.MitroPlayerL10n || {};
  function tr(key, fallback) { return L10N[key] || fallback; }

  /* ---------- WebVTT parsing (captions, transcripts, chapters, descriptions) ---------- */

  function toSeconds(t) {
    var parts = t.trim().split(':');
    var secs = 0;
    for (var i = 0; i < parts.length; i++) { secs = secs * 60 + parseFloat(parts[i]); }
    return isNaN(secs) ? 0 : secs;
  }

  function parseVTT(text) {
    var cues = [];
    var blocks = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n\n');
    blocks.forEach(function (block) {
      var lines = block.split('\n').filter(function (l) { return l.trim() !== ''; });
      var timing = -1;
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].indexOf('-->') !== -1) { timing = i; break; }
      }
      if (timing === -1) { return; }
      var sides = lines[timing].split('-->');
      if (sides.length < 2) { return; }
      var body = lines.slice(timing + 1).join(' ')
        .replace(/<[^>]*>/g, '')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .trim();
      cues.push({ start: toSeconds(sides[0]), end: toSeconds(sides[1].trim().split(' ')[0]), text: body });
    });
    return cues;
  }

  function fetchCues(url) {
    return fetch(url, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) { throw new Error('fetch failed'); } return r.text(); })
      .then(parseVTT)
      .catch(function () { return null; });
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function cueAt(cues, t) {
    for (var i = 0; i < cues.length; i++) {
      if (t >= cues[i].start && t < cues[i].end) { return i; }
    }
    return -1;
  }

  /* ---------- Player construction ---------- */

  function controlsFor(el) {
    if (el.tagName === 'AUDIO') { return CONTROLS_AUDIO; }
    if (el.tagName === 'VIDEO') { return CONTROLS_VIDEO_DL; }
    return CONTROLS_VIDEO;
  }

  function identityFor(el, provider, id) {
    if (provider && id) { return provider + ':' + id; }
    if (el && (el.tagName === 'VIDEO' || el.tagName === 'AUDIO')) {
      var srcEl = el.querySelector('source');
      return 'file:' + (el.getAttribute('src') || (srcEl ? srcEl.getAttribute('src') : '') || '');
    }
    if (el && el.dataset) { return (el.dataset.plyrProvider || 'embed') + ':' + (el.dataset.plyrEmbedId || ''); }
    return '';
  }

  function initMedia(root, state) {
    root.querySelectorAll('.wng-media').forEach(function (el) {
      if (el.dataset.wngInit) { return; }
      el.dataset.wngInit = '1';
      state.isAudio = el.tagName === 'AUDIO';
      state.mediaKey = identityFor(el);
      var opts = { controls: controlsFor(el), ratio: (root.dataset.ratio || '16:9').replace('/', ':') };
      for (var k in PLYR_OPTS) { opts[k] = PLYR_OPTS[k]; }
      var player = new Plyr(el, opts);
      state.player = player;
      bindPlayer(root, state);
      setupPreview(root, state, el);
    });
  }

  function loadEmbed(root, state, provider, id, autoplay) {
    var stage = root.querySelector('.wng-stage');
    if (!stage) { return null; }
    stage.hidden = false;
    stage.innerHTML = '';
    var div = document.createElement('div');
    div.className = 'plyr__video-embed wng-media';
    div.setAttribute('data-plyr-provider', provider);
    div.setAttribute('data-plyr-embed-id', id);
    stage.appendChild(div);
    state.isAudio = false;
    state.mediaKey = identityFor(null, provider, id);
    state.restored = false;
    var opts = { controls: CONTROLS_VIDEO, autoplay: !!autoplay };
    for (var k in PLYR_OPTS) { opts[k] = PLYR_OPTS[k]; }
    var player = new Plyr(div, opts);
    state.player = player;
    bindPlayer(root, state);
    return player;
  }

  /* ---------- Position memory: stored only in the visitor's own browser ---------- */

  function posKey(state) { return state.mediaKey ? 'mitro-pos:' + state.mediaKey : ''; }
  function savePos(state) {
    var key = posKey(state);
    if (!key || !state.player) { return; }
    try {
      var t = state.player.currentTime;
      if (t > 3 && state.player.duration && t < state.player.duration - 5) {
        window.localStorage.setItem(key, String(Math.floor(t)));
        state.lastSaved = t;
      }
    } catch (e) {}
  }
  function clearPos(state) {
    var key = posKey(state);
    if (!key) { return; }
    try { window.localStorage.removeItem(key); } catch (e) {}
  }
  function readPos(state) {
    var key = posKey(state);
    if (!key) { return 0; }
    try {
      var v = parseFloat(window.localStorage.getItem(key));
      return isNaN(v) ? 0 : v;
    } catch (e) { return 0; }
  }

  /* ---------- Binding: ticks, resume, sticky, end card ---------- */

  function bindPlayer(root, state) {
    var player = state.player;
    if (!player) { return; }
    buildUi(root, state);
    state.restored = false;

    var restore = function () {
      if (state.restored) { return; }
      state.restored = true;
      var target = null;
      if (typeof state.pendingSeek === 'number') { target = state.pendingSeek; state.pendingSeek = null; }
      else if (state.startAt > 0) { target = state.startAt; }
      else if (state.resumeOn) {
        var saved = readPos(state);
        if (saved > 3 && (!player.duration || saved < player.duration - 5)) { target = saved; }
      }
      if (target === null) { return; }
      var apply = function () { try { player.currentTime = target; } catch (e) {} };
      apply();
      /* Some browsers drop a seek requested before the media is fully ready;
         check once shortly afterwards and apply it again if it did not land. */
      setTimeout(function () {
        if (player.currentTime < target - 0.5) { apply(); }
      }, 450);
    };
    player.on('ready', restore);
    player.on('loadedmetadata', restore);
    player.on('canplay', restore);

    player.on('timeupdate', function () {
      onTick(root, state);
      if (state.resumeOn && Math.abs(player.currentTime - (state.lastSaved || 0)) > 5) { savePos(state); }
    });
    player.on('pause', function () { stopSpeech(); if (state.resumeOn) { savePos(state); } });
    player.on('ended', function () {
      stopSpeech();
      clearPos(state);
      if (state.endcard) { state.endcard.hidden = false; }
    });
    player.on('seeked', function () { state.lastDesc = -1; });
    player.on('play', function () { if (state.endcard) { state.endcard.hidden = true; } });

    setupSticky(root, state);
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); }
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) { return; }
    var u = new SpeechSynthesisUtterance(text);
    u.rate = 1;
    window.speechSynthesis.speak(u);
  }

  function onTick(root, state) {
    var player = state.player;
    if (!player) { return; }
    var t = player.currentTime;

    if (state.tCues && state.tLines) {
      var idx = cueAt(state.tCues, t);
      if (idx !== state.tActive) {
        state.tActive = idx;
        state.tLines.forEach(function (line, i) { line.classList.toggle('is-active', i === idx); });
        if (idx >= 0 && state.followBox && state.followBox.checked && state.tPanel && !state.tPanel.hidden) {
          var line = state.tLines[idx];
          state.tPanel.scrollTop = line.offsetTop - state.tPanel.clientHeight / 3;
        }
      }
    }

    if (state.cCues && state.cLines) {
      var cIdx = -1;
      for (var i = 0; i < state.cCues.length; i++) {
        if (t >= state.cCues[i].start) { cIdx = i; }
      }
      if (cIdx !== state.cActive) {
        state.cActive = cIdx;
        state.cLines.forEach(function (line, j) { line.classList.toggle('is-active', j === cIdx); });
      }
    }

    if (state.descOn && state.dCues) {
      var dIdx = cueAt(state.dCues, t);
      if (dIdx >= 0 && dIdx !== state.lastDesc) {
        state.lastDesc = dIdx;
        speak(state.dCues[dIdx].text);
      }
    }
  }

  /* ---------- Sticky: keep a playing video in view while the reader scrolls ---------- */

  function setupSticky(root, state) {
    if (root.getAttribute('data-sticky') !== 'yes' || state.isAudio || state.stickyOff || state.stickyWatching) { return; }
    if (!('IntersectionObserver' in window)) { return; }
    state.stickyWatching = true;
    var player = state.player;
    var container = (player.elements && player.elements.container) || root.querySelector('.plyr');
    if (!container) { return; }
    if (!state.unstickBtn) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wng-unstick';
      btn.textContent = tr('close', 'Close');
      btn.setAttribute('aria-label', tr('closeFloating', 'Close the floating player'));
      btn.addEventListener('click', function () {
        container.classList.remove('wng-stuck');
        state.stickyOff = true;
      });
      container.appendChild(btn);
      state.unstickBtn = btn;
    }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (state.stickyOff) { container.classList.remove('wng-stuck'); return; }
        if (!entry.isIntersecting && state.player && !state.player.paused) {
          container.classList.add('wng-stuck');
        } else if (entry.isIntersecting) {
          container.classList.remove('wng-stuck');
        }
      });
    }, { threshold: 0.05 });
    obs.observe(root);
    state.stickyObserver = obs;
  }

  /* ---------- Silent preview for self-hosted video, until the reader chooses to watch ---------- */

  function setupPreview(root, state, el) {
    if (root.getAttribute('data-preview') !== 'yes' || el.tagName !== 'VIDEO') { return; }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
    if (!('IntersectionObserver' in window)) { return; }
    var player = state.player;
    player.muted = true;
    player.loop = true;
    var engaged = false;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (engaged) { return; }
        if (entry.isIntersecting) {
          var p = player.play();
          if (p && p.catch) { p.catch(function () {}); }
        } else { player.pause(); }
      });
    }, { threshold: 0.25 });
    obs.observe(root);
    root.addEventListener('pointerdown', function handler() {
      engaged = true;
      obs.disconnect();
      root.removeEventListener('pointerdown', handler, true);
      player.muted = false;
      player.loop = false;
      try { player.currentTime = 0; } catch (e) {}
      var p = player.play();
      if (p && p.catch) { p.catch(function () {}); }
    }, true);
  }

  /* ---------- Accessibility tools and the closing panel ---------- */

  function makeButton(label, pressed) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'wng-tool';
    b.textContent = label;
    b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    return b;
  }

  function buildUi(root, state) {
    if (state.uiBuilt) { return; }

    var transcriptUrl = root.getAttribute('data-transcript') || root.getAttribute('data-captions-file');
    var chaptersUrl = root.getAttribute('data-chapters-file');
    var descUrl = root.getAttribute('data-descriptions');
    var describedUrl = root.getAttribute('data-described');
    var endcardText = root.getAttribute('data-endcard-text');
    var mediaEl = root.querySelector('video.wng-media, audio.wng-media');

    if (!transcriptUrl && !chaptersUrl && !descUrl && !(describedUrl && mediaEl) && !endcardText) { return; }
    state.uiBuilt = true;

    var toolbar = document.createElement('div');
    toolbar.className = 'wng-toolbar';
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', tr('tools', 'Accessibility tools'));
    root.appendChild(toolbar);

    /* Transcript */
    if (transcriptUrl) {
      var panel = document.createElement('div');
      panel.className = 'wng-transcript';
      panel.hidden = true;
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-label', tr('transcript', 'Transcript'));
      var followWrap = document.createElement('label');
      followWrap.className = 'wng-follow';
      var follow = document.createElement('input');
      follow.type = 'checkbox';
      follow.checked = true;
      followWrap.appendChild(follow);
      followWrap.appendChild(document.createTextNode(' ' + tr('follow', 'Follow the playing media')));
      state.followBox = follow;
      state.tPanel = panel;

      var tBtn = makeButton(tr('transcript', 'Transcript'), false);
      tBtn.addEventListener('click', function () {
        var open = panel.hidden;
        panel.hidden = !open;
        tBtn.setAttribute('aria-pressed', open ? 'true' : 'false');
        if (open && !state.tCues && !state.tLoading) {
          state.tLoading = true;
          panel.innerHTML = '';
          var loading = document.createElement('p');
          loading.className = 'wng-note';
          loading.textContent = tr('loadingTranscript', 'Loading the transcript...');
          panel.appendChild(loading);
          fetchCues(transcriptUrl).then(function (cues) {
            state.tLoading = false;
            panel.innerHTML = '';
            if (!cues || !cues.length) {
              var fail = document.createElement('p');
              fail.className = 'wng-note';
              fail.textContent = tr('transcriptFailed', 'The transcript could not be loaded.');
              panel.appendChild(fail);
              return;
            }
            state.tCues = cues;
            state.tLines = cues.map(function (cue) {
              var line = document.createElement('button');
              line.type = 'button';
              line.className = 'wng-tline';
              var time = document.createElement('span');
              time.className = 'wng-ttime';
              time.textContent = fmtTime(cue.start);
              line.appendChild(time);
              line.appendChild(document.createTextNode(' ' + cue.text));
              line.addEventListener('click', function () { seekTo(root, state, cue.start); });
              panel.appendChild(line);
              return line;
            });
            panel.appendChild(followWrap);
          });
        }
      });
      toolbar.appendChild(tBtn);
      root.appendChild(panel);
    }

    /* Chapters */
    if (chaptersUrl) {
      var cPanel = document.createElement('div');
      cPanel.className = 'wng-chapters';
      cPanel.hidden = true;
      cPanel.setAttribute('role', 'region');
      cPanel.setAttribute('aria-label', tr('chapters', 'Chapters'));
      var cBtn = makeButton(tr('chapters', 'Chapters'), false);
      cBtn.addEventListener('click', function () {
        var open = cPanel.hidden;
        cPanel.hidden = !open;
        cBtn.setAttribute('aria-pressed', open ? 'true' : 'false');
        if (open && !state.cCues && !state.cLoading) {
          state.cLoading = true;
          fetchCues(chaptersUrl).then(function (cues) {
            state.cLoading = false;
            if (!cues || !cues.length) {
              var fail = document.createElement('p');
              fail.className = 'wng-note';
              fail.textContent = tr('chaptersFailed', 'The chapter list could not be loaded.');
              cPanel.appendChild(fail);
              return;
            }
            state.cCues = cues;
            state.cLines = cues.map(function (cue) {
              var line = document.createElement('button');
              line.type = 'button';
              line.className = 'wng-tline';
              var time = document.createElement('span');
              time.className = 'wng-ttime';
              time.textContent = fmtTime(cue.start);
              line.appendChild(time);
              line.appendChild(document.createTextNode(' ' + cue.text));
              line.addEventListener('click', function () { seekTo(root, state, cue.start); });
              cPanel.appendChild(line);
              return line;
            });
          });
        }
      });
      toolbar.appendChild(cBtn);
      root.appendChild(cPanel);
    }

    /* Audio description, spoken by the visitor's own device voice */
    if (descUrl && 'speechSynthesis' in window) {
      var dBtn = makeButton(tr('audioDescription', 'Audio description'), false);
      dBtn.addEventListener('click', function () {
        state.descOn = !state.descOn;
        dBtn.setAttribute('aria-pressed', state.descOn ? 'true' : 'false');
        if (!state.descOn) { stopSpeech(); state.lastDesc = -1; return; }
        if (!state.dCues && !state.dLoading) {
          state.dLoading = true;
          fetchCues(descUrl).then(function (cues) {
            state.dLoading = false;
            state.dCues = cues || [];
          });
        }
      });
      toolbar.appendChild(dBtn);
    }

    /* Described version of the media file (self-hosted media only) */
    if (describedUrl && mediaEl) {
      state.standardSrc = mediaEl.currentSrc || mediaEl.getAttribute('src') || '';
      var sourceEl = mediaEl.querySelector('source');
      if (sourceEl && sourceEl.getAttribute('src')) { state.standardSrc = sourceEl.getAttribute('src'); }
      var sBtn = makeButton(tr('describedVersion', 'Described version'), false);
      sBtn.addEventListener('click', function () {
        var player = state.player;
        if (!player) { return; }
        var toDescribed = !state.describedOn;
        state.describedOn = toDescribed;
        sBtn.setAttribute('aria-pressed', toDescribed ? 'true' : 'false');
        sBtn.textContent = toDescribed ? tr('standardVersion', 'Standard version') : tr('describedVersion', 'Described version');
        var t = player.currentTime;
        var wasPlaying = !player.paused;
        var target = toDescribed ? describedUrl : state.standardSrc;
        var srcEl = mediaEl.querySelector('source');
        if (srcEl) { srcEl.setAttribute('src', target); } else { mediaEl.setAttribute('src', target); }
        mediaEl.load();
        var restore = function () {
          mediaEl.removeEventListener('loadedmetadata', restore);
          try { player.currentTime = t; } catch (e) {}
          if (wasPlaying) { player.play(); }
        };
        mediaEl.addEventListener('loadedmetadata', restore);
      });
      toolbar.appendChild(sBtn);
    }

    /* Closing panel: one calm message and one link, shown when the media ends */
    if (endcardText) {
      var card = document.createElement('div');
      card.className = 'wng-endcard';
      card.hidden = true;
      card.setAttribute('role', 'region');
      card.setAttribute('aria-label', tr('endOfMedia', 'End of the media'));
      var msg = document.createElement('p');
      msg.className = 'wng-endcard-text';
      msg.textContent = endcardText;
      card.appendChild(msg);
      var url = root.getAttribute('data-endcard-url');
      var label = root.getAttribute('data-endcard-label');
      if (url) {
        var link = document.createElement('a');
        link.className = 'wng-tool wng-endcard-link';
        link.href = url;
        link.textContent = label || tr('readMore', 'Read more');
        card.appendChild(link);
      }
      var again = makeButton(tr('watchAgain', 'Watch again'), false);
      again.removeAttribute('aria-pressed');
      again.addEventListener('click', function () {
        card.hidden = true;
        if (state.player) {
          try { state.player.currentTime = 0; } catch (e) {}
          state.player.play();
        }
      });
      card.appendChild(again);
      state.endcard = card;
      root.appendChild(card);
    }
  }

  function seekTo(root, state, seconds) {
    if (state.player) {
      try { state.player.currentTime = seconds; state.player.play(); } catch (e) {}
      return;
    }
    /* Facade not yet opened: load the embed, then seek when it is ready. */
    state.pendingSeek = seconds;
    var facade = root.querySelector('.wng-facade');
    if (facade && !facade.hidden) { facade.click(); }
  }

  /* ---------- Wire up every player on the page ---------- */

  document.querySelectorAll('.wng-player').forEach(function (root) {
    var state = {
      player: null, uiBuilt: false, isAudio: false, mediaKey: '',
      tActive: -1, cActive: -1, lastDesc: -1, lastSaved: 0,
      descOn: false, describedOn: false, restored: false,
      startAt: parseFloat(root.getAttribute('data-start')) || 0,
      resumeOn: root.getAttribute('data-resume') === 'yes'
    };
    initMedia(root, state);

    var facade = root.querySelector('.wng-facade');
    if (facade) {
      facade.addEventListener('click', function () {
        facade.hidden = true;
        loadEmbed(root, state, facade.dataset.provider, facade.dataset.id, true);
      });
    }

    root.querySelectorAll('.wng-playlist-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        root.querySelectorAll('.wng-playlist-item').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        if (facade) { facade.hidden = true; }
        state.lastDesc = -1;
        loadEmbed(root, state, btn.dataset.provider, btn.dataset.id, true);
      });
    });

    /* Players with accessibility files but no media yet (facade) still get their toolbar. */
    if (!state.player) { buildUi(root, state); }
  });
})();
