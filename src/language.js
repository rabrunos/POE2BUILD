'use strict';
// One table for every language. slug is the address, db is the PoE2DB address.
const languages = {
  pt: { slug: 'pt-br', tag: 'pt-BR', label: 'PT-BR', name: 'Português (Brasil)', db: 'br' },
  en: { slug: 'en', tag: 'en', label: 'EN', name: 'English', db: 'us' },
  es: { slug: 'es', tag: 'es', label: 'ES', name: 'Español', db: 'es' },
  fr: { slug: 'fr', tag: 'fr', label: 'FR', name: 'Français', db: 'fr' },
  de: { slug: 'de', tag: 'de', label: 'DE', name: 'Deutsch', db: 'de' },
};
const supportedLanguages = Object.keys(languages);
function browserLanguage(tags) {
  return (
    tags.map((t) => t.toLowerCase().split(/[-_]/)[0]).find((t) => supportedLanguages.includes(t)) || 'en'
  );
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
