import { translations } from './profile-copy.js';

const languageSelect = document.getElementById('site-language');
const languageFlag = document.getElementById('language-flag');
const languageFlags = {
  en: '🇬🇧', es: '🇪🇸', fr: '🇫🇷', pt: '🇵🇹', it: '🇮🇹', th: '🇹🇭',
  vi: '🇻🇳', lo: '🇱🇦', 'zh-CN': '🇨🇳', ko: '🇰🇷', ja: '🇯🇵'
};
const supported = Array.from(languageSelect.options, option => option.value);
const textNodes = Array.from(document.querySelectorAll('[data-copy]'), element => ({
  element,
  key: element.dataset.copy,
  english: element.textContent
}));
const labelNodes = Array.from(document.querySelectorAll('[data-copy-label]'), element => ({
  element,
  key: element.dataset.copyLabel,
  english: element.getAttribute('aria-label')
}));

function initialLanguage() {
  let saved;
  try {
    saved = localStorage.getItem('teacherAlexLanguage');
  } catch {
    // Language selection still works when browser storage is unavailable.
  }
  if (supported.includes(saved)) return saved;
  for (const preferred of navigator.languages || [navigator.language]) {
    const language = preferred?.toLowerCase().split('-')[0];
    const match = supported.find(code => code.toLowerCase().split('-')[0] === language);
    if (match) return match;
  }
  return 'en';
}

function setLanguage(language) {
  const copy = translations[language];
  document.documentElement.lang = language;
  languageSelect.value = language;
  languageFlag.textContent = languageFlags[language];
  for (const { element, key, english } of textNodes) {
    element.textContent = copy?.[key] ?? english;
  }
  for (const { element, key, english } of labelNodes) {
    element.setAttribute('aria-label', copy?.[key] ?? english);
  }
}

setLanguage(initialLanguage());
languageSelect.addEventListener('change', () => {
  setLanguage(languageSelect.value);
  try {
    localStorage.setItem('teacherAlexLanguage', languageSelect.value);
  } catch {
    // The selected language stays active for the current page.
  }
});

const sectionLinks = Array.from(document.querySelectorAll('.section-nav a[href^="#"]'));
const sections = sectionLinks.map(link => document.getElementById(link.hash.slice(1)));
let activeSection = sectionLinks.findIndex(link => link.hasAttribute('aria-current'));
let updateFrame;

function updateSection() {
  updateFrame = undefined;
  const visible = sections.map((section, index) => section.hidden ? -1 : index).filter(index => index >= 0);
  const offset = parseFloat(getComputedStyle(sections[visible[0]]).scrollMarginTop) + 28;
  let sectionIndex = visible[0];
  for (const index of visible) {
    if (sections[index].getBoundingClientRect().top <= offset) sectionIndex = index;
  }

  const atPageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (atPageEnd && window.scrollY > 0) sectionIndex = visible.at(-1);
  if (sectionIndex === activeSection) return;

  sectionLinks[activeSection].removeAttribute('aria-current');
  sectionLinks[sectionIndex].setAttribute('aria-current', 'location');
  activeSection = sectionIndex;
}

function queueSectionUpdate() {
  if (updateFrame === undefined) updateFrame = requestAnimationFrame(updateSection);
}

const siteHeader = document.querySelector('.site-header');
function updateHeaderHeight() {
  document.documentElement.style.setProperty('--sticky-header-height', siteHeader.offsetHeight + 'px');
  queueSectionUpdate();
}
updateHeaderHeight();
new ResizeObserver(updateHeaderHeight).observe(siteHeader);

window.addEventListener('scroll', queueSectionUpdate, { passive: true });
window.addEventListener('resize', queueSectionUpdate);
window.addEventListener('hashchange', queueSectionUpdate);
window.addEventListener('load', queueSectionUpdate);
new MutationObserver(queueSectionUpdate).observe(document.getElementById('my-lessons'), { attributes: true, attributeFilter: ['hidden'] });
queueSectionUpdate();

const introVideo = document.querySelector('.intro-video video');
const introPlay = document.querySelector('.intro-play');

function hideIntroPlay() {
  if (document.activeElement === introPlay) introVideo.focus({ preventScroll: true });
  introPlay.hidden = true;
}

introPlay.hidden = false;
introPlay.addEventListener('click', async () => {
  try {
    await introVideo.play();
  } catch {
    // Leave the native media controls available if playback fails.
    hideIntroPlay();
  }
});
introVideo.addEventListener('playing', hideIntroPlay, { once: true });

const aboutMore = document.getElementById('about-more');
const aboutToggle = document.querySelector('.about-toggle');
aboutToggle.addEventListener('click', () => {
  const expanded = aboutMore.hidden;
  aboutMore.hidden = !expanded;
  aboutToggle.textContent = expanded ? 'hide' : 'show more';
  aboutToggle.setAttribute('aria-expanded', String(expanded));
  if (!expanded && aboutToggle.getBoundingClientRect().top < siteHeader.getBoundingClientRect().bottom) {
    document.getElementById('about-alex').scrollIntoView();
  }
  queueSectionUpdate();
});
