(function () {
  'use strict';

  var CONTROLS = ['play-large', 'play', 'progress', 'current-time', 'duration', 'mute', 'volume', 'captions', 'settings', 'fullscreen'];

  function initMedia(scope) {
    scope.querySelectorAll('.wng-media').forEach(function (el) {
      if (el.dataset.wngInit) { return; }
      el.dataset.wngInit = '1';
      new Plyr(el, { controls: CONTROLS, ratio: (scope.dataset.ratio || '16:9').replace('/', ':') });
    });
  }

  function loadEmbed(stage, provider, id, autoplay) {
    stage.hidden = false;
    stage.innerHTML = '';
    var div = document.createElement('div');
    div.className = 'plyr__video-embed wng-media';
    div.setAttribute('data-plyr-provider', provider);
    div.setAttribute('data-plyr-embed-id', id);
    stage.appendChild(div);
    var player = new Plyr(div, { controls: CONTROLS, autoplay: !!autoplay });
    return player;
  }

  document.querySelectorAll('.wng-player').forEach(function (root) {
    initMedia(root);

    var facade = root.querySelector('.wng-facade');
    var stage = root.querySelector('.wng-stage');
    if (facade && stage) {
      facade.addEventListener('click', function () {
        facade.hidden = true;
        loadEmbed(stage, facade.dataset.provider, facade.dataset.id, true);
      });
    }

    root.querySelectorAll('.wng-playlist-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        root.querySelectorAll('.wng-playlist-item').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        if (facade) { facade.hidden = true; }
        if (stage) { loadEmbed(stage, btn.dataset.provider, btn.dataset.id, true); }
      });
    });
  });
})();
