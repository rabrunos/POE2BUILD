'use strict';
// The same header sits on every page. Tabs are plain links, so it works before the app loads.
const languageSelect = document.getElementById('language');
languageSelect.value = uiLanguage;
languageSelect.onchange = () => switchLanguage(languageSelect.value);
try {
  // The app stores both numbers whenever they change.
  const [favorites, entries] = JSON.parse(localStorage.getItem('atlas.counts')) || [0, 0];
  document.getElementById('favcount').textContent = +favorites;
  document.getElementById('bcount').textContent = +entries;
} catch {}
document.querySelector('.site').dataset.ready = '';
// The list goes beside the entry on wide screens. Reserve its place before the first paint.
if (document.body.classList.contains('page') && matchMedia('(min-width: 801px)').matches)
  document.body.classList.replace('page', 'split');
{
  // Mark the right tab at once when the app opens on favorites or on a build.
  const tab = { '#favorites': 'favorites', '#my-build': 'builder', '#tree': 'treeTab' }[location.hash];
  const opensBuild = /^#(plan[?&]|build=|[zj][\w-]{20})/.test(location.hash);
  const target = document.getElementById(tab || (opensBuild ? 'builder' : ''));
  if (target && document.getElementById('catalog').classList.contains('on')) {
    document.getElementById('catalog').classList.remove('on');
    target.classList.add('on');
  }
}
