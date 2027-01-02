'use strict';
// Store only validated file stems. No remote markup or arbitrary URLs enter the player.
const tutorialBase = 'https://cdn.poe2db.tw/image/Art/Videos/SkillTutorials/';
const validTutorial = (s) => typeof s === 'string' && /^[A-Za-z0-9_ -]{1,120}$/.test(s);
const videoCache = 'atlas.videoIndex.v1';
const videoDay = 86400000;
const clipProbes = new Map();
let videoIndex = Object.create(null);
function mergeVideos(map) {
  for (const [slug, stem] of Object.entries(map || {}))
    if (/^[A-Za-z0-9_%-]{1,160}$/.test(slug) && validTutorial(stem)) videoIndex[slug] = stem;
}
function tutorialSkills(x) {
  if (x.kind === 'I') return x.keys.map((k) => byId.get(idOf(k))).filter(Boolean);
  return x.kind === 'S' ? [] : [x];
}
function hasTutorial(x) {
  return tutorialSkills(x).some((g) => !!videoIndex[g.u]);
}
function videoSlot(x) {
  return tutorialSkills(x)
    .map(
      (g) =>
        '<div class="previewSlot" data-preview="' +
        attr(g.id) +
        '" data-granted="' +
        (x.kind === 'I' || x.kind === 'H') +
        '"></div>',
    )
    .join('');
}
function showTutorial(box, g, stem) {
  if (!box.isConnected || !validTutorial(stem) || box.dataset.stem === stem) return;
  box.dataset.stem = stem;
  const label = localeText('Demonstração') + ' · ' + g.n;
  const url = tutorialBase + encodeURIComponent(stem) + '.webm';
  box.innerHTML =
    '<figure class="tutorial"><figcaption><strong>' +
    esc(label) +
    '</strong><a href="' +
    url +
    '" target="_blank" rel="noopener noreferrer">' +
    esc(localeText('Abrir vídeo')) +
    icon('external-link') +
    '</a></figcaption><video muted loop controls playsinline preload="none" aria-label="' +
    attr(label) +
    '"></video>' +
    (box.dataset.granted === 'true'
      ? '<small>' + esc(localeText('Prévia da habilidade base. A versão do item pode variar.')) + '</small>'
      : '') +
    '</figure>';
  const player = box.querySelector('video');
  player.muted = true;

  player.addEventListener('error', () => {
    if (!player.isConnected) return;
    player.replaceWith(document.createTextNode(localeText('Vídeo indisponível no momento.')));
    playback.unobserve(player);
  });
  player.addEventListener('play', () => {
    for (const v of document.querySelectorAll('.tutorial video')) if (v !== player && !v.paused) v.pause();
  });
  player.dataset.source = url;
  playback.observe(player);
}
function resumePreview(v) {
  if (!v.isConnected || !v.dataset.visible || document.hidden) return;
  const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (dialog && !dialog.contains(v)) return;
  if (!v.src) v.src = v.dataset.source;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) {
    v.play().catch(() => {}); // Controls remain available when autoplay is blocked.
  }
}
const playback = new IntersectionObserver(
  (entries) => {
    for (const { target: v, isIntersecting } of entries) {
      if (!v.isConnected) {
        playback.unobserve(v);
        continue;
      }
      if (!isIntersecting) {
        delete v.dataset.visible;
        v.pause();
        continue;
      }
      v.dataset.visible = '1';
      setTimeout(() => resumePreview(v), 180);
    }
  },
  { threshold: 0 },
);
function pauseCovered() {
  const active = [...document.querySelectorAll('dialog[open]')].at(-1);
  for (const v of document.querySelectorAll('.tutorial video')) {
    if (document.hidden || (active && !active.contains(v))) {
      if (!v.paused) {
        v.dataset.resume = '1';
        v.pause();
      }
    } else if (v.dataset.resume) {
      delete v.dataset.resume;
      resumePreview(v);
    }
  }
}
document.addEventListener('visibilitychange', pauseCovered);
new MutationObserver((records) => {
  let changed = false;
  for (const r of records) {
    if (r.type === 'attributes') {
      changed = true;
      continue;
    }
    for (const el of r.removedNodes) {
      if (el.nodeType !== 1 || el.isConnected) continue;
      for (const v of el.querySelectorAll('.tutorial video')) {
        playback.unobserve(v);
        v.pause();
        v.removeAttribute('src');
        v.load();
      }
      for (const box of el.querySelectorAll('[data-preview]')) previewWatch.unobserve(box);
    }
  }
  if (changed) pauseCovered();
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
// Metadata-only discovery for new skills between index refreshes. Failed guesses stay invisible.
function discoverTutorial(g) {
  const stem = g.e.replace(/[^A-Za-z0-9]/g, '');
  if (!validTutorial(stem)) return;
  const key = 'atlas.preview.' + stem;
  const memo = localRead(key, null);
  if (memo && Date.now() - memo.at < videoDay) return memo.ok ? stem : null;
  if (clipProbes.has(stem)) return clipProbes.get(stem);
  const task = new Promise((resolve) => {
    const probe = document.createElement('video');
    const finish = (ok) => {
      clearTimeout(timer);
      probe.onloadedmetadata = probe.onerror = null;
      if (ok !== null && navigator.onLine) saveLocal(key, { at: Date.now(), ok });
      probe.removeAttribute('src');
      probe.load();
      resolve(ok ? stem : null);
    };
    const timer = setTimeout(() => finish(null), 12000);
    probe.preload = 'metadata';
    probe.muted = true;
    probe.onloadedmetadata = () => finish(probe.videoWidth > 0);
    probe.onerror = () => finish(false);
    probe.src = tutorialBase + encodeURIComponent(stem) + '.webm';
  });
  clipProbes.set(stem, task);
  task.finally(() => clipProbes.delete(stem));
  return task;
}
const previewWatch = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const box = entry.target;
    previewWatch.unobserve(box);
    const g = byId.get(box.dataset.preview);
    if (!g || !box.isConnected) continue;
    if (videoIndex[g.u]) showTutorial(box, g, videoIndex[g.u]);
    else if (automatic && navigator.onLine && !navigator.connection?.saveData) {
      setTimeout(() => {
        if (!box.isConnected || !box.getClientRects().length || videoIndex[g.u]) return;
        Promise.resolve(discoverTutorial(g)).then((stem) => {
          if (!stem || videoIndex[g.u]) return;
          videoIndex[g.u] = stem;
          for (const el of document.querySelectorAll('[data-preview]')) {
            const skill = byId.get(el.dataset.preview);
            if (skill?.u === g.u) showTutorial(el, skill, stem);
          }
        });
      }, 350);
    }
  }
});
function observePreviews(el) {
  for (const box of el.querySelectorAll('[data-preview]')) previewWatch.observe(box);
}
async function setupTutorials() {
  try {
    mergeVideos(await readResource('data/videos.json'));
  } catch {}
  const saved = localRead(videoCache, null);
  mergeVideos(saved?.files);
  for (const g of data.gems) {
    if (g.kind === 'S' || videoIndex[g.u]) continue;
    const stem = g.e.replace(/[^A-Za-z0-9]/g, '');
    const checked = localRead('atlas.preview.' + stem, null);
    if (checked?.ok && Date.now() - checked.at < videoDay && validTutorial(stem)) videoIndex[g.u] = stem;
  }
  if (automatic && navigator.onLine && (!saved || Date.now() - saved.at > videoDay)) void refreshTutorials();
}
async function refreshTutorials() {
  try {
    const raw = await remoteText(
      'https://raw.githubusercontent.com/rabrunos/poe2-almanac/main/data/videos.json',
    );
    const files = JSON.parse(raw);
    if (!files || Array.isArray(files) || Object.keys(files).length < 100) return;
    mergeVideos(files);
    if (typeof buildMode !== 'undefined' && !buildMode && $('withVideo').checked) render(true);
    saveLocal(videoCache, { at: Date.now(), files: videoIndex });
    for (const box of document.querySelectorAll('[data-preview]')) {
      const g = byId.get(box.dataset.preview);
      if (g && videoIndex[g.u]) showTutorial(box, g, videoIndex[g.u]);
    }
  } catch {} // Keep the packaged index on offline or rate-limited connections.
}
