const ns = 'http://www.w3.org/2000/svg';
const select = document.querySelector('#clock-select');
const clock = document.querySelector('#clock');
const markers = document.querySelector('#markers');
const title = document.querySelector('#clock-title');
function svgElement(name, attrs) { const element = document.createElementNS(ns, name); for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value); return element; }
function drawClock(type) {
  const playful = type === 'its-time';
  clock.classList.toggle('its-time', playful);
  title.textContent = playful ? 'It’s Time' : 'Quiet Sweep';
  document.title = `${title.textContent} | Good Time`;
  markers.replaceChildren();
  if (playful) {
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
  clock.setAttribute('aria-label', `${title.textContent} analog clock. Local time: ${new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'}).format(now)}`);
}
function setClock(type, updateUrl=false) { if (!['standard','its-time'].includes(type)) type='standard'; select.value=type; drawClock(type); tick(); if(updateUrl){const url=new URL(location.href);url.searchParams.set('clock',type);history.pushState({type},'',url);} }
select.addEventListener('change',()=>setClock(select.value,true));
window.addEventListener('popstate',()=>setClock(new URLSearchParams(location.search).get('clock')));
setClock(new URLSearchParams(location.search).get('clock'));


// Sound starts only after a visitor chooses to turn it on.
const soundButton = document.querySelector('#sound-toggle');
const soundLabel = document.querySelector('#sound-label');
const volumeInput = document.querySelector('#volume');
const volumeValue = document.querySelector('#volume-value');
const themeButtons = document.querySelectorAll('[data-theme]');
const swatches = document.querySelectorAll('[data-background]');
const soundChoice = document.querySelector('#tick-sound');
const backgrounds = { white: ['#ffffff', '#1d211f'], mist: ['#f8fafa', '#283134'], blue: ['#e9f3ff', '#26384b'], yellow: ['#fffacd', '#3c3824'], charcoal: ['#2a3439', '#2a3439'] };
let selectedBackground = 'white';
let audioContext;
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
  const dark = document.documentElement.dataset.theme === 'dark';
  document.documentElement.style.backgroundColor = backgrounds[selectedBackground][dark ? 1 : 0];
  document.documentElement.dataset.appearance = (dark || selectedBackground === 'charcoal') ? 'dark' : 'light';
  swatches.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.background === selectedBackground)));
}
swatches.forEach(button => button.addEventListener('click', () => {
  selectedBackground = button.dataset.background;
  savePreference('good-time-background', selectedBackground);
  applyBackground();
}));
const savedBackground = readPreference('good-time-background');
if (Object.hasOwn(backgrounds, savedBackground)) selectedBackground = savedBackground;
themeButtons.forEach(button => button.addEventListener('click', () => setTheme(button.dataset.theme)));
const savedSound = readPreference('good-time-sound');
if (['classic', 'mechanical', 'spring'].includes(savedSound)) soundChoice.value = savedSound;
soundChoice.addEventListener('change', () => savePreference('good-time-sound', soundChoice.value));
setTheme(readPreference('good-time-theme') === 'dark' ? 'dark' : 'light');
const savedVolume = readPreference('good-time-volume');
if (savedVolume !== null && Number.isFinite(Number(savedVolume))) volumeInput.value = savedVolume;
function updateVolume() { volumeValue.value = `${volumeInput.value}%`; volumeValue.textContent = `${volumeInput.value}%`; savePreference('good-time-volume', volumeInput.value); }
volumeInput.addEventListener('input', updateVolume);
updateVolume();
function playTick() {
  if (!audioContext || audioContext.state !== 'running' || Number(volumeInput.value) === 0) return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const sound = soundChoice.value;
  oscillator.type = sound === 'mechanical' ? 'square' : sound === 'spring' ? 'sine' : 'triangle';
  oscillator.frequency.setValueAtTime(sound === 'mechanical' ? 650 : sound === 'spring' ? 1600 : 1200, now);
  oscillator.frequency.exponentialRampToValueAtTime(sound === 'mechanical' ? 320 : sound === 'spring' ? 800 : 650, now + 0.025);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.sqrt(Number(volumeInput.value) / 100) * (sound === 'mechanical' ? 0.19 : 0.35), now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
  oscillator.connect(gain); gain.connect(audioContext.destination);
  oscillator.start(now); oscillator.stop(now + 0.04);
}
soundButton.addEventListener('click', async () => {
  if (soundEnabled) {
    soundEnabled = false;
  } else {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Audio unavailable');
      audioContext ||= new AudioContextClass();
      await audioContext.resume();
      if (audioContext.state !== 'running') throw new Error('Audio unavailable');
      soundEnabled = true;

    } catch {
      soundLabel.textContent = 'Sound unavailable';
      return;
    }
  }
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundLabel.textContent = soundEnabled ? 'Ticking on' : 'Ticking off';
});
// A single scheduler updates the hand and plays its tick on each second boundary.
function advanceClock() {
  const second = Math.floor(Date.now() / 1000);
  if (second !== lastClockSecond) {
    lastClockSecond = second;
    tick();
    if (soundEnabled && !document.hidden) playTick();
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


