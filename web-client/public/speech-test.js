// Diagnostic page for speech recognition on iOS. It logs every event of one
// recognizer, with the error code, so a device test shows why no result comes.
(function () {
  var logEl = document.getElementById('log');
  var t0 = 0;
  var current = null;

  function log(msg) {
    var ms = t0 ? Math.round(performance.now() - t0) : 0;
    logEl.textContent += '[' + ms + 'ms] ' + msg + '\n';
  }

  function session() {
    return navigator.audioSession ? navigator.audioSession.type : 'none';
  }

  log('UA: ' + navigator.userAgent);
  log('standalone: ' + (navigator.standalone === true) + ', online: ' + navigator.onLine);
  log('SpeechRecognition: ' + typeof window.SpeechRecognition +
    ', webkitSpeechRecognition: ' + typeof window.webkitSpeechRecognition);
  log('audioSession at load: ' + session());

  function run(test) {
    if (current) current.abort();
    var Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      log('No SpeechRecognition constructor');
      return;
    }
    t0 = performance.now();
    log('---- test ' + test + ' ----');
    if (navigator.audioSession) {
      if (test === 'zh-playback') navigator.audioSession.type = 'playback';
      else if (test === 'zh-par') navigator.audioSession.type = 'play-and-record';
      else navigator.audioSession.type = 'auto';
    }
    log('audioSession: ' + session());

    var r = new Ctor();
    current = r;
    r.lang = test === 'en' ? 'en-US' : 'zh-CN';
    r.interimResults = test === 'zh-interim';
    r.maxAlternatives = 1;
    log('lang=' + r.lang + ' interim=' + r.interimResults + ' continuous=' + r.continuous);

    ['start', 'audiostart', 'soundstart', 'speechstart', 'speechend', 'soundend', 'audioend']
      .forEach(function (name) {
        r.addEventListener(name, function () { log(name); });
      });
    r.addEventListener('result', function (e) {
      var parts = [];
      for (var i = 0; i < e.results.length; i++) {
        parts.push((e.results[i].isFinal ? 'final' : 'interim') + ' "' +
          e.results[i][0].transcript + '" (' + e.results[i][0].confidence + ')');
      }
      log('result: ' + parts.join(' | '));
    });
    r.addEventListener('nomatch', function () { log('nomatch'); });
    r.addEventListener('error', function (e) {
      log('ERROR: ' + e.error + (e.message ? ' - ' + e.message : ''));
    });
    r.addEventListener('end', function () {
      log('end (audioSession: ' + session() + ')');
      if (current === r) current = null;
    });

    try {
      r.start();
      log('start() called');
    } catch (err) {
      log('start() threw: ' + err.name + ': ' + err.message);
    }
  }

  document.querySelectorAll('button.run').forEach(function (b) {
    b.addEventListener('click', function () { run(b.getAttribute('data-test')); });
  });
  document.getElementById('stop').addEventListener('click', function () {
    if (current) { current.stop(); log('stop() called'); }
  });
  document.getElementById('clear').addEventListener('click', function () {
    logEl.textContent = '';
  });
  document.getElementById('copy').addEventListener('click', function () {
    var text = logEl.textContent;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(
        function () { log('(copied)'); },
        function () { log('(copy failed: select the text by hand)'); }
      );
    }
  });
})();
