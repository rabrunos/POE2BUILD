'use strict';
let syncing = false,
  syncNote = '',
  automatic = localRead('atlas.auto', true),
  lastCheck = localRead('atlas.last', ''),
  cached = [];
function setSyncStatus(s) {
  syncNote = s;
  if ($('syncMsg')) $('syncMsg').textContent = s;
}
function getDB() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('atlas-poe2-v2', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('updates');
    r.onerror = () => reject(r.error);
    r.onsuccess = () => resolve(r.result);
  });
}
async function cacheRead() {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('updates', 'readonly'),
      req = tx.objectStore('updates').get('releases');
    tx.oncomplete = () => {
      resolve(req.result || []);
      db.close();
    };
    tx.onerror = () => reject(tx.error);
  });
}
async function cacheWrite(rows) {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('updates', 'readwrite');
    tx.objectStore('updates').put(rows, 'releases');
    tx.oncomplete = () => {
      resolve();
      db.close();
    };
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}
async function remoteText(url) {
  const ctrl = new AbortController(),
    t = setTimeout(() => ctrl.abort(), 28000);
  try {
    const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctrl.signal });
    if (!r.ok) throw Error('HTTP ' + r.status);
    const s = await r.text();
    if (s.length > 24000000) throw Error('Arquivo fora do tamanho esperado');
    return s;
  } finally {
    clearTimeout(t);
  }
}
function adjustAfterSync() {
  reindex();
  fillTypes(true);
  if (buildMode) drawBuild();
  else render(true);
}
function checkRecords(idx) {
  for (const k of ['I', 'G', 'H', 'S']) {
    const before = Object.keys(data.ref).filter((t) => t.startsWith(k + '|'));
    if (before.filter((t) => idx[t]).length < before.length * 0.84) throw Error('A fonte mudou de formato');
  }
  if (!Object.values(idx).some((x) => x.kind === 'I' && x.lines.length >= 4))
    throw Error('Dados incompletos');
}
async function fetchRelease(ver) {
  if (!/^\d+\.\d+\.\d+$/.test(ver)) throw Error('Versão inválida');
  const base =
    'https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/v' + ver + '/src/Data/';
  let files = data.files.slice(),
    content = Object.create(null),
    done = 0;
  try {
    const tree = JSON.parse(await remoteText(releaseURL + '/git/trees/v' + ver + '?recursive=1'));
    const abilities = (tree.tree || [])
      .map((t) => t.path)
      .filter((p) => /^src\/Data\/Skills\/(?:act_|sup_|other)[a-zA-Z0-9_]*\.lua$/.test(p))
      .map((p) => p.slice(9));
    if (abilities.length >= 4 && abilities.length < 50)
      files = [...new Set([...files.filter((f) => !/^Skills\/(?:act_|sup_|other)/.test(f)), ...abilities])];
    let available = (tree.tree || [])
      .map((t) => t.path)
      .filter((p) => /^src\/Data\/Uniques\/[a-zA-Z0-9_]+\.lua$/.test(p))
      .map((p) => p.slice(9));
    if (available.length > 15 && available.length < 100)
      files = [...new Set([...files.filter((f) => !/^Uniques\/\w+\.lua$/.test(f)), ...available])];
  } catch {}
  const q = files.slice();
  const worker = async () => {
    while (q.length) {
      let f = q.shift();
      const s = await remoteText(base + f);
      if (!/return \{|return function|data\.uniques|^--/m.test(s) || s.includes('<!DOCTYPE html'))
        throw Error('Formato inesperado');
      content[f] = s;
      done++;
      setSyncStatus(
        `${localeText('Conferindo PoB')} ${ver} · ${done} / ${files.length} ${localeText('arquivos')}`,
      );
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  let idx = parsePob(Object.fromEntries(files.map((k) => [k, content[k]])), data.templates);
  checkRecords(idx);
  return idx;
}
async function synchronize() {
  if (syncing) return;
  syncing = true;
  if ($('recheck')) void refreshTutorials();
  $('refresh').classList.add('busy');
  setSyncStatus('Consultando a última versão pública…');
  try {
    if (!navigator.onLine) throw Error('offline');
    const info = JSON.parse(await remoteText(releaseURL + '/releases/latest'));
    const ver = String(info.tag_name || '').replace(/^v/, '');
    if (!/^\d+\.\d+\.\d+$/.test(ver) || !/^\d{4}-\d\d-\d\d/.test(info.published_at))
      throw Error('Fonte não reconhecida');
    let note = '';
    if (later(ver, data.version)) {
      const idx = await fetchRelease(ver);
      const date = info.published_at.slice(0, 10);
      const patch = Object.fromEntries(
        Object.entries(idx).filter(([k, v]) => {
          delete v.past;
          delete v.league;
          return JSON.stringify(v) !== JSON.stringify(data.ref[k]);
        }),
      );
      const res = evolve(patch, ver, date);
      cached.push({ ver, date, patch });
      note = ['PoB ' + ver, res.added + ' ' + localeText('novos registros'), res.edited + ' ' + localeText('alterações')].join(' · ');
      try {
        await cacheWrite(cached);
      } catch {
        note += '. ' + localeText('O navegador só permitiu guardar esta atualização na sessão.');
      }
      adjustAfterSync();
      if ($('syncVer')) $('syncVer').textContent = ver;
      if (!$('syncMsg')) say(note);
    } else note = 'Você já tem a versão mais recente do PoB disponível para consulta.';
    lastCheck = new Date().toISOString();
    saveLocal('atlas.last', lastCheck);
    setSyncStatus(note);
    if ($('lastCheck')) $('lastCheck').textContent = new Date(lastCheck).toLocaleString(uiTag);
  } catch (e) {
    setSyncStatus(
      localeText('Não foi possível atualizar. A base local foi mantida.') +
        ' ' +
        (e.message === 'offline'
          ? localeText('Sem conexão.')
          : e.message.includes('HTTP')
            ? e.message
            : localeText('Confira a internet e o acesso ao GitHub.')),
    );
  } finally {
    syncing = false;
    $('refresh').classList.remove('busy');
  }
}
function updates() {
  showGeneral(
    'Atualizações',
    '<div class="version"><b>Path of Building · <span id="syncVer">' +
      esc(data.version) +
      '</span></b><p>Última consulta concluída · <span id="lastCheck">' +
      (lastCheck ? new Date(lastCheck).toLocaleString(uiTag) : 'Ainda não verificada') +
      '</span></p><button class="primary" id="recheck">' +
      icon('refresh') +
      'Verificar agora</button><p id="syncMsg" role="status">' +
      esc(syncNote) +
      '</p></div>' +
      '<label class="toggle"><input type="checkbox" id="checkauto" ' +
      (automatic ? 'checked' : '') +
      '><span></span>Verificar ao abrir, no máximo uma vez por dia</label>' +
      '<p>O Atlas consulta versões públicas do Path of Building no GitHub. Só baixa os dados quando há uma edição mais nova. Não envia sua build ou seus favoritos.</p><p>Se apenas um valor mudar e a linha for reconhecida, o português é mantido. Linhas novas ficam em inglês. Alterações ambíguas são sinalizadas. Os dados sincronizados ficam no navegador, sem alterar a base publicada.</p><p>O PoB tem cobertura parcial e pode demorar para incluir novidades. Imagens, tabelas por nível e compatibilidade de suportes pertencem à base inicial do PoE2DB.</p><button class="secondary" id="onlychanges">Ver alterações da última base</button> <a href="' +
      repoURL +
      '/releases" target="_blank" rel="noopener noreferrer">Versões ↗</a>',
  );
  $('recheck').onclick = synchronize;
  $('checkauto').onchange = (e) => {
    automatic = e.target.checked;
    saveLocal('atlas.auto', automatic);
  };
  $('onlychanges').onclick = () => {
    browse();
    $('sort').value = 'last';
    $('hist').value = 'changed';
    render();
  };
}
$('refresh').onclick = (e) => {
  e.preventDefault();
  updates();
};
async function boot() {
  reindex();
  fillTypes();
  render();
  try {
    cached = await cacheRead();
    for (const r of cached) {
      if (later(r.ver, data.version)) evolve(r.patch, r.ver, r.date);
    }
    if (cached.length) adjustAfterSync();
  } catch {}
  if (automatic && navigator.onLine && (!lastCheck || Date.now() - Date.parse(lastCheck) > 86400000))
    synchronize();
}
