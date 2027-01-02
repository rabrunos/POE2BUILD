// Links to one catalog entry. Each bundled entry has a static almanac page,
// because chat apps read the preview from HTML and never run the app.
const entryRoutes = { I: 'item', G: 'skill', S: 'support', H: 'item-skill' };
function entryRoute(x) {
  const slug = x.source
    .split('|')
    .slice(1)
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return entryRoutes[x.kind] + '/' + slug;
}
const fromRoute = (route) => catalog.find((x) => entryRoute(x) === route);
function entryLink(x) {
  // Entries found by an online update have no page until the next release.
  const path = './' + uiSlug + (x.extra ? '/build/#' + entryRoute(x) : '/' + entryRoute(x) + '/');
  return new URL(path, document.baseURI).href;
}

async function copyText(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    say(localeText(done));
  } catch {
    window.prompt(localeText('Copiar link'), text);
  }
}
// Phones open the system share sheet. Elsewhere a dialog offers the link.
const canShare = () => !!navigator.share && matchMedia('(pointer: coarse)').matches;
let pendingShare;
function shareControls(share) {
  pendingShare = share;
  return (
    '<input readonly translate="no" aria-label="Link" value="' +
    attr(share.url) +
    '"><div class="shareActions"><button type="button" class="primary" data-copylink>' +
    icon('copy') +
    'Copiar link</button>' +
    (canShare()
      ? '<button type="button" class="secondary" data-sendlink>' + icon('share') + 'Compartilhar</button>'
      : '<a class="secondary" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' +
        attr(encodeURIComponent(share.text + '\n' + share.url)) +
        '">WhatsApp</a>') +
    '</div>'
  );
}
async function shareLink(share, picture = '') {
  if (canShare()) {
    try {
      const { title, text, url } = share;
      await navigator.share({ title, text, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  showGeneral(
    localeText('Compartilhar') + ' · ' + share.title,
    '<div class="shareBox">' + picture + shareControls(share) + '</div>',
  );
}
function shareEntry(x) {
  return shareLink(
    { title: x.n, text: x.n + ' · Path of Exile 2', url: entryLink(x) },
    x.extra ? '' : '<img alt="" width="800" height="420" src="./assets/preview/' + attr(entryRoute(x)) + '.jpg">',
  );
}

// Keep the open tab in the address, so reload and back return to it.
function rememberTab(active) {
  const hash = { favorites: '#favorites', builder: '#my-build', treeTab: '#tree' }[active] || '';
  if (location.hash !== hash) browserHistory.replaceState(null, '', location.pathname + location.search + hash);
}
// Open what the address names. Examples: #item/headhunter, #use/item/headhunter, #favorites or a build code.
function openLinked(hash = location.hash) {
  const text = hash.slice(1);
  if (text === 'favorites') return tabs.favorites();
  if (text === 'my-build') return tabs.builder();
  if (text === 'tree') return tabs.treeTab();
  if (text === 'about' || text === 'updates') return $(text === 'about' ? 'about' : 'refresh').click();
  if (/^plan[?&]/.test(text)) return openNamedBuild(text);
  const code = text.match(/^(?:build=)?([zj][\w-]{8,})$/)?.[1];
  if (code) return openBuildLink(code);
  const route = text.replace(/^use\//, '');
  if (!Object.values(entryRoutes).includes(route.split('/')[0])) return;
  const x = fromRoute(route);
  if (!x) return say(localeText('Este link aponta para um item que não está no catálogo.'));
  browse(x.kind);
  const index = rowOf(x);
  while (rendered <= index) addRows();
  choose(x, index);
  $('row' + index).scrollIntoView({ block: 'center' });
  rememberTab('catalog');
  if (route !== text && x.kind !== 'H') addToPlan(x);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-share],[data-copylink],[data-sendlink]');
  if (!b) return;
  if ('copylink' in b.dataset) copyText(pendingShare.url, 'Link copiado');
  else if ('sendlink' in b.dataset) shareLink(pendingShare);
  else shareEntry(byId.get(b.dataset.share));
});
window.addEventListener('hashchange', () => openLinked());
