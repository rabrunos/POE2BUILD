'use strict';
// One table for every language. slug is the address, db is the PoE2DB address.
const languages = {
  pt: { slug: 'pt-br', tag: 'pt-BR', label: 'PT-BR', name: 'Português (Brasil)', db: 'br' },
  en: { slug: 'en', tag: 'en', label: 'EN', name: 'English', db: 'us' },
  es: { slug: 'es', tag: 'es', label: 'ES', name: 'Español', db: 'es' },
  fr: { slug: 'fr', tag: 'fr', label: 'FR', name: 'Français', db: 'fr' },
  de: { slug: 'de', tag: 'de', label: 'DE', name: 'Deutsch', db: 'de' },
  ru: { slug: 'ru', tag: 'ru', label: 'RU', name: 'Русский', db: 'ru' },
  ja: { slug: 'ja', tag: 'ja', label: 'JA', name: '日本語', db: 'jp' },
  ko: { slug: 'ko', tag: 'ko', label: 'KO', name: '한국어', db: 'kr' },
  th: { slug: 'th', tag: 'th', label: 'TH', name: 'ไทย', db: 'th' },
  tw: { slug: 'zh-tw', tag: 'zh-Hant', label: '繁中', name: '繁體中文', db: 'tw' },
  cn: { slug: 'zh-cn', tag: 'zh-Hans', label: '简中', name: '简体中文', db: 'cn' },
};
const supportedLanguages = Object.keys(languages);
// Text inside the code is written in these languages, in this order.
// The others keep theirs in locales/<language>/ui.json, listed by the English text.
const wordOrder = ['pt', 'en', 'es', 'fr', 'de'];
function browserLanguage(tags) {
  const known = (tag) => {
    const [main, ...rest] = tag.toLowerCase().split(/[-_]/);
    if (main === 'zh')
      return !rest.includes('hans') && rest.some((part) => ['hant', 'tw', 'hk', 'mo'].includes(part))
        ? 'tw'
        : 'cn';
    return supportedLanguages.find((key) => languages[key].tag.split('-')[0] === main);
  };
  return tags.map(known).find(Boolean) || 'en';
}
// The address decides the language. Without one, use the last manual choice, then the browser.
function preferredLanguage() {
  let chosen;
  try {
    chosen = localStorage.getItem('atlas.language');
  } catch {}
  return supportedLanguages.includes(chosen)
    ? chosen
    : browserLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
}
const uiLanguage = document.documentElement?.dataset?.language || preferredLanguage();
const uiTag = languages[uiLanguage].tag;
const uiSlug = languages[uiLanguage].slug;
// Only a manual choice is stored. "auto" goes back to the browser language.
function switchLanguage(value) {
  try {
    if (value === 'auto') localStorage.removeItem('atlas.language');
    else localStorage.setItem('atlas.language', value);
  } catch {}
  const next = value === 'auto' ? preferredLanguage() : value;
  const path = location.pathname.replace('/' + uiSlug + '/', '/' + languages[next].slug + '/');
  location.assign(path + location.search + location.hash);
}
