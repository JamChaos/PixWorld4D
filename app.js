'use strict';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const touchPlayer = !matchMedia('(any-hover: hover)').matches;
const demoButtons = [...document.querySelectorAll('.demo-scenes button')];
const demoVideos = demoButtons.map(button => document.getElementById(button.getAttribute('aria-controls')));
const autoSwitch = document.querySelector('.demo-auto');
const demoSteps = document.querySelector('.demo-steps');
const stepButtons = [...demoSteps.querySelectorAll('button')];
const stepStarts = stepButtons.map(button => Number(button.dataset.start));
const linkedDemo = () => demoButtons.findIndex(button => location.hash === '#' + button.id);
let activeDemo = Math.max(0, linkedDemo());
let autoAdvance = !reducedMotion.matches;

function playDemo() {
  demoVideos[activeDemo].play().catch(() => { /* Playback can still be started manually. */ });
}

let currentStep = -1;
let stepFrame;
function syncStep() {
  cancelAnimationFrame(stepFrame);
  const video = demoVideos[activeDemo];
  const time = video.currentTime;
  let index = stepStarts.length - 1;
  while (index > 0 && time < stepStarts[index]) index--;
  if (index !== currentStep) {
    stepButtons[currentStep]?.removeAttribute('aria-current');
    stepButtons[index]?.setAttribute('aria-current', 'step');
    currentStep = index;
  }
  // Keep the mobile control bar clear of the three frame numbers during the intro.
  if (touchPlayer) {
    const controls = index !== 0 || video.paused;
    if (video.controls !== controls) video.controls = controls;
  }
  // Follow the media clock so the highlighted chapter changes with the picture.
  if (!video.paused && !video.ended) stepFrame = requestAnimationFrame(syncStep);
}

stepButtons.forEach((button, i) => {
  button.addEventListener('click', () => {
    demoVideos[activeDemo].currentTime = stepStarts[i];
    syncStep();
    playDemo();
  });
});

function showDemo(index, automatic, play = true) {
  const previous = demoVideos[activeDemo];
  const transferFocus = document.activeElement === previous;
  if (index !== activeDemo) {
    previous.pause();
    previous.currentTime = 0;
  }
  activeDemo = index;
  autoAdvance = automatic;
  autoSwitch.setAttribute('aria-checked', String(autoAdvance));
  demoVideos.forEach((video, i) => {
    video.hidden = i !== index;
    video.loop = i === index && !autoAdvance;
    demoButtons[i].setAttribute('aria-pressed', String(i === index));
  });
  demoSteps.querySelector('.demo-name').textContent = demoButtons[index].textContent;
  syncStep();
  if (transferFocus) demoVideos[index].focus({ preventScroll: true });
  if (play) playDemo();
}

demoButtons.forEach((button, i) => {
  button.addEventListener('click', () => showDemo(i, i === activeDemo && !autoAdvance));
  for (const event of ['playing', 'pause', 'seeked']) demoVideos[i].addEventListener(event, syncStep);
  demoVideos[i].addEventListener('ended', () => {
    if (autoAdvance && activeDemo === i) showDemo((i + 1) % demoVideos.length, true);
  });
  demoVideos[i].addEventListener('playing', () => {
    if (autoAdvance) demoVideos[(i + 1) % demoVideos.length].preload = 'auto';
  });
});
autoSwitch.addEventListener('click', () => showDemo(activeDemo, !autoAdvance));
window.addEventListener('hashchange', () => {
  const index = linkedDemo();
  if (index >= 0) showDemo(index, !reducedMotion.matches, !reducedMotion.matches);
});
showDemo(activeDemo, autoAdvance, false);
demoSteps.hidden = false;
document.querySelector('.demo-tools').hidden = false;
if (touchPlayer) {
  for (const video of demoVideos) {
    video.addEventListener('click', () => {
      if (!video.controls) video.pause();
    });
  }
} else {
  for (const video of demoVideos) {
    const description = video.getAttribute('aria-label');
    const updateLabel = () => {
      video.setAttribute('aria-label', (video.paused ? 'Play. ' : 'Pause. ') + description);
    };
    const togglePlayback = () => {
      if (video.paused) video.play().catch(updateLabel);
      else video.pause();
    };
    video.controls = false;
    video.tabIndex = 0;
    video.setAttribute('role', 'button');
    video.style.cursor = 'pointer';
    video.addEventListener('click', togglePlayback);
    video.addEventListener('keydown', event => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (!event.repeat) togglePlayback();
    });
    video.addEventListener('play', updateLabel);
    video.addEventListener('pause', updateLabel);
    updateLabel();
  }
}

if (!reducedMotion.matches) {
  const demoObserver = new IntersectionObserver(entries => {
    for (const { intersectionRatio } of entries) {
      if (intersectionRatio < 0.5) continue;
      demoObserver.disconnect();
      if (!demoVideos[activeDemo].played.length) playDemo();
    }
  }, { threshold: 0.5 });
  demoObserver.observe(document.querySelector('.demo'));
}

// Sample times and orbit angles follow the supplementary visualizations.
// Each orbit is rendered at one fixed time. Time sequences use evenly spaced samples.
const dycheck = { dataset: 'DyCheck', count: 31, fps: 8, start: 1, stride: 2, hasComparisons: true };
const replica = { dataset: 'Dynamic Replica', count: 21, fps: 6, stride: 1 };
const kitti = { ...replica, dataset: 'Virtual KITTI 2' };
const scenes = [
  { id: 'rollerblade', title: 'Rollerblade', dataset: 'DAVIS', count: 18, fps: 10, start: 0, stride: 1,
    orbit: { time: 9, count: 7, step: 3, fps: 7 } },
  { ...dycheck, id: 'windmill', title: 'Paper Windmill', orbit: { time: 59, count: 11, step: .5, fps: 12 } },
  { ...dycheck, id: 'spin', title: 'Spin', orbit: { time: 33, count: 19, step: .5, fps: 12 } },
  { id: 'walking', title: 'Walking Halfsphere', dataset: 'TUM-Dynamics', count: 15, fps: 5,
    start: 3, stride: 6, hasComparisons: true, orbit: { time: 69, count: 13, step: .5, fps: 12 } },
  { ...replica, id: 'room', title: 'Bedroom', start: 89, orbit: { time: 101, count: 13, step: .5, fps: 8 } },
  { ...replica, id: 'cat', title: 'Person and Cat', start: 139, orbit: { time: 153, count: 13, step: .5, fps: 8 } },
  { ...kitti, id: 'white-suv', title: 'White SUV', start: 373, orbit: { time: 383, count: 5, step: .5, fps: 8 } },
  { ...kitti, id: 'red-suv', title: 'Red SUV', start: 86, orbit: { time: 94, count: 5, step: .5, fps: 8 } }
];

const media = (scene, name) => 'assets/media/' + scene.id + '/' + name + '.webp';
const midpoint = count => Math.floor(count / 2);

// A sheet holds one sequence, row by row. Drawing the same index on every
// canvas avoids drift between video players and also works over file://.
async function loadSheet(canvas, url, count) {
  const sheet = new Image();
  sheet.src = url;
  await sheet.decode();
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const w = sheet.naturalWidth / cols;
  const h = sheet.naturalHeight / rows;
  const ctx = canvas.getContext('2d', { alpha: false });
  return index => {
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.drawImage(sheet, index % cols * w, Math.floor(index / cols) * h, w, h, 0, 0, w, h);
  };
}

function createPlayer(root) {
  const button = root.querySelector('.play');
  const scrubber = root.querySelector('.playback input');
  const position = root.querySelector('.position');
  const status = root.querySelector('.status');
  let playing = !reducedMotion.matches;
  let visible = false;
  let sequence, pending, timer;
  let index = 0;
  let direction = 1;
  let draws = [];

  function paint() {
    const { scene, orbit, count } = sequence;
    const angle = orbit && (index - midpoint(count)) * scene.orbit.step;
    const stamp = orbit ? 't=' + scene.orbit.time + ' · ' + (angle > 0 ? '+' : '') + angle + '°'
                        : 't=' + (scene.start + index * scene.stride);
    position.textContent = stamp;
    scrubber.value = index;
    scrubber.setAttribute('aria-valuetext', stamp);
    draws.forEach(draw => draw(index));
  }

  function syncPlayback() {
    clearInterval(timer);
    button.textContent = playing ? 'Pause' : 'Play';
    if (!visible || !playing || document.hidden || !draws.length) return;
    timer = setInterval(() => {
      if (sequence.orbit && (index === 0 || index === sequence.count - 1)) {
        direction = index === 0 ? 1 : -1;
      }
      index = (index + direction + sequence.count) % sequence.count;
      paint();
    }, 1000 / sequence.fps);
  }

  async function load() {
    const request = pending;
    pending = null;
    try {
      const painters = await Promise.all(request.layers.map(([canvas, name]) =>
        loadSheet(canvas, media(request.scene, name), request.count)));
      if (request !== sequence) return;
      draws = painters;
      status.hidden = true;
      paint();
      syncPlayback();
    } catch {
      if (request !== sequence) return;
      status.textContent = 'Could not load this sequence. Choose a scene to try again.';
      playing = false;
      syncPlayback();
    }
  }

  function show(scene, layers, orbit, start) {
    const { count, fps } = orbit ? scene.orbit : scene;
    sequence = pending = { scene, layers, count, fps, orbit };
    draws = [];
    index = start;
    direction = 1;
    scrubber.max = count - 1;
    scrubber.setAttribute('aria-label', orbit ? 'Camera angle' : 'Frame');
    position.classList.toggle('angle', orbit);
    status.textContent = 'Loading frames…';
    status.hidden = false;
    paint();
    syncPlayback();
    if (visible) load();
  }

  function seek(frame) {
    playing = false;
    index = Math.max(0, Math.min(sequence.count - 1, frame));
    syncPlayback();
    paint();
  }

  button.onclick = () => {
    playing = !playing;
    syncPlayback();
    if (!draws.length && !pending) {
      pending = sequence;
      load();
    }
  };
  scrubber.oninput = () => seek(scrubber.valueAsNumber);
  document.addEventListener('visibilitychange', syncPlayback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
    if (visible && pending) load();
  }).observe(root);
  return { show, seek, get frame() { return index; } };
}

function createViewer() {
  const section = document.querySelector('#scenes');
  const root = section.querySelector('.viewer');
  const player = createPlayer(root);
  const stage = root.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  const modes = [...root.querySelectorAll('.modes button')];
  const choices = section.querySelector('.thumbs');
  const slider = root.querySelector('input');
  const note = section.querySelector('.note');
  let scene, mode;

  function select(nextScene, nextMode) {
    const sameTime = nextScene === scene && nextMode !== 'orbit' && mode !== 'orbit';
    scene = nextScene;
    const supports = key => key !== 'rgb' || scene.id !== 'rollerblade';
    mode = supports(nextMode) ? nextMode : 'render';
    for (const choice of choices.children) {
      choice.setAttribute('aria-pressed', choice.dataset.id === scene.id);
    }
    for (const button of modes) {
      button.hidden = !supports(button.dataset.mode);
      button.setAttribute('aria-pressed', button.dataset.mode === mode);
    }
    const orbit = mode === 'orbit';
    const start = orbit ? midpoint(scene.orbit.count) : sameTime ? player.frame : midpoint(scene.count);
    const label = scene.dataset + ' · ' + scene.title;
    root.querySelector('#scene-label').textContent = label;
    canvas.setAttribute('aria-label', label + ', ' + root.querySelector('.modes [aria-pressed=true]').textContent);
    if (mode === 'rgb') {
      note.textContent = 'PixWorld4D generates this RGB video directly from sparse input frames.';
    } else if (mode === 'tracks') {
      note.textContent = 'We track points using predicted 2D optical flow. The colored trails compensate for background motion.';
      if (scene.id === 'rollerblade') {
        note.textContent += ' This example overlays PixWorld4D tracks on MoVieS renderings.';
      } else if (scene.dataset === 'Dynamic Replica') {
        note.textContent += ' Ground-truth frames guided local corrections to the renderings.';
      } else if (scene.dataset === 'Virtual KITTI 2') {
        note.textContent += ' The underlying renderings use per-frame Gaussians without transport.';
      }
    } else if (scene.id === 'rollerblade') {
      note.textContent = 'For this DAVIS example, we completed the background using the first, middle and last frames with the provided foreground masks. We removed some Gaussians near the scene boundaries for the orbit view.';
    } else if (scene.stride > 1) {
      note.textContent = 'The time sequence shows held-out frames. The viewpoint sequence varies the camera angle at a fixed time.';
    } else {
      note.textContent = 'The model receives one RGB frame every five frames. The viewpoint sequence varies the camera angle at a fixed time.';
    }
    player.show(scene, [[canvas, mode]], orbit, start);
  }

  for (const item of scenes) {
    const button = document.createElement('button');
    const image = document.createElement('img');
    const title = document.createElement('span');
    image.alt = '';
    image.loading = 'lazy';
    image.src = media(item, 'thumb');
    title.textContent = item.title;
    button.dataset.id = item.id;
    button.append(image, title);
    button.onclick = () => select(item, mode);
    choices.append(button);
  }
  modes.forEach(button => button.onclick = () => select(scene, button.dataset.mode));
  stage.onpointerdown = event => {
    if (event.button !== 0 || !event.isPrimary) return;
    stage.setPointerCapture(event.pointerId);
    const bounds = stage.getBoundingClientRect();
    const scrub = e => {
      if (stage.hasPointerCapture(e.pointerId)) {
        player.seek(Math.round((e.clientX - bounds.left) / bounds.width * slider.max));
      }
    };
    stage.onpointermove = scrub;
    scrub(event);
  };
  select(scenes[0], 'render');
  section.hidden = false;
}

function createComparison() {
  const section = document.querySelector('#comparisons');
  const player = createPlayer(section.querySelector('.slide'));
  const choices = scenes.filter(scene => scene.hasComparisons);
  const axes = section.querySelectorAll('[data-axis]');
  const baselines = section.querySelectorAll('[data-baseline]');
  const dots = section.querySelector('.dots');
  const prev = section.querySelector('.previous');
  const next = section.querySelector('.next');
  const wipe = section.querySelector('.wipe');
  const split = wipe.querySelector('input');
  const reference = section.querySelector('.reference');
  const preview = reference.querySelector('canvas');
  const ours = section.querySelector('.ours');
  const other = section.querySelector('.baseline');
  let active = 0;
  let orbit = false;
  let baseline = baselines[0];

  function show(index, keepFrame = false) {
    active = (index + choices.length) % choices.length;
    const scene = choices[active];
    const before = choices[(active + choices.length - 1) % choices.length];
    const after = choices[(active + 1) % choices.length];
    prev.style.setProperty('--preview', 'url("' + media(before, 'thumb') + '")');
    next.style.setProperty('--preview', 'url("' + media(after, 'thumb') + '")');
    [...dots.children].forEach((dot, i) => dot.setAttribute('aria-current', i === active));
    baselines.forEach(button => button.setAttribute('aria-pressed', button === baseline));
    section.querySelector('.caption').textContent = scene.dataset + ' · ' + scene.title;
    section.querySelector('.right').textContent = baseline.textContent;
    other.setAttribute('aria-label', baseline.textContent + ' rendering');
    const layers = orbit
      ? [[preview, 'orbit'], [ours, 'orbit-crop'], [other, 'orbit-' + baseline.dataset.baseline]]
      : [[preview, 'truth'], [ours, 'render'], [other, baseline.dataset.baseline]];
    const count = orbit ? scene.orbit.count : scene.count;
    player.show(scene, layers, orbit, keepFrame ? player.frame : midpoint(count));
  }
  axes.forEach(button => button.onclick = () => {
    orbit = button.dataset.axis === 'viewpoint';
    axes.forEach(axis => axis.setAttribute('aria-pressed', axis === button));
    // The supplement has enhanced baselines only for the time sequences.
    baselines.forEach(item => item.hidden = orbit && item.dataset.baseline.endsWith('-plus'));
    if (baseline.hidden) {
      const baseName = baseline.dataset.baseline.replace('-plus', '');
      baseline = [...baselines].find(item => item.dataset.baseline === baseName);
    }
    section.querySelector('.intro').textContent = orbit
      ? 'Drag the divider to compare methods at the same camera angle. The smaller image shows the full PixWorld4D view.'
      : 'Drag the divider to compare methods at the same timestamp. The smaller image shows the ground truth.';
    section.querySelector('.note').textContent = orbit
      ? 'The camera moves around a fixed moment. The comparison shows the center crop from each method.'
      : 'C4G+ and NeoVerse+ include the generative enhancement step.';
    reference.classList.toggle('full', orbit);
    reference.querySelector('.badge').textContent = orbit ? 'Full view' : 'Ground truth';
    preview.setAttribute('aria-label', orbit ? 'Full PixWorld4D rendering' : 'Ground truth');
    show(active);
  });
  split.oninput = () => {
    wipe.style.setProperty('--split', split.value + '%');
    split.setAttribute('aria-valuetext', split.value + '%');
  };
  prev.onclick = () => show(active - 1);
  next.onclick = () => show(active + 1);
  choices.forEach((scene, i) => {
    const dot = document.createElement('button');
    dot.setAttribute('aria-label', scene.title);
    dot.onclick = () => show(i);
    dots.append(dot);
  });
  baselines.forEach(button => button.onclick = () => {
    baseline = button;
    show(active, true);
  });
  show(0);
  section.hidden = false;
}

function enableCopy() {
  const copy = document.querySelector('#copy');
  const code = document.querySelector('code');
  let reset;
  copy.hidden = false;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      copy.textContent = 'Copied';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(code);
      copy.textContent = document.execCommand('copy') ? 'Copied' : 'Text selected';
    }
    clearTimeout(reset);
    reset = setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
  };
}

createViewer();
createComparison();
enableCopy();
