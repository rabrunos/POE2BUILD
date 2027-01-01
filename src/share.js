// Links to one catalog entry. Each bundled entry has a static wiki page,
// because chat apps read the preview from HTML and never run the app.
const wikiRoutes = { I: 'item', G: 'skill', S: 'support', H: 'item-skill' };
const wikiLanguage = uiLanguage === 'pt' ? 'pt' : 'en';
function wikiRoute(x) {
  const slug = x.source
    .split('|')
    .slice(1)
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return wikiRoutes[x.kind] + '/' + slug;
}
const fromRoute = (route) => catalog.find((x) => wikiRoute(x) === route);
function entryLink(x) {
  // Entries found by an online update have no page until the next release.
  const path = x.extra ? './#' + wikiRoute(x) : './wiki/' + wikiLanguage + '/' + wikiRoute(x) + '/';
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
async function shareLink({ title, text, url, picture = '' }) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  showGeneral(
    localeText('Compartilhar') + ' · ' + title,
    '<div class="shareBox">' +
      picture +
      '<input readonly translate="no" aria-label="Link" value="' +
      attr(url) +
      '"><div class="shareActions"><button class="primary" data-copylink="' +
      attr(url) +
      '">' +
      icon('copy') +
      'Copiar link</button><a class="secondary" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' +
      attr(encodeURIComponent(text + '\n' + url)) +
      '">WhatsApp</a></div></div>',
  );
}
function shareEntry(x) {
  return shareLink({
    title: x.n,
    text: x.n + ' · Path of Exile 2',
    url: entryLink(x),
    picture: x.extra
      ? ''
      : '<img alt="" width="800" height="420" src="./wiki/img/' + attr(wikiRoute(x)) + '.jpg">',
  });
}

// Open the entry named in the address, such as #item/headhunter.
function openLinked() {
  const route = decodeURIComponent(location.hash.slice(1));
  if (!Object.values(wikiRoutes).includes(route.split('/')[0])) return;
  browserHistory.replaceState(null, '', location.pathname + location.search);
  const x = fromRoute(route);
  if (!x) return say(localeText('Este link aponta para um item que não está no catálogo.'));
  browse(x.kind);
  const index = visibleRows.findIndex((entry) => entry.skill === x);
  while (rendered <= index) addRows();
  choose(x, index);
  $('row' + index).scrollIntoView({ block: 'center' });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-share],[data-copylink]');
  if (!b) return;
  if (b.dataset.copylink) copyText(b.dataset.copylink, 'Link copiado');
  else shareEntry(byId.get(b.dataset.share));
});
window.addEventListener('hashchange', openLinked);
if ($('wiki')) $('wiki').href = './wiki/' + wikiLanguage + '/';
