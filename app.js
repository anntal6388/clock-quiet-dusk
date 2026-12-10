const ns = 'http://www.w3.org/2000/svg';
// Cancel the browser's text-selection gesture without cancelling pointer or click events.
document.addEventListener('selectstart', event => event.preventDefault(), true);
const select = document.querySelector('#clock-select');
const clock = document.querySelector('#clock');
const markers = document.querySelector('#markers');
const title = document.querySelector('#clock-title');
const snowfall = document.querySelector('.tree-snowfall');
for (let i = 0; i < 22; i++) {
  const tree = document.createElement('span');
  tree.className = 'falling-tree';
  tree.textContent = '🎄';
  tree.style.setProperty('--x', `${(i * 37 + 5) % 100}%`);
  tree.style.setProperty('--still-y', `${(i * 43 + 9) % 95}%`);
  tree.style.setProperty('--duration', `${15 + (i * 7) % 15}s`);
  tree.style.setProperty('--delay', `${-((i * 11) % 28)}s`);
  tree.style.setProperty('--size', `${16 + (i * 5) % 13}px`);
  tree.style.setProperty('--drift', `${(i % 2 ? 1 : -1) * (18 + (i * 13) % 35)}px`);
  snowfall.append(tree);
}
function svgElement(name, attrs) { const element = document.createElementNS(ns, name); for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value); return element; }
function drawClock(type) {
  const playful = type === 'its-time';
  const santa = type === 'santa';
  document.documentElement.dataset.clock = type;
  clock.classList.toggle('santa-clock', santa);
  clock.classList.toggle('its-time', playful);
  title.textContent = santa ? 'Santa Clock' : playful ? 'It’s Time' : 'Quiet Sweep';
  document.title = `${title.textContent} | Quiet Dusk Clock`;
  markers.replaceChildren();
  if (santa) {
    const numerals = [['XII', 250, 92], ['III', 405, 250], ['VI', 250, 414], ['IX', 95, 250]];
    for (const [label, x, y] of numerals) {
      const text = svgElement('text', { x, y, class: 'santa-numeral' });
      text.textContent = label;
      markers.append(text);
    }
  } else if (playful) {
    // Each marker stays upright, with its lower end pointing toward the rim.
    const paths = [
      'M250 58 L250 120',
      'M342 83 L342 124 L354 105',
      'M402 145 L402 185 L421 174',
      'M418 226 L418 270 L442 270',
      'M390 300 L390 341 L410 353',
      'M334 355 L334 397 L348 420',
      'M250 382 L250 445',
      'M166 355 L166 397 L152 420',
      'M110 300 L110 341 L90 353',
      'M82 226 L82 270 L58 270',
      'M98 145 L98 185 L79 174',
      'M158 83 L158 124 L146 105'
    ];
    for (const path of paths) markers.append(svgElement('path', { d: path, class: 'marker', fill: 'none' }));
  } else {
    for (let i = 0; i < 60; i++) {
      const a = i * Math.PI / 30, major = i % 5 === 0;
      markers.append(svgElement('line', { x1:250+Math.sin(a)*208, y1:250-Math.cos(a)*208, x2:250+Math.sin(a)*(major?194:199), y2:250-Math.cos(a)*(major?194:199), class:major ? 'marker hour-marker' : 'marker' }));
    }
    for (let n = 1; n <= 12; n++) { const a=n*Math.PI/6; const text=svgElement('text',{x:250+Math.sin(a)*173,y:250-Math.cos(a)*173,class:'numeral'}); text.textContent=n; markers.append(text); }
  }
}
function tick() {
  const now = new Date(), seconds = now.getSeconds(), minutes = now.getMinutes()+(seconds + now.getMilliseconds()/1000)/60, hours = now.getHours()%12+minutes/60;
  for (const [id, angle] of [['hour-hand',hours*30],['minute-hand',minutes*6],['second-hand',seconds*6]]) document.getElementById(id).setAttribute('transform',`rotate(${angle} 250 250)`);
  document.querySelector('#digital-time').textContent = [now.getHours(), now.getMinutes(), now.getSeconds()].map(value => String(value).padStart(2, '0')).join(':');
  document.querySelector('#date').textContent = new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(now);
  const countdown = document.querySelector('#countdown-cards');
  const greeting = document.querySelector('#countdown-greeting');
  if (now.getMonth() === 11 && now.getDate() === 25) {
    countdown.hidden = true;
    greeting.hidden = false;
  } else {
    countdown.hidden = false;
    greeting.hidden = true;
    const year = now.getFullYear() + (now.getMonth() === 11 && now.getDate() > 25 ? 1 : 0);
    const remaining = Math.max(0, Math.floor((new Date(year, 11, 25) - now) / 1000));
    const days = Math.floor(remaining / 86400), hours = Math.floor(remaining % 86400 / 3600), minutes = Math.floor(remaining % 3600 / 60), secs = remaining % 60;
    countdown.setAttribute('aria-label', `${days} days, ${hours} hours, ${minutes} minutes, ${secs} seconds until Christmas Day`);
    for (const [unit, value] of Object.entries({ days, hours, minutes, seconds: secs })) {
      const card = countdown.querySelector(`[data-countdown="${unit}"]`);
      const next = String(value).padStart(2, '0');
      if (card.textContent !== next) {
        card.textContent = next;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && card.animate) {
          card.animate([{ transform: 'perspective(300px) rotateX(-20deg)', filter: 'brightness(.88)' }, { transform: 'perspective(300px) rotateX(0)', filter: 'brightness(1)' }], { duration: 280, easing: 'ease-out' });
        }
      }
    }
  }
  clock.setAttribute('aria-label', `${title.textContent} analog clock. Local time: ${new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'}).format(now)}`);
}
function setClock(type, updateUrl=false) { if (!['standard','its-time'].includes(type)) type='standard'; const changed = document.documentElement.dataset.clock !== type; if (changed && soundEnabled) { soundEnabled = false; stopTickLoop(); soundButton.setAttribute('aria-pressed', 'false'); soundLabel.textContent = 'Ticking off'; santaSoundButton.setAttribute('aria-pressed', 'false'); santaSoundButton.textContent = 'Play Christmas tick'; } select.value=type; drawClock(type); applyBackground(); tick(); if(updateUrl){const url=new URL(location.href);url.searchParams.set('clock',type);history.pushState({type},'',url);} }
select.addEventListener('change',()=>setClock(select.value,true));
window.addEventListener('popstate',()=>setClock(new URLSearchParams(location.search).get('clock')));


// Sound starts only after a visitor chooses to turn it on.
const soundButton = document.querySelector('#sound-toggle');
const soundLabel = document.querySelector('#sound-label');
const santaSoundButton = document.querySelector('#santa-sound');
const volumeInput = document.querySelector('#volume');
const volumeValue = document.querySelector('#volume-value');
const themeButtons = document.querySelectorAll('[data-theme]');
const swatches = document.querySelectorAll('[data-background]');
const soundChoice = document.querySelector('#tick-sound');
const backgrounds = { white: ['#ffffff', '#1d211f'], mist: ['#f8fafa', '#283134'], blue: ['#e9f3ff', '#26384b'], yellow: ['#fffacd', '#3c3824'], charcoal: ['#2a3439', '#141a1d'] };
let selectedBackground = 'white';
let audioContext;
let loopSource;
let masterGain;
let soundEnabled = false;
let lastClockSecond = Math.floor(Date.now() / 1000);
function readPreference(key) { try { return localStorage.getItem(key); } catch { return null; } }
function savePreference(key, value) { try { localStorage.setItem(key, value); } catch { /* The controls still work without storage. */ } }
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  applyBackground();
  themeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.theme === theme)));
  savePreference('good-time-theme', theme);
}
function applyBackground() {
  const effective = selectedBackground;
  document.documentElement.dataset.background = effective;
  const santa = document.documentElement.dataset.clock === 'santa';
  const dark = !santa && document.documentElement.dataset.theme === 'dark';
  document.documentElement.style.backgroundColor = (backgrounds[effective] || backgrounds.white)[dark ? 1 : 0];
  document.documentElement.dataset.appearance = (dark || (!santa && selectedBackground === 'charcoal')) ? 'dark' : 'light';
  swatches.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.background === effective)));
}
swatches.forEach(button => button.addEventListener('click', () => {
  selectedBackground = button.dataset.background;
  savePreference('good-time-background', selectedBackground);
  applyBackground();
}));
const savedBackground = readPreference('good-time-background');
if (savedBackground === 'photo' || Object.hasOwn(backgrounds, savedBackground)) selectedBackground = savedBackground;
themeButtons.forEach(button => button.addEventListener('click', () => setTheme(button.dataset.theme)));
const savedSound = readPreference('good-time-sound');
if (['classic', 'mechanical', 'spring'].includes(savedSound)) soundChoice.value = savedSound;
soundChoice.addEventListener('change', () => { savePreference('good-time-sound', soundChoice.value); if (soundEnabled) startTickLoop(); });
setTheme(readPreference('good-time-theme') === 'dark' ? 'dark' : 'light');
const savedVolume = readPreference('good-time-volume');
if (savedVolume !== null && Number.isFinite(Number(savedVolume))) volumeInput.value = savedVolume;
function updateVolume() { volumeValue.value = `${volumeInput.value}%`; volumeValue.textContent = `${volumeInput.value}%`; savePreference('good-time-volume', volumeInput.value); if (masterGain && audioContext) masterGain.gain.setTargetAtTime(volumeLevel(), audioContext.currentTime, 0.01); }
volumeInput.addEventListener('input', updateVolume);
updateVolume();
function volumeLevel() {
  return document.documentElement.dataset.clock === 'santa' ? 0.20 : Math.sqrt(Number(volumeInput.value) / 100) * (soundChoice.value === 'mechanical' ? 0.19 : 0.35);
}
function stopTickLoop() {
  if (loopSource) { loopSource.stop(); loopSource.disconnect(); loopSource = null; }
}
function startTickLoop() {
  stopTickLoop();
  const rate = audioContext.sampleRate;
  const buffer = audioContext.createBuffer(1, rate, rate);
  const samples = buffer.getChannelData(0);
  const kind = document.documentElement.dataset.clock === 'santa' ? 'christmas' : soundChoice.value;
  let phase = 0;
  for (let i = 0; i < Math.floor(rate * (kind === 'christmas' ? 0.55 : 0.04)); i++) {
    const t = i / rate;
    const start = kind === 'mechanical' ? 650 : kind === 'spring' ? 1600 : 1200;
    const end = kind === 'mechanical' ? 320 : kind === 'spring' ? 800 : 650;
    const frequency = start * Math.pow(end / start, Math.min(t / 0.025, 1));
    phase += frequency / rate;
    const cycle = phase % 1;
    const wave = kind === 'mechanical' ? (cycle < 0.5 ? 1 : -1) : kind === 'spring' ? Math.sin(2 * Math.PI * cycle) : 2 * Math.abs(2 * cycle - 1) - 1;
    const attack = Math.min(t / 0.003, 1);
    const decay = Math.exp(-Math.max(0, t - 0.003) / 0.004);
    samples[i] = kind === 'christmas'
      ? Math.min(t / 0.004, 1) * (0.55 * Math.exp(-t / 0.12) * Math.sin(2 * Math.PI * 1100 * t) + 0.28 * Math.exp(-t / 0.08) * Math.sin(2 * Math.PI * 2207 * t) + 0.17 * Math.exp(-t / 0.05) * Math.sin(2 * Math.PI * 3350 * t)) * Math.min(1, (0.55 - t) / 0.03)
      : wave * attack * decay;
  }
  if (!masterGain) { masterGain = audioContext.createGain(); masterGain.connect(audioContext.destination); }
  masterGain.gain.setValueAtTime(volumeLevel(), audioContext.currentTime);
  loopSource = audioContext.createBufferSource();
  loopSource.buffer = buffer;
  loopSource.loop = true;
  loopSource.connect(masterGain);
  // Start at the current point within the second so sound follows clock time.
  loopSource.start(0, (Date.now() % 1000) / 1000);
}
soundButton.addEventListener('click', async () => {
  if (soundEnabled) {
    soundEnabled = false;
    stopTickLoop();
  } else {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Audio unavailable');
      audioContext ||= new AudioContextClass();
      await audioContext.resume();
      if (audioContext.state !== 'running') throw new Error('Audio unavailable');
      soundEnabled = true;
      startTickLoop();

    } catch {
      soundLabel.textContent = 'Sound unavailable';
      return;
    }
  }
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundLabel.textContent = soundEnabled ? 'Ticking on' : 'Ticking off';
});
santaSoundButton.addEventListener('click', async () => {
  if (soundEnabled) {
    soundEnabled = false;
    stopTickLoop();
  } else {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Audio unavailable');
      audioContext ||= new AudioContextClass();
      await audioContext.resume();
      if (audioContext.state !== 'running') throw new Error('Audio unavailable');
      soundEnabled = true;
      startTickLoop();
    } catch {
      santaSoundButton.textContent = 'Sound unavailable';
      return;
    }
  }
  santaSoundButton.setAttribute('aria-pressed', String(soundEnabled));
  santaSoundButton.textContent = soundEnabled ? 'Mute Christmas tick' : 'Play Christmas tick';
});
setClock(new URLSearchParams(location.search).get('clock'));
// A single scheduler updates the hand and plays its tick on each second boundary.
function advanceClock() {
  const second = Math.floor(Date.now() / 1000);
  if (second !== lastClockSecond) {
    lastClockSecond = second;
    tick();

  }
  setTimeout(advanceClock, Math.max(1, 1000 - Date.now() % 1000));
}
advanceClock();










const fullscreenButton = document.querySelector('#fullscreen-toggle');
function syncFullscreen() {
  const active = Boolean(document.fullscreenElement);
  fullscreenButton.setAttribute('aria-pressed', String(active));
  fullscreenButton.querySelector('span').textContent = active ? 'Exit full screen' : 'Full screen';
}
if (!document.fullscreenEnabled || !document.documentElement.requestFullscreen) {
  fullscreenButton.hidden = true;
} else {
  fullscreenButton.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      fullscreenButton.querySelector('span').textContent = 'Full screen unavailable';
    }
  });
  document.addEventListener('fullscreenchange', syncFullscreen);
}





