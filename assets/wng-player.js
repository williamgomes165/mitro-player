(function () {
  'use strict';

  var CONTROLS = ['play-large', 'play', 'progress', 'current-time', 'duration', 'mute', 'volume', 'captions', 'settings', 'fullscreen'];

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

  function initMedia(root, state) {
    root.querySelectorAll('.wng-media').forEach(function (el) {
      if (el.dataset.wngInit) { return; }
      el.dataset.wngInit = '1';
      var player = new Plyr(el, { controls: CONTROLS, ratio: (root.dataset.ratio || '16:9').replace('/', ':') });
      state.player = player;
      bindPlayer(root, state);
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
    var player = new Plyr(div, { controls: CONTROLS, autoplay: !!autoplay });
    state.player = player;
    bindPlayer(root, state);
    return player;
  }

  /* ---------- Accessibility features ---------- */

  function bindPlayer(root, state) {
    var player = state.player;
    if (!player) { return; }
    buildUi(root, state);
    player.on('timeupdate', function () { onTick(root, state); });
    player.on('pause', function () { stopSpeech(); });
    player.on('ended', function () { stopSpeech(); });
    player.on('seeked', function () { state.lastDesc = -1; });
    player.on('ready', function () {
      if (typeof state.pendingSeek === 'number') {
        try { player.currentTime = state.pendingSeek; } catch (e) {}
        state.pendingSeek = null;
      }
    });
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
    var mediaEl = root.querySelector('video.wng-media, audio.wng-media');

    if (!transcriptUrl && !chaptersUrl && !descUrl && !(describedUrl && mediaEl)) { return; }
    state.uiBuilt = true;

    var toolbar = document.createElement('div');
    toolbar.className = 'wng-toolbar';
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Accessibility tools');
    root.appendChild(toolbar);

    /* Transcript */
    if (transcriptUrl) {
      var panel = document.createElement('div');
      panel.className = 'wng-transcript';
      panel.hidden = true;
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-label', 'Transcript');
      var followWrap = document.createElement('label');
      followWrap.className = 'wng-follow';
      var follow = document.createElement('input');
      follow.type = 'checkbox';
      follow.checked = true;
      followWrap.appendChild(follow);
      followWrap.appendChild(document.createTextNode(' Follow the playing media'));
      state.followBox = follow;
      state.tPanel = panel;

      var tBtn = makeButton('Transcript', false);
      tBtn.addEventListener('click', function () {
        var open = panel.hidden;
        panel.hidden = !open;
        tBtn.setAttribute('aria-pressed', open ? 'true' : 'false');
        if (open && !state.tCues && !state.tLoading) {
          state.tLoading = true;
          panel.innerHTML = '';
          var loading = document.createElement('p');
          loading.className = 'wng-note';
          loading.textContent = 'Loading the transcript...';
          panel.appendChild(loading);
          fetchCues(transcriptUrl).then(function (cues) {
            state.tLoading = false;
            panel.innerHTML = '';
            if (!cues || !cues.length) {
              var fail = document.createElement('p');
              fail.className = 'wng-note';
              fail.textContent = 'The transcript could not be loaded.';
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
      cPanel.setAttribute('aria-label', 'Chapters');
      var cBtn = makeButton('Chapters', false);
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
              fail.textContent = 'The chapter list could not be loaded.';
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
      var dBtn = makeButton('Audio description', false);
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
      var sBtn = makeButton('Described version', false);
      sBtn.addEventListener('click', function () {
        var player = state.player;
        if (!player) { return; }
        var toDescribed = !state.describedOn;
        state.describedOn = toDescribed;
        sBtn.setAttribute('aria-pressed', toDescribed ? 'true' : 'false');
        sBtn.textContent = toDescribed ? 'Standard version' : 'Described version';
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
    var state = { player: null, uiBuilt: false, tActive: -1, cActive: -1, lastDesc: -1, descOn: false, describedOn: false };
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
