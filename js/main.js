/* Progressive enhancement: navigation, project filters, dialogs and contact. */
'use strict';
const header = document.querySelector('.site-header');
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.navlinks');
const navLinks = [...nav.querySelectorAll('a')];
function sizeAnchorOffset() {
  const root = document.documentElement;
  const height = header.offsetHeight;
  root.style.setProperty('--portfolio-header-height', height + 'px');
  // Let the header scroll away if enlarged text takes up too much of the screen.
  root.classList.toggle('portfolio-unpin', height > window.innerHeight * .35);
}
sizeAnchorOffset();
window.addEventListener('resize', sizeAnchorOffset, { passive: true });
if ('ResizeObserver' in window) new ResizeObserver(sizeAnchorOffset).observe(header);

// Pin the introduction only when the lab is alongside it and all links fit
// beneath the real, pinned header. ResizeObserver also handles larger text.
const heroIntro = document.querySelector('.hero-copy');
const heroLab = document.querySelector('.hero > .lab');
function updateHeroIntro() {
  const intro = heroIntro.getBoundingClientRect();
  const lab = heroLab.getBoundingClientRect();
  const room = window.innerHeight - header.offsetHeight;
  const gap = parseFloat(getComputedStyle(document.documentElement).fontSize);
  heroIntro.classList.toggle('hero-copy--pinned',
    window.innerWidth >= 1100 && window.innerHeight >= 760 &&
    !document.documentElement.classList.contains('portfolio-unpin') &&
    lab.left >= intro.right + 8 && intro.height + 3 * gap <= room);
}
if ('ResizeObserver' in window) {
  const heroIntroObserver = new ResizeObserver(updateHeroIntro);
  [header, heroIntro, heroLab].forEach(el => heroIntroObserver.observe(el));
  window.addEventListener('resize', updateHeroIntro, { passive: true });
  updateHeroIntro();
}

function closeMenu() {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Abrir menú');
}
toggle.addEventListener('click', () => {
  const opened = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(opened));
  toggle.setAttribute('aria-label', opened ? 'Cerrar menú' : 'Abrir menú');
  nav.classList.toggle('open', opened);
});
navLinks.forEach((link) => link.addEventListener('click', closeMenu));
// Keep the disclosure from covering the next keyboard destination.
document.addEventListener('focusin', (event) => {
  if (nav.classList.contains('open') && event.target !== toggle && !nav.contains(event.target)) {
    closeMenu();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});
document.addEventListener('click', (event) => {
  if (!header.contains(event.target)) closeMenu();
});
const mobileQuery = window.matchMedia('(max-width: 700px)');
// A breakpoint can hide the focused control before the media event fires.
let lastNavFocus = null;
document.addEventListener('focusin', ({ target }) => {
  lastNavFocus = target === toggle || nav.contains(target) ? target : null;
});
document.addEventListener('pointerdown', ({ target }) => {
  if (!toggle.contains(target) && !nav.contains(target)) lastNavFocus = null;
});
mobileQuery.addEventListener('change', ({ matches }) => {
  const active = document.activeElement;
  const focused = active === document.body ? lastNavFocus : active;
  closeMenu();
  if (matches && focused && nav.contains(focused)) {
    toggle.focus({ preventScroll: true });
  } else if (!matches && focused === toggle) {
    (nav.querySelector('[aria-current="location"]') ?? navLinks[0])?.focus({ preventScroll: true });
  }
});
header.classList.add('nav-ready');
function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 16);
}
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();
// Mark the actual lab or section being read, including the nested sorting lab.
// Use a reading line below the sticky header to avoid ambiguous overlaps.
const navSections = navLinks.map(link => {
  const target = document.getElementById(link.hash.slice(1));
  return { link, region: target.id === 'lab-title' ? target.closest('.lab') : target };
});
let navFrame = 0;
function markReadingSection() {
  navFrame = 0;
  const headerBottom = document.documentElement.classList.contains('portfolio-unpin')
    ? 0 : Math.max(0, header.getBoundingClientRect().bottom);
  const readingLine = Math.min(innerHeight - 1,
    Math.max(innerHeight * .32, headerBottom + Math.min(16, innerHeight * .05),
      parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 4));
  const current = scrollY <= 1 ? null : navSections.find(({region}) => {
    const box = region.getBoundingClientRect();
    return box.top <= readingLine && box.bottom > readingLine;
  });
  navSections.forEach(({ link }) => {
    const active = link === current?.link;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function scheduleReadingSection() {
  if (!navFrame) navFrame = requestAnimationFrame(markReadingSection);
}
for (const event of ['scroll', 'resize', 'hashchange', 'load']) {
  window.addEventListener(event, scheduleReadingSection, { passive: true });
}
if ('ResizeObserver' in window) {
  const navObserver = new ResizeObserver(scheduleReadingSection);
  [header, ...navSections.map(({region}) => region)].forEach(el => navObserver.observe(el));
}
scheduleReadingSection();
// The labs expand after enhancement; align a direct initial section link
// after layout and fonts are ready, without overriding user interaction.
const initialSectionHash = location.hash;
let initialNavigationInterrupted = false;
for (const event of ['pointerdown','keydown','wheel','touchstart']) {
  window.addEventListener(event, () => { initialNavigationInterrupted = true; }, { passive: true, once: true });
}
window.addEventListener('load', () => {
  document.fonts.ready.then(() => requestAnimationFrame(() => {
    if (initialNavigationInterrupted || location.hash !== initialSectionHash) return;
    if (!navSections.some(({link}) => link.hash === initialSectionHash)) return;
    document.getElementById(initialSectionHash.slice(1)).scrollIntoView({block:'start',behavior:'instant'});
    scheduleReadingSection();
  }));
}, { once: true });
const cards = [...document.querySelectorAll('.project-card')];
const filters = [...document.querySelectorAll('.filter')];
// Keep the selected project category in shared links and browser history.

// Preview: a local file can change its hash, but not always its query string.
const localPreview = location.protocol === 'file:';
const projectCount = document.querySelector('.project-count');
const projectGrid = document.querySelector('#project-grid');
// Keep the shared-card highlight in sync with the actual URL, even after
// filters use pushState (which does not update the browser's :target).
function syncProjectTargets() {
  projectGrid.setAttribute('data-direct-link-ready', '');
  cards.forEach(card => {
    const linked = location.hash === '#' + card.id;
    card.toggleAttribute('data-linked-project', linked);
    if (linked) card.setAttribute('aria-describedby', card.id + '-target');
    else card.removeAttribute('aria-describedby');
  });
}
window.addEventListener('hashchange', syncProjectTargets);
window.addEventListener('popstate', syncProjectTargets);
syncProjectTargets();

const validFilters = new Set(filters.map((button) => button.dataset.filter));
const filterCopy = document.querySelector('#copy-project-filter');
const filterCopyStatus = document.querySelector('#project-share-status');
const filterUrl = document.querySelector('#project-share-url');
const filterManual = filterUrl.closest('.project-share-manual');
// A pending clipboard permission can resolve after the visitor has scrolled away.
// Keep the manual alternative available without pulling them back to the old section.
function canFocusCopyFallback(button) {
  if (document.activeElement !== button && document.activeElement !== document.body) return false;
  const rect = button.getBoundingClientRect();
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop ?? 0;
  const bottom = top + (viewport?.height ?? window.innerHeight);
  const left = viewport?.offsetLeft ?? 0;
  const right = left + (viewport?.width ?? window.innerWidth);
  // Project details scroll inside a clipped content area beneath the dialog header.
  // A button may intersect the viewport but still be hidden behind that clip.
  const clip = button.closest('.dialog-content')?.getBoundingClientRect();
  return rect.bottom > Math.max(top, clip?.top ?? top) &&
    rect.top < Math.min(bottom, clip?.bottom ?? bottom) &&
    rect.right > Math.max(left, clip?.left ?? left) &&
    rect.left < Math.min(right, clip?.right ?? right);
}
let selectedFilter;
let copyRequest = 0;
// The clipboard belongs to the whole page, not to an individual lab.
let portfolioCopyPending = null;
const filterLabels = {all: 'Todos', web: 'Desarrollo web', learning: 'En aprendizaje'};
const portfolioCopyControls = [
  ['#copy-project-filter', '#project-share-status'],
  ['#copy-project-card', '#dialog-share-status'],
  ['.copy-email', '.copy-feedback'],
  ['#copy-pearson-link', '#pearson-share-status'],
  ['#copy-pearson-example', '#pearson-example-status'],
].map(([button, feedback]) => ({
  button: document.querySelector(button), feedback: document.querySelector(feedback)
})).filter(control => control.button && control.feedback);
function beginPortfolioCopy(button, label) {
  if (portfolioCopyPending) return false;
  portfolioCopyPending = {button, label};
  for (const control of portfolioCopyControls) {
    control.button.setAttribute('aria-disabled', 'true');
    if (control.button === button) control.button.setAttribute('aria-busy', 'true');
    control.feedback.textContent = 'Copiando ' + label + '…';
  }
  return true;
}
function endPortfolioCopy() {
  portfolioCopyPending = null;
  for (const {button, feedback} of portfolioCopyControls) {
    button.removeAttribute('aria-disabled');
    button.removeAttribute('aria-busy');
    feedback.textContent = '';
  }
}
function reportOldProjectCopy(label) {
  const message = 'Se copió ' + label + ', no el enlace actual.';
  (dialog.open ? dialogShareStatus : filterCopyStatus).textContent = message;
}
filterCopy.addEventListener('click', async () => {
  if (portfolioCopyPending) return;
  const request = ++copyRequest;
  const label = 'el filtro «' + filterLabels[selectedFilter] + '»';
  const url = new URL('https://pagina-web-beta.onrender.com/#proyectos');
  if (selectedFilter !== 'all') url.searchParams.set('filtro', selectedFilter);
  if (!beginPortfolioCopy(filterCopy, label)) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(url.href);
    copied = true;
  } catch {
    // Offer a manual alternative only if the original filter is still selected.
  } finally {
    endPortfolioCopy();
  }
  if (request !== copyRequest) {
    if (copied) reportOldProjectCopy(label);
    return;
  }
  if (copied) {
    if (document.activeElement === filterUrl) filterCopy.focus({ preventScroll: true });
    filterManual.hidden = true;
    filterCopyStatus.textContent = 'Enlace copiado.';
    if (dialog.open) reportOldProjectCopy(label);
  } else {
    filterUrl.value = url.href;
    filterManual.hidden = false;
    filterCopyStatus.textContent = 'Copia el enlace manualmente.';
    if (canFocusCopyFallback(filterCopy) && !dialog.open) {
      filterUrl.focus();
      filterUrl.select();
    }
  }
});

const totals = new Map([['all', cards.length]]);
cards.forEach((card) => {
  const category = card.dataset.category;
  totals.set(category, (totals.get(category) ?? 0) + 1);
});
filters.forEach((button) => {
  const badge = button.querySelector('.filter-total');
  badge.textContent = totals.get(button.dataset.filter) ?? 0;
  badge.hidden = false;
});
function getProjectFilter() {
  const value = localPreview ? history.state?.previewFilter : new URL(location.href).searchParams.get('filtro');
  const target = cards.find(card => '#' + card.id === location.hash);
  const filter = validFilters.has(value) ? value : 'all';
  // A direct link must not land on a hidden card even with a mismatched query.
  return target && filter !== 'all' && target.dataset.category !== filter ? 'all' : filter;
}
function renderProjectFilter(value) {
  if (selectedFilter !== value) {
    selectedFilter = value;
    copyRequest++;
    if (document.activeElement === filterUrl) filterCopy.focus();
    filterManual.hidden = true;
    if (!portfolioCopyPending) filterCopyStatus.textContent = '';
  }
  filters.forEach((button) => {
    const active = button.dataset.filter === value;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  let count = 0;
  cards.forEach((card) => {
    const show = value === 'all' || card.dataset.category === value;
    card.hidden = !show;
    if (show) count++;
  });
  projectGrid.dataset.resultCount = String(count);
  const shown = count === 1 ? '1 proyecto' : count + ' proyectos';
  projectCount.textContent = value === 'all' ? shown : shown + ' de ' + cards.length;
}
function chooseProjectFilter(value) {
  renderProjectFilter(value);
  if (localPreview) {
    if (location.hash !== '#proyectos' || getProjectFilter() !== value) {
      history.pushState({ previewFilter: value }, '', '#proyectos');
    }
    syncProjectTargets();
    return;
  }
  const url = new URL(location.href);
  url.hash = 'proyectos';
  if (value === 'all') url.searchParams.delete('filtro');
  else url.searchParams.set('filtro', value);
  if (url.href !== location.href) history.pushState(null, '', url);
  syncProjectTargets();
}
filters.forEach((button) => button.addEventListener('click', () => chooseProjectFilter(button.dataset.filter)));
// Follow the matching project category from the focus cards without a page reload.
document.querySelectorAll('[data-focus-filter]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    chooseProjectFilter(link.dataset.focusFilter);
    const destination = document.getElementById('proyectos');
    destination.focus({ preventScroll: true });
    destination.scrollIntoView({ block: 'start' });
  });
});
window.addEventListener('popstate', () => renderProjectFilter(getProjectFilter()));
renderProjectFilter(getProjectFilter());
document.querySelector('.project-filters').hidden = false;
// Return from the last card to the active category without modifying history,
// sharing state, count, or selected project filter.
const returnToFilters = document.querySelector('.project-filter-return');
returnToFilters.addEventListener('click', () => {
  const active = filters.find(button => button.dataset.filter === selectedFilter);
  if (!active) return;
  active.focus({ preventScroll: true });
  active.scrollIntoView({ block: 'center', inline: 'nearest' });
});
returnToFilters.hidden = false;

document.querySelector('.project-share').hidden = false;
const projects = {
  creator: {
    category: 'DESARROLLO WEB / PUBLICADO',
    title: 'Canal de Paulinter',
    description: 'Un solo lugar para explorar mis videos y mis redes desde el celular o la computadora.',
    details: [
      'Reproductor de YouTube que se carga al elegir un video.',
      'Ilustración vectorial del mando y miniaturas locales.',
      'Botón para compartir el perfil o copiar su enlace.',
    ],
    repository: 'https://github.com/Paulinter/githubpagetest',
    note: 'El código de esta página está disponible en GitHub.',
  },
  portfolio: {
    category: 'DESARROLLO WEB / PUBLICADO',
    title: 'Portafolio de ingeniería',
    description:
      'Mi portafolio personal: una forma de presentar quién soy, qué estoy aprendiendo y cómo podemos conectar.',
    details: [
      'HTML semántico, CSS responsivo y JavaScript nativo.',
      'Proyectos con filtros, detalles accesibles y navegación móvil.',
      'Contacto por correo y formulario con avisos de Bot Paulinter.',
    ],
    repository: 'https://github.com/Paulinter/PAGINA-WEB-BETA',
    note: 'El código de este proyecto está disponible en mi repositorio.',
  },
  hardware: {
    category: 'C++ & ARDUINO / EN APRENDIZAJE',
    title: 'Sensores con Arduino',
    description:
      'Un área de práctica en la que exploro cómo conectar programación y componentes físicos.',
    details: [
      'Comprender la lectura de sensores y el control de actuadores.',
      'Practicar lógica de programación con C++.',
      'Explorar conceptos de sistemas embebidos y prototipado.',
    ],
    repository: false,
    note: 'Estas son áreas de aprendizaje. Todavía no presento un producto terminado ni un repositorio público para esta práctica.',
  },
  algorithms: {
    category: 'ALGORITMOS / EN APRENDIZAJE',
    title: 'Algoritmos y estructuras',
    description:
      'Ejercicios para fortalecer los fundamentos y desarrollar una manera clara de resolver problemas.',
    details: [
      'Practicar condicionales, ciclos y arreglos.',
      'Explorar estructuras de datos y programación orientada a objetos.',
      'Descomponer problemas en pasos y documentar las soluciones.',
    ],
    repository: false,
    note: 'En la portada puedes probar el ordenamiento burbuja y observar cada comparación.',
  },
};
const dialog = document.querySelector('.project-dialog');
const dialogLab = dialog.querySelector('#dialog-lab');
const dialogVisit = dialog.querySelector('.dialog-visit');
const dialogSite = dialog.querySelector('#dialog-site');
const dialogPortfolioSort = dialog.querySelector('#dialog-portfolio-sort');
const dialogPortfolioPearson = dialog.querySelector('#dialog-portfolio-pearson');
let dialogTrigger;

const dialogShare = dialog.querySelector('.dialog-share');
const dialogShareButton = dialog.querySelector('#copy-project-card');
const dialogShareStatus = dialog.querySelector('#dialog-share-status');
const dialogShareManual = dialog.querySelector('.dialog-share-manual');
const dialogShareUrl = dialog.querySelector('#dialog-share-url');
const dialogShareOpenPublic = dialog.querySelector('#dialog-share-open-public');
let dialogShareGeneration = 0;
function resetDialogShare() {
  dialogShareGeneration++;
  if (!portfolioCopyPending) dialogShareStatus.textContent = '';
  dialogShareManual.hidden = true;
  dialogShareUrl.value = '';
  dialogShareOpenPublic.hidden = true;
  dialogShareOpenPublic.removeAttribute('href');
}
dialogShareUrl.addEventListener('focus', () => dialogShareUrl.select());
dialogShareUrl.addEventListener('click', () => dialogShareUrl.select());
dialogShareButton.addEventListener('click', async () => {
  const card = dialogTrigger?.closest('.project-card');
  if (!dialog.open || !card?.id || portfolioCopyPending) return;
  const label = 'el proyecto «' + document.querySelector('#dialog-title').textContent + '»';
  const request = ++dialogShareGeneration;
  const address = 'https://pagina-web-beta.onrender.com/#' + card.id;
  function manual(message) {
    if (request !== dialogShareGeneration || !dialog.open) return;
    const canFocus = canFocusCopyFallback(dialogShareButton);
    dialogShareUrl.value = address;
    dialogShareOpenPublic.hidden = !localPreview;
    if (localPreview) dialogShareOpenPublic.href = address;
    dialogShareManual.hidden = false;
    dialogShareStatus.textContent = message;
    if (canFocus) { dialogShareUrl.focus(); dialogShareUrl.select(); }
  }
  dialogShareStatus.textContent = '';
  if (localPreview) {
    manual('Copia local: el enlace lleva a la tarjeta del proyecto en el portafolio publicado. Cópialo o abre la tarjeta directamente.');
    return;
  }
  if (!beginPortfolioCopy(dialogShareButton, label)) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(address);
    copied = true;
  } catch {
    // Don't reopen a manual fallback for a card the visitor already left.
  } finally {
    endPortfolioCopy();
  }
  if (request !== dialogShareGeneration || !dialog.open) {
    if (copied) reportOldProjectCopy(label);
    return;
  }
  if (copied) {
    if (document.activeElement === dialogShareUrl) dialogShareButton.focus({ preventScroll: true });
    dialogShareManual.hidden = true;
    dialogShareStatus.textContent = 'Enlace al proyecto copiado.';
  } else {
    manual('No se pudo copiar automáticamente. Copia el enlace manualmente.');
  }
});

let dialogOpenHash = '';
function showProject(key, trigger) {
  const project = projects[key];
  if (!project) return;
  document.querySelector('#dialog-category').textContent = project.category;
  document.querySelector('#dialog-title').textContent = project.title;
  document.querySelector('#dialog-description').textContent = project.description;
  document.querySelector('#dialog-note').textContent = project.note;
  const list = document.querySelector('#dialog-details');
  list.replaceChildren(
    ...project.details.map((detail) => {
      const item = document.createElement('li');
      item.textContent = detail;
      return item;
    }),
  );
  const repoLink = document.querySelector('#dialog-repo');
  repoLink.hidden = !project.repository;
  if (project.repository) repoLink.href = project.repository;
  else repoLink.removeAttribute('href');
  dialogLab.hidden = key !== 'algorithms';
  dialogVisit.hidden = !['creator', 'portfolio'].includes(key);
  dialogSite.hidden = key !== 'creator';
  dialogPortfolioSort.hidden = key !== 'portfolio';
  dialogPortfolioPearson.hidden = key !== 'portfolio';
  dialogTrigger = trigger;
  resetDialogShare();
  dialogShare.hidden = false;
  dialogOpenHash = location.hash;
  dialog.showModal();
  dialog.dispatchEvent(new Event('project-opened'));
  dialog.querySelector('.dialog-content').scrollTop = 0;
  document.body.classList.add('dialog-open');
}
if (typeof dialog.showModal === 'function') {
  document.querySelectorAll('[data-project]').forEach((button) => {
    button.addEventListener('click', () => showProject(button.dataset.project, button));
    button.hidden = false;
    button.disabled = false;
  });
}
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
for (const link of [dialogLab, dialogPortfolioSort, dialogPortfolioPearson]) {
  link.addEventListener('click', (event) => {
    if (event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) return;
    dialog.close();
    document.body.classList.remove('dialog-open');
  });
}
function isDialogBackdrop(event) {
  const rect = dialog.getBoundingClientRect();
  return event.target === dialog &&
    (event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom);
}
// Only dismiss a press that began and ended on the backdrop.
let backdropPress = false;
dialog.addEventListener('pointerdown', (event) => {
  backdropPress = event.isPrimary && event.button === 0 && isDialogBackdrop(event);
});
dialog.addEventListener('pointercancel', () => { backdropPress = false; });
dialog.addEventListener('click', (event) => {
  const dismiss = backdropPress && isDialogBackdrop(event);
  backdropPress = false;
  if (dismiss) dialog.close();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  resetDialogShare();
  backdropPress = false;
  document.body.classList.remove('dialog-open');
  // Native dialog close restores focus. Only fall back if focus was lost.
  if (document.activeElement === document.body || dialog.contains(document.activeElement)) {
    dialogTrigger?.focus();
  }
});
// Back/Forward can change the section or filter while a project dialog is open.
window.addEventListener('popstate', () => {
  if (!dialog.open) return;
  const sectionChanged = location.hash !== dialogOpenHash;
  const cardHidden = dialogTrigger?.closest('.project-card')?.hidden;
  if (!sectionChanged && !cardHidden) return;
  dialog.close();
  if (sectionChanged) {
    const destination = document.getElementById((location.hash || '#inicio').slice(1));
    if (destination?.matches('main section[id][tabindex="-1"], #lab-title, .project-card[tabindex="-1"]')) {
      destination.focus({ preventScroll: true });
      return;
    }
  }
  document.getElementById('proyectos').focus();
});

const copyButton = document.querySelector('.copy-email');
const copyFeedback = document.querySelector('.copy-feedback');
const copyManual = document.querySelector('.copy-manual');
const copyValue = document.querySelector('#copy-value');
const contactAddress = document.querySelector('.contact-address');
copyButton.hidden = false;
copyButton.addEventListener('click', async () => {
  if (!beginPortfolioCopy(copyButton, 'el correo de contacto')) return;
  const email = contactAddress.textContent.trim();
  let copied = false;
  try {
    await navigator.clipboard.writeText(email);
    copied = true;
  } catch {
    // The readonly field is available when clipboard permission is denied.
  } finally {
    endPortfolioCopy();
  }
  if (copied) {
    if (copyManual.contains(document.activeElement)) copyButton.focus({ preventScroll: true });
    copyManual.hidden = true;
    copyFeedback.textContent = 'Correo copiado.';
  } else {
    copyValue.value = email;
    copyManual.hidden = false;
    copyFeedback.textContent = 'La copia automática no está disponible. Copia el correo manualmente.';
    // Do not interrupt a visitor who moved to another field while the clipboard request was pending.
    if (canFocusCopyFallback(copyButton)) {
      copyValue.focus();
      copyValue.select();
    }
  }
});
const form = document.querySelector('.contact-form');
const submit = form.querySelector('[type="submit"]');
const messageField = form.elements.mensaje;
const messageLimit = document.getElementById('message-limit');
const messageLimitStatus = document.getElementById('message-limit-status');
const messageCount = document.createElement('span');
messageCount.className = 'message-count-number';
const remainingCount = document.createElement('span');
remainingCount.className = 'message-count-number';
const maxMessage = messageField.maxLength;
let messageLimitState = '';
const overLimitNote = document.createElement('span');
messageLimit.replaceChildren(messageCount, document.createTextNode(' de '), remainingCount, document.createTextNode(' caracteres.'), overLimitNote);
function updateMessageCount() {
  // Native form serialization uses CRLF for each line break; the server checks the submitted length.
  const count = messageField.value.replace(/\n/g, '\r\n').length;
  const state = count > maxMessage ? 'over' : count === maxMessage ? 'at' : '';
  messageCount.textContent = count;
  remainingCount.textContent = maxMessage;
  const excess = count - maxMessage;
  overLimitNote.textContent = state === 'over' ? ' Reduce el mensaje en ' + excess + (excess === 1 ? ' carácter.' : ' caracteres.') : '';
  messageLimit.classList.toggle('at-limit', state !== '');
  messageLimit.classList.toggle('over-limit', state === 'over');
  messageField.setCustomValidity(state === 'over'
    ? 'Reduce el mensaje a un máximo de ' + maxMessage + ' caracteres, contando los saltos de línea.'
    : messageField.value && !messageField.value.trim() ? 'Escribe algo más que espacios.' : '');
  if (state !== messageLimitState) {
    messageLimitStatus.textContent = state === 'over' ? 'Superaste el límite. Reduce el mensaje.' : state === 'at' ? 'Llegaste al límite del mensaje.' : '';
    messageLimitState = state;
  }
}
window.addEventListener('pageshow', updateMessageCount);
updateMessageCount();

// Keep explanations in Spanish and attached to each field after a submit attempt.
const validatedFields = ['nombre', 'email', 'mensaje'].map(id => form.elements[id]);
const identityLimits = new Map(validatedFields.slice(0, 2).map(field => [field, field.maxLength]));
function refreshContactIdentityLength(field) {
  const max = identityLimits.get(field);
  const excess = field.value.length - max;
  const noun = field.id === 'nombre' ? 'nombre' : 'correo';
  field.setCustomValidity(excess > 0
    ? 'El ' + noun + ' supera el máximo de ' + max + ' caracteres por ' + excess + (excess === 1 ? ' carácter. Corrígelo sin perder el texto.' : ' caracteres. Corrígelo sin perder el texto.')
    : '');
  return excess > 0;
}
function refreshContactIdentityLengths() {
  identityLimits.forEach((max, field) => refreshContactIdentityLength(field));
}
const fieldDescriptions = new Map(validatedFields.map(field => [field, field.getAttribute('aria-describedby') || '']));
let contactValidationAttempted = false;
const contactSummary = form.querySelector('.contact-error-summary');
const contactErrorCount = document.getElementById('contact-error-count');
const contactReviewButtons = [...contactSummary.querySelectorAll('[data-review-field]')];
function updateContactSummary() {
  let count = 0;
  contactReviewButtons.forEach(button => {
    const invalid = !form.elements[button.dataset.reviewField].validity.valid;
    button.closest('li').hidden = !invalid;
    if (invalid) count++;
  });
  contactSummary.hidden = count === 0;
  const label = count === 1 ? 'Revisa 1 campo antes de enviar.' : count ? 'Revisa ' + count + ' campos antes de enviar.' : '';
  if (contactErrorCount.textContent !== label) contactErrorCount.textContent = label;
}
contactReviewButtons.forEach(button => {
  button.addEventListener('click', () => {
    const field = form.elements[button.dataset.reviewField];
    field.focus({ preventScroll: true });
    if (document.activeElement === field) field.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  });
});
function contactError(field) {
  const v = field.validity;
  if (v.valid) return '';
  const id = field.id;
  if (v.valueMissing) return {nombre: 'Escribe tu nombre.', email: 'Escribe tu correo.', mensaje: 'Escribe tu mensaje.'}[id];
  if (v.customError) return field.validationMessage;
  if (id === 'nombre') return 'Escribe un nombre que no sea solo espacios (máximo 100 caracteres).';
  if (id === 'email') return 'Escribe un correo válido, como hola@ejemplo.com.';
  return 'Revisa el mensaje. Máximo 4000 caracteres contando los saltos de línea.';
}
function updateContactError(field) {
  const error = document.getElementById(field.id + '-error');
  const message = contactError(field);
  error.textContent = message;
  error.hidden = !message;
  const original = fieldDescriptions.get(field);
  if (message) {
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', [original, error.id].filter(Boolean).join(' '));
  } else {
    field.removeAttribute('aria-invalid');
    if (original) field.setAttribute('aria-describedby', original);
    else field.removeAttribute('aria-describedby');
  }
}
function updateContactErrors() {
  validatedFields.forEach(updateContactError);
  updateContactSummary();
}
validatedFields.forEach(field => {
  function refreshField() {
    const lengthField = identityLimits.has(field);
    const previousLengthError = lengthField && field.validity.customError;
    const lengthExceeded = lengthField && refreshContactIdentityLength(field);
    if (field === messageField) updateMessageCount();
    // Show exact length errors while editing, even before the first submit.
    if (contactValidationAttempted || previousLengthError || lengthExceeded) updateContactError(field);
    if (contactValidationAttempted) updateContactSummary();
  }
  field.addEventListener('input', refreshField);
  field.addEventListener('change', refreshField);
});
window.addEventListener('pageshow', () => {
  refreshContactIdentityLengths();
  if (contactValidationAttempted) updateContactErrors();
  else identityLimits.forEach((max, field) => {
    if (field.validity.customError || field.hasAttribute('aria-invalid')) updateContactError(field);
  });
});

function resetSubmit() {
  submit.disabled = false;
  submit.removeAttribute('aria-busy');
  submit.querySelector('span').textContent = 'Enviar mensaje';
}
// Refresh the current message before validating ALL fields. This also handles
// restored/autofilled text that changes without an input event.
form.addEventListener('submit', (event) => {
  refreshContactIdentityLengths();
  updateMessageCount();
  contactValidationAttempted = true;
  updateContactErrors();
  if (!form.reportValidity()) {
    event.preventDefault();
    return;
  }
  if (localPreview) {
    event.preventDefault();
    const live = 'https://pagina-web-beta.onrender.com/#contacto';
    if (window.confirm('Esta es una copia local. ¿Quieres abrir el formulario en la página publicada?')) window.open(live, '_blank', 'noopener');
    return;
  }
  submit.disabled = true;
  submit.setAttribute('aria-busy', 'true');
  submit.querySelector('span').textContent = 'Enviando…';
});
// Defer native validation only once the submit listener is installed, so a
// stale custom error cannot prevent the listener from refreshing the message.
form.noValidate = true;
// Validate every complete field rather than accepting a truncated paste.
// Keep native maxlength in the HTML when scripting is unavailable.
identityLimits.forEach((max, field) => field.removeAttribute('maxlength'));
messageField.removeAttribute('maxlength');
refreshContactIdentityLengths();
window.addEventListener('pageshow', resetSubmit);
document.querySelector('#year').textContent = new Date().getFullYear();

// Each step performs a single comparison of adjacent values.
function bubbleStep(state) {
  const { values, index, end } = state;
  if (!end) return;
  const left = values[index];
  const right = values[index + 1];
  state.comparisons++;
  if (left > right) {
    state.swaps++;
    values[index] = right;
    values[index + 1] = left;
    // The original identities move with the values, not the bar positions.
    [state.origins[index], state.origins[index + 1]] = [state.origins[index + 1], state.origins[index]];
  }
  state.index++;
  if (state.index === end) {
    state.index = 0;
    state.end--;
    state.passes++;
    if (state.early && state.end && state.swaps === state.swapsAtPassStart) {
      state.stoppedEarly = true;
      state.end = 0;
    }
    state.swapsAtPassStart = state.swaps;
  }
  return left > right
    ? left + ' es mayor que ' + right + '. Se intercambian.'
    : left === right
      ? left + ' y ' + right + ' son iguales. No se intercambian.'
      : left + ' y ' + right + ' ya están en orden.';
}

function setupLab() {
  const bars = [...document.querySelectorAll('#bars li')];
  const initial = bars.map(bar => Number(bar.dataset.value));
  const ascending = initial.slice().sort((a, b) => a - b);
  const examples = new Map([['mixed', initial], ['sorted', ascending], ['reverse', ascending.slice().reverse()], ['duplicates', [4, 4, 2, 7, 7, 2, 9, 4]], ['nearly', [1, 2, 3, 4, 5, 6, 8, 7]], ['max-first', [8, 1, 2, 3, 4, 5, 6, 7]], ['min-last', [2, 3, 4, 5, 6, 7, 8, 1]]]);
  const picker = document.querySelector('#lab-example');
  const customForm = document.querySelector('.lab-custom');
  const customToggle = document.querySelector('#lab-custom-toggle');
  const customValues = document.querySelector('#lab-custom-values');
  const customFeedback = document.querySelector('#lab-custom-feedback');
  const customDiscard = document.querySelector('#lab-custom-discard');
  examples.set('custom', initial.slice());
  function updateCustomDraft() {
    const dirty = customValues.value !== examples.get('custom').join(', ');
    customDiscard.hidden = !dirty;
    return dirty;
  }
  customDiscard.addEventListener('click', () => {
    if (picker.value !== 'custom') return;
    customValues.value = examples.get('custom').join(', ');
    customValues.removeAttribute('aria-invalid');
    customValues.focus({ preventScroll: true });
    customValues.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    updateCustomDraft();
    customFeedback.textContent = 'Se recuperó la lista aplicada. Se conservan las barras, los contadores y los resultados.';
  });
  function setCustomEditor(open) {
    customForm.hidden = !open;
    customToggle.setAttribute('aria-expanded', String(open));
    customToggle.textContent = open ? 'Ocultar editor' : 'Editar lista';
  }
  customToggle.addEventListener('click', () => {
    if (picker.value === 'custom') setCustomEditor(customForm.hidden);
  });
  function syncCustomEditor() {
    const selected = picker.value === 'custom';
    customToggle.hidden = !selected;
    setCustomEditor(selected);
    customValues.value = examples.get('custom').join(', ');
    updateCustomDraft();
    customValues.removeAttribute('aria-invalid');
    customFeedback.textContent = '';
  }
  const speed = document.querySelector('#lab-speed');
  const mode = document.querySelector('#lab-mode');
  const intervals = new Map([['slow', 1500], ['normal', 900], ['fast', 450]]);
  const speedIntervalLabel = document.querySelector('#lab-speed-interval');
  const selectedInterval = () => intervals.get(speed.value) ?? 900;
  const intervalText = () => 'Cada ' + String(selectedInterval() / 1000).replace('.', ',') + ' s';
  const startTimer = () => setInterval(advance, selectedInterval());
  speedIntervalLabel.textContent = intervalText();
  const explanation = document.querySelector('#explanation');
  const announcement = document.querySelector('#lab-announcement');
  const announce = message => { announcement.textContent = message; };
  const intro = explanation.textContent;
  const comparisons = document.querySelector('#lab-comparisons');
  const swaps = document.querySelector('#lab-swaps');
  const swapTarget = document.querySelector('#lab-swap-target');
  const passes = document.querySelector('#lab-passes');
  const passTotal = initial.length - 1;
  const inversionPanel = document.querySelector('.lab-inversion-pairs');
  const inversionSummary = inversionPanel.querySelector('summary');
  const inversionCount = inversionPanel.querySelector('.lab-inversion-count');
  const inversionList = inversionPanel.querySelector('.lab-inversion-list');
  const inversionView = inversionPanel.querySelector('#lab-inversion-view');
  const inversionContext = inversionPanel.querySelector('#lab-inversion-context');
  const inversionProgress = document.querySelector('.lab-inversion-progress');
  const inversionEquation = document.querySelector('#lab-inversion-equation');
  const inversionMeter = document.querySelector('#lab-inversion-progress');
  const inversionNote = document.querySelector('#lab-inversion-progress-note');
  function invertedPairs(values) {
    const pairs = [];
    for (let i = 0; i < values.length; i++) {
      for (let j = i + 1; j < values.length; j++) {
        if (values[i] > values[j]) pairs.push([i, j]);
      }
    }
    return pairs;
  }
  function showInversionProgress() {
    const remaining = invertedPairs(state.values).length;
    const initialCount = state.initialInversions;
    inversionEquation.textContent = state.swaps + ' realizados + ' + remaining + ' pendientes = ' + initialCount + ' iniciales.';
    inversionMeter.max = Math.max(1, initialCount);
    inversionMeter.value = initialCount ? state.swaps : 1;
    inversionNote.textContent = !initialCount
      ? 'No había inversiones desde el inicio. Esto no evita todas las comparaciones.'
      : remaining
        ? 'Cada intercambio elimina una inversión. Las comparaciones sin intercambio no cambian esta barra.'
        : state.end
          ? 'No quedan inversiones, pero todavía se deben comprobar comparaciones.'
          : 'Todas las inversiones se eliminaron. La ejecución terminó.';
  }
  function showInversions(values, current = false, finished = false) {
    const pairs = invertedPairs(values);
    inversionSummary.textContent = (current ? 'Ver pares invertidos actuales (' : 'Ver pares invertidos (') + pairs.length + ')';
    inversionContext.textContent = current
      ? 'Posiciones actuales de las barras; se actualizan con cada comparación.'
      : 'Posiciones de la lista inicial, antes de ordenar.';
    inversionList.setAttribute('aria-label', 'Pares invertidos de la lista ' + (current ? 'actual' : 'inicial'));
    inversionCount.textContent = current
      ? (pairs.length === 0
        ? (finished ? 'No quedan pares invertidos. La lista está ordenada y la ejecución terminó.' : 'No quedan pares invertidos. La lista está ordenada; aún quedan comparaciones por comprobar.')
        : pairs.length + (pairs.length === 1 ? ' par invertido: 1 intercambio pendiente.' : ' pares invertidos: ' + pairs.length + ' intercambios pendientes.'))
      : (pairs.length === 0
        ? 'No hay pares invertidos. No se necesitan intercambios.'
        : pairs.length + (pairs.length === 1 ? ' par invertido: 1 intercambio necesario.' : ' pares invertidos: ' + pairs.length + ' intercambios necesarios.'));
    inversionList.replaceChildren(...pairs.map(([i, j]) => {
      const row = document.createElement('li');
      const valuesLabel = document.createElement('strong');
      valuesLabel.textContent = values[i] + ' > ' + values[j];
      row.append(valuesLabel, document.createTextNode(' · posiciones ' + (i + 1) + ' y ' + (j + 1)));
      return row;
    }));
    inversionList.hidden = pairs.length === 0;
    return pairs.length;
  }

  inversionView.addEventListener('change', () => {
    const current = inversionView.value === 'current';
    showInversions(current ? state.values : (examples.get(picker.value) ?? initial), current, !state.end);
  });

  const passDetail = document.querySelector('.lab-pass-detail');
  const passProgress = document.querySelector('#lab-pass-progress');
  const currentPassCard = document.querySelector('.lab-current-pass');
  const currentPassLabel = document.querySelector('#lab-current-pass-label');
  const currentPassProgress = document.querySelector('#lab-current-pass-progress');
  const passLog = document.querySelector('#lab-pass-log');
  const finishPass = document.querySelector('#lab-finish-pass');
  const finishSort = document.querySelector('#lab-finish-sort');
  const swapLabel = count => count + (count === 1 ? ' intercambio' : ' intercambios');
  function recordPass(comparisonCount, swapCount) {
    state.passRecords.push({ comparisons: comparisonCount, swaps: swapCount });
    const row = document.createElement('li');
    const count = document.createElement('strong');
    count.textContent = comparisonCount + (comparisonCount === 1 ? ' comparación' : ' comparaciones');
    row.append(count, document.createTextNode(' · ' + swapLabel(swapCount)));
    passLog.append(row);
  }
  function updatePassProgress() {
    passProgress.textContent = state.end
      ? 'Pasada ' + (state.passes + 1) + ' en curso: ' + state.index + ' de ' + state.end +
        ' comparaciones · ' + swapLabel(state.swaps - state.swapsAtPassStart) + '.'
      : (state.stoppedEarly ? 'Finalizó antes de tiempo: última pasada sin intercambios.' : 'Se completaron las ' + passTotal + ' pasadas.');
    // Measure only the current pass, not a predicted total for Optimizado.
    // At completion the last actual pass remains full, even after an early stop.
    const limit = state.end || state.passRecords.at(-1)?.comparisons || 1;
    const done = state.end ? state.index : limit;
    currentPassProgress.max = limit;
    currentPassProgress.value = done;
    currentPassLabel.textContent = (state.end ? 'Pasada ' + (state.passes + 1) : 'Última pasada ' + state.passes) +
      ' · ' + done + ' de ' + limit + (limit === 1 ? ' comparación' : ' comparaciones') +
      (!state.end ? ' · Terminó' + (state.stoppedEarly ? ' antes de tiempo' : '') : '');
  }
  const run = document.querySelector('#run');
  const runLabel = run.querySelector('.run-label');
  const step = document.querySelector('#step');
  const reset = document.querySelector('#reset');
  // Keep the current list, comparison counts, mode and open panels unchanged.
  for (const button of run.closest('.lab').querySelectorAll('.lab-return')) {
    button.hidden = false;
    button.addEventListener('click', () => {
      run.focus({ preventScroll: true });
      run.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    });
  }
  const compareMode = document.querySelector('#compare-mode');
  const historyPanel = document.querySelector('.lab-history');
  const historyResults = new Map();
  const historyCells = new Map(['full', 'early'].map(key => [key, document.querySelector('#lab-history-' + key)]));
  const historySummary = document.querySelector('#lab-history-summary');
  const passComparison = historyPanel.querySelector('.lab-pass-comparison');
  const passComparisonList = document.querySelector('#lab-pass-comparison-list');
  const historyDownload = document.querySelector('#lab-history-download');
  const historyDownloadNote = document.querySelector('#lab-history-download-note');
  const passDownload = document.querySelector('#lab-pass-download');
  const passDownloadNote = document.querySelector('#lab-pass-download-note');
  const canDownloadHistory = typeof URL.createObjectURL === 'function';
  historyDownload.addEventListener('click', () => {
    const complete = historyResults.get('full');
    const optimized = historyResults.get('early');
    if (!canDownloadHistory || !complete || !optimized) return;
    const rows = [['Modo', 'Lista inicial', 'Lista ordenada', 'Comparaciones', 'Intercambios', 'Pasadas'],
      ...[['Completo', complete], ['Optimizado', optimized]].map(([label, result]) =>
        [label, result.initial.join(', '), result.sorted.join(', '), result.comparisons, result.swaps, result.passes])];
    downloadLabCsv(rows, 'ordenamiento-burbuja-resultados.csv');
  });
  passDownload.addEventListener('click', () => {
    const complete = historyResults.get('full');
    const optimized = historyResults.get('early');
    if (!canDownloadHistory || !complete || !optimized) return;
    const rows = [['Modo', 'Lista inicial', 'Lista ordenada', 'Pasada', 'Estado', 'Comparaciones', 'Intercambios']];
    for (const [label, result] of [['Completo', complete], ['Optimizado', optimized]]) {
      for (let i = 0; i < complete.passRecords.length; i++) {
        const pass = result.passRecords[i];
        rows.push([label, result.initial.join(', '), result.sorted.join(', '), i + 1,
          pass ? 'Realizada' : 'No realizada', pass?.comparisons ?? '', pass?.swaps ?? '']);
      }
    }
    downloadLabCsv(rows, 'ordenamiento-burbuja-pasadas.csv');
  });
  function downloadLabCsv(rows, filename) {
    // Static labels and validated integer lists only; no user-provided text or network.
    const blob = new Blob(['\ufeff', rows.map(row => row.join(';')).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function updateHistory() {
    historyPanel.hidden = historyResults.size === 0;
    const complete = historyResults.get('full');
    const optimized = historyResults.get('early');
    const hasBoth = Boolean(complete && optimized);
    historySummary.hidden = !hasBoth;
    passComparison.hidden = !hasBoth;
    if (!hasBoth) {
      passComparison.open = false;
      passComparisonList.replaceChildren();
    } else {
      passComparisonList.replaceChildren(...complete.passRecords.map((pass, i) => {
        const item = document.createElement('li');
        const title = document.createElement('strong');
        title.textContent = 'Pasada ' + (i + 1);
        item.append(title);
        const grid = document.createElement('div');
        grid.className = 'lab-pass-comparison-grid';
        for (const [label, record] of [['Completo', pass], ['Optimizado', optimized.passRecords[i]]]) {
          const cell = document.createElement('div');
          const modeLabel = document.createElement('b');
          modeLabel.textContent = label;
          const numbers = document.createElement('span');
          numbers.textContent = record
            ? record.comparisons + (record.comparisons === 1 ? ' comparación' : ' comparaciones') + ' · ' + swapLabel(record.swaps)
            : 'No realizada';
          cell.append(modeLabel, numbers);
          grid.append(cell);
        }
        item.append(grid);
        return item;
      }));
    }
    historyDownload.hidden = historyDownloadNote.hidden = passDownload.hidden = passDownloadNote.hidden = !(hasBoth && canDownloadHistory);
    if (hasBoth) {
      const savings = complete.comparisons - optimized.comparisons;
      const percent = String(Math.round(savings * 10000 / complete.comparisons) / 100).replace('.', ',');
      historySummary.textContent = savings === 0
        ? 'Ambos modos hicieron el mismo número de comparaciones (0 % de ahorro).'
        : 'Optimizado: ' + savings + (savings === 1 ? ' comparación menos' : ' comparaciones menos') + ' (' + percent + ' % de ahorro).';
    } else {
      historySummary.textContent = '';
    }
    for (const [key, cell] of historyCells) {
      const result = historyResults.get(key);
      if (!result) {
        cell.textContent = 'Por completar';
        continue;
      }
      const count = document.createElement('strong');
      count.textContent = result.comparisons + ' comparaciones';
      cell.replaceChildren(count, document.createTextNode(result.swaps + (result.swaps === 1 ? ' intercambio' : ' intercambios') + ' · ' + result.passes + (result.passes === 1 ? ' pasada' : ' pasadas')));
      // Both bars have an identical comparison-count scale. Text carries the
      // values for assistive technology; the proportional drawing is decorative.
      if (hasBoth) {
        const ns = 'http://www.w3.org/2000/svg';
        const meter = document.createElementNS(ns, 'svg');
        meter.setAttribute('class', 'lab-history-bar');
        meter.setAttribute('aria-hidden', 'true');
        meter.setAttribute('viewBox', '0 0 ' + complete.comparisons + ' 1');
        meter.setAttribute('preserveAspectRatio', 'none');
        const track = document.createElementNS(ns, 'rect');
        track.setAttribute('width', complete.comparisons);
        track.setAttribute('height', '1');
        track.setAttribute('class', 'lab-history-track');
        const fill = document.createElementNS(ns, 'rect');
        fill.setAttribute('width', result.comparisons);
        fill.setAttribute('height', '1');
        fill.setAttribute('class', 'lab-history-fill');
        meter.append(track, fill);
        cell.append(meter);
      }
    }
  }
  const inspector = document.querySelector('.lab-comparison-inspector');
  const lastPosition = inspector.querySelector('#lab-inspector-last-position');
  const lastValues = inspector.querySelector('#lab-inspector-last-values');
  const nextPosition = inspector.querySelector('#lab-inspector-next-position');
  const nextValues = inspector.querySelector('#lab-inspector-next-values');
  let lastComparison = null;
  function updateComparisonInspector() {
    if (lastComparison) {
      const { pass, pair, left, right } = lastComparison;
      lastPosition.textContent = 'Pasada ' + pass + ' · posiciones ' + (pair + 1) + ' y ' + (pair + 2) + '.';
      const before = left + (left > right ? ' > ' : left === right ? ' = ' : ' < ') + right;
      const after = left > right ? right + ', ' + left : left + ', ' + right;
      lastValues.textContent = 'Antes: ' + before + '. Después: ' + after + (left > right ? '. Intercambio.' : '. Sin intercambio.');
      lastValues.hidden = false;
    } else {
      lastPosition.textContent = 'Todavía no comparaste ningún par.';
      lastValues.textContent = '';
      lastValues.hidden = true;
    }
    nextPosition.textContent = state.end
      ? 'Pasada ' + (state.passes + 1) + ' · posiciones ' + (state.index + 1) + ' y ' + (state.index + 2) + '.'
      : 'No quedan comparaciones.';
    nextValues.textContent = state.end ? state.values[state.index] + ' y ' + state.values[state.index + 1] + '.' : '';
    nextValues.hidden = !state.end;
  }
  const stabilityLive = document.querySelector('.lab-stability-live');
  const stabilityStatus = document.querySelector('#lab-stability-status');
  const stabilityHelp = stabilityLive.querySelector('.lab-stability-help');
  const stabilityGroups = stabilityLive.querySelector('.lab-stability-groups');
  function showStability() {
    const groups = new Map();
    state.values.forEach((value, i) => {
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push({ origin: state.origins[i], position: i + 1 });
    });
    const repeated = [...groups].filter(([, items]) => items.length > 1).sort(([a], [b]) => a - b);
    stabilityGroups.replaceChildren();
    stabilityGroups.hidden = stabilityHelp.hidden = !repeated.length;
    if (!repeated.length) {
      stabilityStatus.textContent = 'Esta lista no tiene valores repetidos. Elige «Con repetidos» o una lista personalizada para ver el seguimiento.';
      return;
    }
    const stable = repeated.every(([, items]) => items.every((item, i) => !i || items[i - 1].origin < item.origin));
    stabilityStatus.textContent = stable
      ? 'Los valores iguales conservan su orden relativo ' + (state.end ? 'hasta este paso.' : 'en la lista ordenada.')
      : 'El orden relativo cambió.';
    for (const [value, items] of repeated) {
      const card = document.createElement('li');
      const heading = document.createElement('strong');
      heading.textContent = 'Valor ' + value;
      const original = document.createElement('p');
      original.className = 'lab-stability-origin';
      original.textContent = 'Origen: ' + items.map(item => item.origin).join(', ');
      const current = document.createElement('p');
      current.className = 'lab-stability-current';
      current.textContent = 'Ahora: ' + items.map(item => item.position).join(', ');
      card.append(heading, original, current);
      stabilityGroups.append(card);
    }
  }
  let state;
  let timer = null;
  function paint(pair, message, result = '') {
    bars.forEach((bar, i) => {
      bar.textContent = state.values[i];
      bar.dataset.value = state.values[i];
      bar.classList.toggle('pair', pair !== null && (i === pair || i === pair + 1));
      bar.classList.toggle('sorted', !state.end || i > state.end);
    });
    // The chart's visual marks also need a readable, non-live description.
    const fixed = bars.filter(bar => bar.classList.contains('sorted')).map(bar => bar.textContent);
    const pairDescription = pair === null
      ? 'Ningún par resaltado.'
      : 'Comparación en las posiciones ' + (pair + 1) + ' y ' + (pair + 2) + '.';
    const fixedDescription = fixed.length
      ? 'Valores en su posición final: ' + fixed.join(', ') + '.'
      : 'Aún no hay valores marcados en su posición final.';
    document.querySelector('#lab-chart-state').textContent = pairDescription + ' ' + fixedDescription;
    comparisons.textContent = String(state.comparisons);
    swaps.textContent = String(state.swaps);
    passes.textContent = state.passes + ' de ' + passTotal;
    updatePassProgress();
    updateComparisonInspector();
    showStability();
    showInversionProgress();
    if (inversionView.value === 'current') showInversions(state.values, true, !state.end);
    if (!state.end && [finishPass, finishSort].includes(document.activeElement)) {
      passDetail.querySelector('summary').focus({ preventScroll: true });
    }
    finishPass.disabled = finishSort.disabled = !state.end;
    explanation.textContent = message;
    if (result) {
      const summary = document.createElement('strong');
      summary.className = 'lab-result';
      summary.textContent = result;
      explanation.append(summary);
    }
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    runLabel.textContent = !state.end ? 'Repetir' : state.comparisons ? 'Continuar' : 'Iniciar';
  }
  function restart() {
    const values = (examples.get(picker.value) ?? initial).slice();
    document.querySelector('#lab-initial-values').textContent = values.join(', ');
    // Every adjacent swap removes exactly one inversion. Calculate the
    // target independently of the animation and of the selected mode.
    const initialInversions = showInversions(values, inversionView.value === 'current');
    swapTarget.textContent = ' de ' + initialInversions;
    state = { values, initialInversions, origins: values.map((_, i) => i + 1), index: 0, end: values.length - 1, comparisons: 0, swaps: 0,
      passes: 0, passRecords: [], swapsAtPassStart: 0, early: mode.value === 'early', stoppedEarly: false };
    lastComparison = null;
    pause();
    step.disabled = false;
    compareMode.hidden = true;
    historyResults.delete(mode.value);
    updateHistory();
    passLog.replaceChildren();
    document.querySelector('#bars').setAttribute('aria-describedby', 'lab-chart-state');
    paint(null, intro);
  }
  function advance(manual = false) {
    const pair = state.index;
    const previousEnd = state.end;
    const previousPassCount = state.passes;
    const previousSwapsAtPassStart = state.swapsAtPassStart;
    if (state.end) lastComparison = {
      pass: state.passes + 1, pair, left: state.values[pair], right: state.values[pair + 1]
    };
    const message = bubbleStep(state);
    if (state.passes > previousPassCount) recordPass(previousEnd, state.swaps - previousSwapsAtPassStart);
    if (!state.end) {
      pause();
      if (document.activeElement === step) run.focus();
      step.disabled = true;
      compareMode.textContent = state.early ? 'Probar modo Completo' : 'Probar modo Optimizado';
      compareMode.hidden = false;
      historyResults.set(state.early ? 'early' : 'full', { comparisons: state.comparisons, swaps: state.swaps, passes: state.passes, passRecords: state.passRecords.slice(), initial: (examples.get(picker.value) ?? initial).slice(), sorted: state.values.slice() });
      updateHistory();
      const reason = state.swaps === 0
        ? 'No hubo intercambios porque la lista ya estaba ordenada.'
        : state.early ? 'Se hicieron ' + state.swaps + ' intercambios.'
        : 'El orden inicial cambia los intercambios, no las comparaciones.';
      const conclusion = state.stoppedEarly
        ? 'La última pasada no tuvo intercambios: se detuvo con ' + state.comparisons + ' comparaciones.'
        : state.early
          ? 'Hizo las ' + passTotal + ' pasadas: ' + state.comparisons + ' comparaciones.'
          : 'Esta versión siempre hace las ' + passTotal + ' pasadas: ' + state.comparisons + ' comparaciones.';
      const fullComparisons = initial.length * passTotal / 2;
      const saved = fullComparisons - state.comparisons;
      // Relative reduction in comparison count, not a runtime benchmark.
      const savedPercent = String(Math.round(saved * 10000 / fullComparisons) / 100).replace('.', ',');
      const comparison = !state.early ? '' : saved === 0
        ? ' No ahorró comparaciones frente al modo Completo en esta lista (0 % de ahorro).'
        : ' Ahorró ' + saved + (saved === 1 ? ' comparación' : ' comparaciones') +
          ' frente al modo Completo: ' + savedPercent + ' % menos comparaciones (' + saved + ' de ' + fullComparisons + ').';
      const lastComparison = manual ? ' Última comparación: ' + message : '';
      paint(null, '¡Lista ordenada!' + lastComparison + ' ' + reason + ' ' + conclusion, comparison);
      const priorResult = historyResults.get(state.early ? 'full' : 'early');
      const priorSummary = priorResult ? ' Resultado de la otra ejecución: ' + (state.early ? 'Completo' : 'Optimizado') + ', ' + priorResult.comparisons + ' comparaciones.' : '';
      announce('Lista ordenada. ' + state.comparisons + ' comparaciones y ' + state.swaps + ' intercambios.' + lastComparison + ' ' + reason + ' ' + conclusion + comparison + priorSummary);
    } else {
      const placed = state.end < previousEnd
        ? ' El ' + state.values[previousEnd] + ' ya está en su posición final.'
        : '';
      paint(pair, message + placed);
      if (manual) announce('Comparación ' + state.comparisons + '. ' + message + placed);
    }
  }
  run.addEventListener('click', () => {
    if (timer !== null) {
      pause();
      const note = 'Pausa tras ' + state.comparisons + (state.comparisons === 1 ? ' comparación.' : ' comparaciones.')
        + ' Pulsa «Continuar» o «Paso a paso».';
      explanation.textContent += ' ' + note;
      announce(note);
      return;
    }
    if (!state.end) restart();
    announce('Ordenamiento automático en curso.');
    runLabel.textContent = 'Pausar';
    timer = startTimer();
    advance();
  });
  speed.addEventListener('change', () => {
    speedIntervalLabel.textContent = intervalText();
    announce(intervalText() + ' entre comparaciones automáticas.');
    if (timer === null) return;
    clearInterval(timer);
    timer = startTimer();
  });
  reset.addEventListener('click', () => {
    restart();
    announce('Lista reiniciada. Contadores en cero.');
  });
  picker.addEventListener('change', () => {
    syncCustomEditor();
    historyResults.clear();
    restart();
    announce('Lista seleccionada: ' + picker.selectedOptions[0].textContent + '. Contadores en cero.');
  });
  // These fixed teaching examples use the same explicit list-change path.
  for (const button of document.querySelectorAll('.lab-preset-load')) {
    const key = button.dataset.labPreset;
    if (key !== 'max-first' && key !== 'min-last') continue;
    button.hidden = false;
    button.addEventListener('click', () => {
      picker.value = key;
      picker.dispatchEvent(new Event('change'));
      picker.focus({ preventScroll: true });
      picker.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    });
  }
  customValues.addEventListener('input', () => {
    customValues.removeAttribute('aria-invalid');
    const label = updateCustomDraft() ? 'Cambios sin aplicar. Conservas la simulación actual.' : '';
    if (customFeedback.textContent !== label) customFeedback.textContent = label;
  });
  function applyCustomList() {
    // A local teaching demo: nothing leaves this page. Do not accept
    // decimals, multi-digit values, HTML, or arbitrary list sizes.
    if (picker.value !== 'custom') return;
    const raw = customValues.value.trim();
    if (raw.length > 48 || !/^[1-9](?:(?:\s*,\s*|\s+)[1-9]){7}$/.test(raw)) {
      customValues.setAttribute('aria-invalid', 'true');
      // Keep the rejected input visible; a pasted ninth value must never
      // disappear at the old native maxlength and reset the simulation.
      customFeedback.textContent = raw.length > 48
        ? 'La lista es demasiado larga. Escribe exactamente 8 números del 1 al 9, con menos espacios. Se conserva la simulación actual.'
        : 'Escribe exactamente 8 números del 1 al 9, separados por comas o espacios. Se conserva la simulación actual.';
      customValues.focus();
      return;
    }
    const values = raw.split(/[\s,]+/).map(Number);
    examples.set('custom', values);
    customValues.value = values.join(', ');
    updateCustomDraft();
    customValues.removeAttribute('aria-invalid');
    historyResults.clear();
    restart();
    customFeedback.textContent = 'Lista aplicada. Contadores en cero.';
    setCustomEditor(false);
    run.focus({ preventScroll: true });
    run.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    announce('Lista personalizada aplicada: ' + values.join(', ') + '. Contadores en cero.');
  }
  customForm.querySelector('#lab-custom-apply').addEventListener('click', applyCustomList);
  customForm.querySelector('#lab-custom-random').addEventListener('click', () => {
    if (picker.value !== 'custom') return;
    // Propose a list only; applying it is a separate, explicit action.
    customValues.value = Array.from({ length: initial.length }, () => 1 + Math.floor(Math.random() * 9)).join(', ');
    customValues.removeAttribute('aria-invalid');
    customFeedback.textContent = updateCustomDraft()
      ? 'Lista propuesta. Pulsa «Aplicar lista» para empezar con esos valores.'
      : 'La lista propuesta coincide con tu lista aplicada.';
  });
  customValues.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    applyCustomList();
  });
  mode.addEventListener('change', () => {
    restart();
    announce('Modo seleccionado: ' + mode.selectedOptions[0].textContent + '. Contadores en cero.');
  });
  compareMode.addEventListener('click', () => {
    if (state.end) return;
    mode.value = state.early ? 'full' : 'early';
    run.focus({ preventScroll: true });
    mode.dispatchEvent(new Event('change'));
    run.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  step.addEventListener('click', () => {
    advance(true);
    pause();
  });
  // Execute exactly the remaining comparisons of this pass, through the
  // same step routine so the chart, counters and result history stay correct.
  finishPass.addEventListener('click', () => {
    if (!state.end) return;
    const passNumber = state.passes + 1;
    const passComparisons = state.end;
    const startSwaps = state.swapsAtPassStart;
    pause();
    while (state.end && state.passes < passNumber) advance();
    pause();
    const note = 'Pasada ' + passNumber + ' completada: ' + passComparisons +
      (passComparisons === 1 ? ' comparación' : ' comparaciones') + ' y ' +
      swapLabel(state.swaps - startSwaps) + '.';
    if (state.end) announce(note + ' Ejecución en pausa.');
    else announce(note + ' ' + announcement.textContent);
  });
  // Use the same single-comparison routine, including early stopping and
  // per-pass records, rather than estimating totals or using Array.sort.
  finishSort.addEventListener('click', () => {
    if (!state.end) return;
    pause();
    while (state.end) advance();
    compareMode.focus({ preventScroll: true });
    compareMode.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  function pauseWithReason(reason) {
    if (timer === null) return;
    pause();
    const note = reason + ' Pulsa «Continuar» para retomar.';
    explanation.textContent += ' ' + note;
    announce(note);
  }
  window.addEventListener('beforeprint', () => {
    pauseWithReason('En pausa por la vista de impresión.');
  });
  dialog.addEventListener('project-opened', () => {
    pauseWithReason('En pausa porque abriste una ficha.');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseWithReason('En pausa porque la pestaña dejó de estar visible.');
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pauseWithReason('En pausa porque saliste de la vista del laboratorio.');
    }).observe(run.closest('.lab'));
  }
  syncCustomEditor();
  restart();
  document.querySelector('.controls').hidden = false;
  document.querySelector('.lab-stats').hidden = false;
  currentPassCard.hidden = false;
  document.querySelector('.lab-inversion-note').hidden = false;
  inspector.hidden = false;
  stabilityLive.hidden = false;
  inversionPanel.hidden = false;
  inversionProgress.hidden = false;
  passDetail.hidden = false;
  document.querySelector('.lab-key').hidden = false;
  document.querySelector('.lab-example').hidden = false;
  document.querySelector('.lab-speed').hidden = false;
  document.querySelector('.lab-mode').hidden = false;
  document.querySelector('.lab-initial').hidden = false;
}
setupLab();

// Calculate the theoretical costs without allocating or sorting n items.
const scalePanel = document.querySelector('.lab-scale');
const scaleEditor = scalePanel.querySelector('.lab-scale-calculator');
const scaleInput = document.getElementById('lab-scale-size');
const scaleOrder = document.getElementById('lab-scale-order');
const scaleContext = document.getElementById('lab-scale-context');
const scaleSwaps = [...scalePanel.querySelectorAll('.lab-scale-swaps')];
const scaleFeedback = document.getElementById('lab-scale-feedback');
const scaleValues = [...scalePanel.querySelectorAll('dd strong')];
const scaleFormula = scalePanel.querySelector('.lab-scale-formula');
const scaleSummary = scalePanel.querySelector('summary');
const groupDigits = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function calculateScale() {
  // Validate the entire pasted value, not a silently truncated prefix.
  // Allow the same thousands grouping displayed by the calculator.
  const value = scaleInput.value.trim();
  const valid = /^\d{1,7}$/.test(value) || /^\d{1,3}(?:[ \u00a0\u202f]\d{3}){1,2}$/.test(value);
  const n = valid ? Number(value.replace(/[ \u00a0\u202f]/g, '')) : NaN;
  if (!Number.isSafeInteger(n) || n < 2 || n > 1000000) {
    scaleInput.setAttribute('aria-invalid', 'true');
    scaleFeedback.textContent = 'Escribe un entero de 2 a 1 000 000. Se conserva el cálculo anterior.';
    scaleInput.focus();
    return;
  }
  scaleInput.removeAttribute('aria-invalid');
  const full = n * (n - 1) / 2;
  const reverse = scaleOrder.value === 'reverse';
  const nearly = scaleOrder.value === 'nearly';
  const maxFirst = scaleOrder.value === 'max-first';
  const minLast = scaleOrder.value === 'min-last';
  const early = reverse || minLast ? full : nearly || maxFirst ? (n - 1) + (n - 2) : n - 1;
  const swaps = reverse ? full : nearly ? 1 : maxFirst || minLast ? n - 1 : 0;
  scaleContext.textContent = reverse
    ? 'Lista en orden descendente, con todos los valores distintos: cada pareja está invertida. Ambos modos recorren todas las pasadas.'
    : nearly ? 'Lista ascendente con los dos últimos valores intercambiados (por ejemplo, 1, 2, 4, 3). Solo hay un par invertido; ambos modos lo corrigen con un intercambio.'
    : maxFirst ? 'El mayor está al inicio y los demás en orden ascendente (n, 1, …, n − 1). El mayor llega al final en la primera pasada.'
    : minLast ? 'El menor está al final y los demás en orden ascendente (2, 3, …, n, 1). El menor avanza una posición hacia la izquierda en cada pasada.'
    : 'Lista en orden ascendente, con todos los valores distintos: ambos modos dejan los datos en su orden inicial, con cero intercambios.';
  scaleValues[0].textContent = groupDigits(full);
  scaleValues[1].textContent = groupDigits(early);
  const earlyPercent = 100 * early / full;
  const savedPercent = 100 * (full - early) / full;
  const percentLabel = value => value.toFixed(4).replace(/\.?0+$/, '').replace('.', ',') + ' %';
  document.getElementById('lab-scale-early-bar').setAttribute('width', String(earlyPercent));
  document.getElementById('lab-scale-early-ratio').textContent = percentLabel(earlyPercent) + ' del Completo';
  const savings = document.getElementById('lab-scale-savings');
  savings.querySelector('b:first-child').textContent = groupDigits(full - early);
  savings.querySelector('b:last-child').textContent = percentLabel(savedPercent);
  scaleSwaps.forEach(cell => cell.textContent = groupDigits(swaps) + (swaps === 1 ? ' intercambio' : ' intercambios'));
  scalePanel.toggleAttribute('data-custom-size', n !== 10000 || reverse || nearly || maxFirst || minLast);
  scaleSummary.textContent = '¿Y con ' + groupDigits(n) + ' datos?';
  scaleFormula.textContent = 'Con n = ' + groupDigits(n) + (reverse
    ? ': ambos modos hacen n × (n − 1) / 2 comparaciones e intercambios, porque todos los pares están invertidos.'
    : nearly ? (n === 2
      ? ': ambos modos hacen una comparación y un intercambio. Solo hay una pasada posible.'
      : ': Completo = n × (n − 1) / 2. Optimizado = (n − 1) + (n − 2): ordena en la primera pasada y confirma el orden en la segunda.')
    : maxFirst ? (n === 2
      ? ': ambos modos hacen una comparación y un intercambio. Solo hay una pasada posible.'
      : ': Completo = n × (n − 1) / 2. Optimizado = (n − 1) + (n − 2): coloca el mayor en la primera pasada y confirma el orden en la segunda. Intercambios de ambos = n − 1.')
    : minLast ? ': ambos modos hacen n × (n − 1) / 2 comparaciones y n − 1 intercambios. Cada pasada intercambia al menor una vez hasta llegar al inicio.'
    : ': Completo = n × (n − 1) / 2. Optimizado: n − 1, porque la lista ya está ordenada.') +
    ' Son cantidades calculadas, no una prueba de velocidad.';
  scaleFeedback.textContent = reverse
    ? 'Con ' + groupDigits(n) + ' datos distintos en orden descendente, ambos hacen ' + groupDigits(full) + ' comparaciones e intercambios (sin ahorro).'
    : nearly ? 'Con ' + groupDigits(n) + ' datos casi ordenados, Optimizado evita ' + groupDigits(full - early) + ' comparaciones. Ambos hacen un intercambio.'
    : maxFirst || minLast ? 'Con ' + groupDigits(n) + ' datos y el ' + (maxFirst ? 'mayor al inicio' : 'menor al final') + ', Optimizado evita ' + groupDigits(full - early) + ' comparaciones. Ambos hacen ' + groupDigits(swaps) + (swaps === 1 ? ' intercambio.' : ' intercambios.')
    : 'Con ' + groupDigits(n) + ' datos ordenados, Optimizado evita ' + groupDigits(full - early) + ' comparaciones. Ambos hacen cero intercambios.';
}
document.getElementById('lab-scale-calculate').addEventListener('click', calculateScale);
scaleInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); calculateScale(); }
});
scaleEditor.hidden = false;
document.querySelector('#hero-lab-link').hidden = false;

const printProjectTools = document.querySelector('.project-print');
if (typeof window.print === 'function') {
  printProjectTools.hidden = false;
  printProjectTools.querySelector('button').addEventListener('click', () => window.print());
}

if ('ResizeObserver' in window) {
  for (const plot of document.querySelectorAll('.pearson-plot')) {
    const chart = plot.querySelector('svg');
    const syncPlotTab = () => {
      plot.tabIndex = plot.scrollWidth > plot.clientWidth ? 0 : -1;
    };
    const observer = new ResizeObserver(syncPlotTab);
    observer.observe(plot);
    observer.observe(chart);
    syncPlotTab();
  }
}

const pearsonData = document.querySelector('.pearson-data');
if (pearsonData && 'ResizeObserver' in window) {
  const scrollRegion = pearsonData.querySelector('.pearson-table-scroll');
  const dataTable = scrollRegion.querySelector('table');
  const updateScrollCue = () => {
    if (!pearsonData.open || !scrollRegion.clientWidth) return;
    const cue = scrollRegion.scrollWidth > scrollRegion.clientWidth ? 'overflow' : 'fits';
    if (pearsonData.dataset.scrollCue !== cue) pearsonData.dataset.scrollCue = cue;
  };
  const observer = new ResizeObserver(updateScrollCue);
  observer.observe(scrollRegion);
  observer.observe(dataTable);
  pearsonData.addEventListener('toggle', updateScrollCue);
}

const pearsonDownload = document.querySelector('.pearson-download');
if (pearsonDownload && typeof URL.createObjectURL === 'function') {
  pearsonDownload.hidden = false;
  pearsonDownload.addEventListener('click', () => {
    const rows = [...document.querySelectorAll('.pearson-data tbody tr')];
    const lines = ['X;Y (A);Y (B)', ...rows.map(row => [...row.cells].map(cell => cell.textContent.trim()).join(';'))];
    const blob = new Blob(['\ufeff', lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pearson-anscombe.csv';
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  });
}

// Export the same approximate-line residuals shown in the chart and table.
const residualDownload = document.querySelector('#residual-download');
if (residualDownload && typeof URL.createObjectURL === 'function') {
  residualDownload.hidden = document.querySelector('#residual-download-help').hidden = false;
  residualDownload.addEventListener('click', () => {
    const rows = [...document.querySelectorAll('.residual-values-scroll tbody tr')];
    const lines = ['X;Predicción aproximada (3 + 0,5x);Residuo A;Residuo B',
      ...rows.map(row => [...row.cells].map(cell => cell.textContent.trim().replace('−', '-')).join(';'))];
    const blob = new Blob(['\ufeff', lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pearson-residuos-aproximados.csv';
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  });
}

// Only restore a contact field that was visible just before the layout shrank.
const contactFields = '#contacto .contact-form :is(#nombre,#email,#mensaje)';
let contactViewportHeight = window.innerHeight;
let visibleContactField = null;
function contactFieldIsVisible(field) {
  const rect = field.getBoundingClientRect();
  const top = getComputedStyle(header).position === 'sticky'
    ? Math.max(0, header.getBoundingClientRect().bottom)
    : 0;
  const visibleHeight = Math.min(window.innerHeight, rect.bottom) - Math.max(top, rect.top);
  return visibleHeight >= Math.min(24, rect.height) && rect.height > 0;
}
function rememberContactField() {
  if (window.innerHeight !== contactViewportHeight) return;
  const field = document.activeElement;
  visibleContactField = field?.matches(contactFields) && contactFieldIsVisible(field) ? field : null;
}
document.addEventListener('focusin', rememberContactField);
window.addEventListener('scroll', rememberContactField, { passive: true });
window.addEventListener('resize', () => {
  const newHeight = window.innerHeight;
  const field = visibleContactField;
  const shrank = newHeight < contactViewportHeight;
  contactViewportHeight = newHeight;
  if (shrank && field && document.activeElement === field && !contactFieldIsVisible(field)) {
    field.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  }
  rememberContactField();
}, { passive: true });

// Both Pearson controls share the same page-wide clipboard lock.
function bindPearsonCopy(button, feedback, addressField, getAddress) {
  const manual = addressField.closest('.project-share-manual');
  let generation = 0;
  const reset = () => {
    generation++;
    if (document.activeElement === addressField) button.focus({ preventScroll: true });
    manual.hidden = true;
    addressField.value = '';
    if (!portfolioCopyPending) feedback.textContent = '';
  };
  button.addEventListener('click', async () => {
    if (portfolioCopyPending) return;
    const request = ++generation;
    const address = getAddress();
    const selectedLabel = button.textContent.trim().replace('Copiar enlace de ', '');
    if (!beginPortfolioCopy(button, 'enlace de ' + selectedLabel)) return;
    let copied = false;
    try {
      await navigator.clipboard.writeText(address);
      copied = true;
    } catch {
      // A blocked clipboard still offers the original manual-copy field.
    } finally {
      endPortfolioCopy();
    }
    if (request !== generation) {
      if (copied && !button.closest('.pearson-example-share')?.hidden) {
        feedback.textContent = getAddress() === address ? 'Enlace copiado.'
          : 'Se copió el enlace de ' + selectedLabel + ', no el ejemplo actual.';
      }
      return;
    }
    if (copied) {
      if (document.activeElement === addressField) button.focus({ preventScroll: true });
      manual.hidden = true;
      feedback.textContent = 'Enlace copiado.';
    } else {
      addressField.value = address;
      manual.hidden = false;
      feedback.textContent = 'Copia el enlace manualmente.';
      if (canFocusCopyFallback(button)) {
        addressField.focus();
        addressField.select();
      }
    }
  });
  return reset;
}
const pearsonCopy = document.querySelector('#copy-pearson-link');
const pearsonAddress = document.querySelector('#pearson-share-url');
const pearsonExampleAddress = document.querySelector('#pearson-example-url');
// These readonly fields contain complete addresses to copy, not editable text.
[filterUrl, copyValue, pearsonAddress, pearsonExampleAddress].forEach(field => {
  field.addEventListener('focus', () => field.select());
  field.addEventListener('click', () => field.select());
});
pearsonCopy.closest('.pearson-share').hidden = false;
bindPearsonCopy(pearsonCopy, document.querySelector('#pearson-share-status'), pearsonAddress,
  () => 'https://pagina-web-beta.onrender.com/#pearson');

// The comparison uses the same 11 rows as the table and CSV, not a second dataset.
const pearsonSimulator = document.querySelector('.pearson-simulator');
if (pearsonSimulator) {
  const choice = pearsonSimulator.querySelector('#pearson-x');
  const pointSteps = pearsonSimulator.querySelector('.pearson-point-steps');
  const previousPoint = document.getElementById('pearson-prev');
  const nextPoint = document.getElementById('pearson-next');
  function syncPointSteps() {
    previousPoint.setAttribute('aria-disabled', String(choice.selectedIndex <= 0));
    nextPoint.setAttribute('aria-disabled', String(choice.selectedIndex >= choice.options.length - 1));
  }
  function stepPoint(direction) {
    const index = choice.selectedIndex + direction;
    if (index < 0 || index >= choice.options.length) return;
    choice.selectedIndex = index;
    choice.dispatchEvent(new Event('change', { bubbles: true }));
  }
  previousPoint.addEventListener('click', () => stepPoint(-1));
  nextPoint.addEventListener('click', () => stepPoint(1));
  pointSteps.hidden = false;

  const tableRows = [...document.querySelectorAll('.pearson-data tbody tr')];
  const tableSelection = document.querySelector('.pearson-table-selected');
  const tableSelectionX = document.getElementById('pearson-table-selected-x');
  const tableReturn = document.getElementById('pearson-table-return');
  const tableJump = document.getElementById('pearson-table-jump');
  const tableJumpX = document.getElementById('pearson-table-jump-x');
  function focusPearsonChoice() {
    choice.focus({ preventScroll: true });
    choice.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  }
  tableReturn.addEventListener('click', focusPearsonChoice);
  // Open a chosen section and focus its native disclosure without changing
  // the URL, choices, precision or any of the other open sections.
  const pearsonIndex = document.querySelector('.pearson-section-index');
  const indexToggle = document.getElementById('pearson-index-toggle');
  const indexLinks = document.getElementById('pearson-index-links');
  function showPearsonIndex(open) {
    indexToggle.setAttribute('aria-expanded', String(open));
    indexLinks.hidden = !open;
  }
  indexToggle.addEventListener('click', () => showPearsonIndex(indexLinks.hidden));
  pearsonIndex.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !indexLinks.hidden) {
      event.preventDefault();
      indexToggle.focus({ preventScroll: true });
      showPearsonIndex(false);
    }
  });
  for (const button of indexLinks.querySelectorAll('[data-pearson-section]')) {
    button.addEventListener('click', () => {
      const target = document.getElementById(button.dataset.pearsonSection);
      if (!target || target.tagName !== 'DETAILS') return;
      const heading = target.querySelector('summary');
      if (!heading) return;
      target.open = true;
      showPearsonIndex(false);
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    });
  }
  pearsonIndex.hidden = false;
  // Return from the extended explanations without changing either experiment.
  for (const button of document.querySelectorAll('.pearson-controls-return')) {
    button.hidden = false;
    button.addEventListener('click', () => {
      const target = fitToggle.checked ? choice : fitToggle;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    });
  }
  const rows = new Map(tableRows.map(row => {
    const [x, a, b] = [...row.cells].map(cell => cell.textContent.trim());
    return [Number(x), [a, b].map(value => Math.round(Number(value.replace(',', '.')) * 100))];
  }));

  // Recalculate r from the same rows; only the captions' rounding changes.
  const precisionControl = document.getElementById('pearson-precision');
  const precisionPanel = precisionControl.closest('.pearson-precision');
  const precisionFeedback = precisionPanel.querySelector('.precision-feedback');
  const chartPanel = document.querySelector('.pearson-charts');
  const chartValues = [...chartPanel.querySelectorAll('.pearson-value')];
  const pairs = [...rows.entries()];
  const pairDetail = document.querySelector('.pearson-pair-detail');
  const pairChoice = pairDetail.querySelector('#pair-calculation-x');
  const pairCards = [...pairDetail.querySelectorAll('.pair-calculation-card')];
  const pairMeanX = pairs.reduce((sum, [x]) => sum + x, 0) / pairs.length;
  const pairMeanY = [0, 1].map(i => pairs.reduce((sum, [, y]) => sum + y[i], 0) / pairs.length);
  const pairNumber = (value, places = 6) => (Math.abs(value) < 0.5 * Math.pow(10, -places) ? 0 : value)
    .toFixed(places).replace('-', '−').replace('.', ',');
  function updatePairCalculation() {
    const x = Number(pairChoice.value);
    if (!rows.has(x)) return;
    const dx = x - pairMeanX;
    pairDetail.querySelector('#pair-mean-x').textContent = pairNumber(pairMeanX, 0);
    pairDetail.querySelector('#pair-chosen-x').textContent = String(x);
    pairDetail.querySelector('#pair-dx').textContent = pairNumber(dx, 0);
    pairDetail.querySelector('#pair-dx2').textContent = pairNumber(dx * dx, 0);
    pairCards.forEach((card, i) => {
      const y = rows.get(x)[i];
      const dy = (y - pairMeanY[i]) / 100;
      card.querySelector('.pair-y').textContent = pairNumber(y / 100, 2);
      card.querySelector('.pair-my').textContent = pairNumber(pairMeanY[i] / 100);
      card.querySelector('.pair-dy').textContent = pairNumber(dy);
      card.querySelector('.pair-dy2').textContent = pairNumber(dy * dy);
      card.querySelector('.pair-product').textContent = pairNumber(dx * dy);
    });
    pairDetail.querySelector('#pair-calculation-announcement').textContent =
      'Aportes de x = ' + x + '. A Sxy: ' + pairCards[0].querySelector('.pair-product').textContent +
      '. B Sxy: ' + pairCards[1].querySelector('.pair-product').textContent + '.';
  }
  pairChoice.addEventListener('change', updatePairCalculation);
  updatePairCalculation();
  pairDetail.querySelector('.pair-calculation-control').hidden = false;
  const pairJump = document.getElementById('pearson-pair-jump');
  const pairJumpX = document.getElementById('pearson-pair-jump-x');
  const pairExplanation = pairDetail.parentElement.closest('details');
  pairJump.addEventListener('click', () => {
    const x = Number(choice.value);
    if (!rows.has(x)) return;
    pairChoice.value = String(x);
    updatePairCalculation();
    pairExplanation.open = true;
    pairDetail.open = true;
    pairChoice.focus({ preventScroll: true });
    pairChoice.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  });
  pairJump.hidden = false;

  function calculateCorrelations(data) {
    const meanX = data.reduce((sum, [x]) => sum + x, 0) / data.length;
    return [0, 1].map(i => {
      const meanY = data.reduce((sum, [, y]) => sum + y[i], 0) / data.length;
      let sxx = 0, syy = 0, sxy = 0;
      for (const [x, y] of data) {
        const dx = x - meanX, dy = y[i] - meanY;
        sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
      }
      return sxy / Math.sqrt(sxx * syy);
    });
  }
  const correlations = calculateCorrelations(pairs);
  // Recalculate the same 11 observations after a fixed affine transformation.
  // Keep the main dataset, charts, precision, and omission experiment intact.
  const scaleDemo = document.querySelector('.pearson-scale-demo');
  const scaleChoice = scaleDemo.querySelector('#pearson-scale-choice');
  const scaleCards = [...scaleDemo.querySelectorAll('.pearson-scale-card')];
  const transforms = new Map([
    ['original', { x: v => v, y: v => v, note: 'No se transforman los datos: se recuperan los coeficientes originales.' }],
    ['shift', { x: v => v, y: v => v + 1000, note: 'Sumar 10 a Y conserva r: las desviaciones respecto de su media no cambian.' }],
    ['positive', { x: v => v, y: v => 100 * v, note: 'Multiplicar Y por 100 conserva r: las unidades cambian, la relación lineal no.' }],
    ['reverse', { x: v => v, y: v => -v, note: 'Multiplicar Y por −1 invierte el signo de r, pero conserva su magnitud.' }],
    ['both', { x: v => -v, y: v => -v, note: 'Multiplicar X e Y por −1 invierte ambos ejes y conserva r.' }],
    ['constant', { x: v => v, y: () => 500, note: 'Si Y = 5 para todos los pares, Syy = 0. El denominador de r es cero: no está definido (no es r = 0).' }]
  ]);
  function updateScaleDemo() {
    const transform = transforms.get(scaleChoice.value);
    if (!transform) return;
    const transformed = pairs.map(([x, y]) => [transform.x(x), y.map(transform.y)]);
    const results = calculateCorrelations(transformed);
    const format = r => Number.isFinite(r) ? pairNumber(r) : 'No definido';
    const sample = rows.get(4);
    scaleDemo.querySelector('#pearson-scale-description').textContent = transform.note;
    scaleCards.forEach((card, i) => {
      card.querySelector('.pearson-scale-original').textContent = pairNumber(correlations[i]);
      card.querySelector('.pearson-scale-result').textContent = format(results[i]);
      card.querySelector('.pearson-scale-pair').textContent =
        'Par original (4; ' + pairNumber(sample[i] / 100, 2) + ') → (' +
        pairNumber(transform.x(4), 0) + '; ' + pairNumber(transform.y(sample[i]) / 100, 2) + ')';
    });
    scaleDemo.querySelector('#pearson-scale-announcement').textContent =
      transform.note + ' Ejemplo A: ' + format(results[0]) + '. Ejemplo B: ' + format(results[1]) + '.';
  }
  scaleChoice.addEventListener('change', updateScaleDemo);
  updateScaleDemo();
  scaleDemo.querySelector('.pearson-scale-controls').hidden = false;
  const sensitivity = document.querySelector('.pearson-sensitivity');
  const sensitivityChoice = sensitivity.querySelector('#sensitivity-x');
  const sensitivityCards = [...sensitivity.querySelectorAll('.sensitivity-card')];
  const overview = sensitivity.querySelector('.sensitivity-overview');
  const overviewJump = sensitivity.querySelector('#sensitivity-overview-jump');
  const overviewRows = [...overview.querySelectorAll('tbody tr')];
  const omissionButtons = new Map();
  overviewRows.forEach(row => {
    const header = row.cells[0];
    const x = Number(header.textContent);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sensitivity-row-choice';
    button.textContent = String(x);
    button.setAttribute('aria-label', 'Ver omisión de x = ' + x);
    button.addEventListener('click', () => {
      sensitivityChoice.value = String(x);
      updateSensitivity();
      sensitivityChoice.focus({ preventScroll: true });
      sensitivityChoice.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    });
    header.replaceChildren(button);
    omissionButtons.set(x, { row, button });
  });
  overviewJump.addEventListener('click', () => {
    const selected = omissionButtons.get(Number(sensitivityChoice.value));
    if (!selected) return;
    overview.open = true;
    selected.button.focus({ preventScroll: true });
    selected.button.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  });
  overviewJump.hidden = false;
  overview.querySelector('.sensitivity-static-note').hidden = true;
  overview.querySelector('.sensitivity-row-hint').hidden = false;
  const formatSensitivity = value => value.toFixed(6).replace('.', ',');
  function updateSensitivity() {
    const x = Number(sensitivityChoice.value);
    if (!rows.has(x)) return;
    const subset = pairs.filter(([value]) => value !== x);
    const omitted = calculateCorrelations(subset);
    const changes = omitted.map((value, i) => value - correlations[i]);
    sensitivity.querySelector('#sensitivity-selected').textContent = String(x);
    omissionButtons.forEach(({ row, button }, value) => {
      if (value === x) {
        row.setAttribute('aria-current', 'true');
        button.setAttribute('aria-current', 'true');
      } else {
        row.removeAttribute('aria-current');
        button.removeAttribute('aria-current');
      }
    });
    sensitivityCards.forEach((card, i) => {
      card.querySelector('.sensitivity-original').textContent = formatSensitivity(correlations[i]);
      card.querySelector('.sensitivity-omitted').textContent = formatSensitivity(omitted[i]);
      card.querySelector('.sensitivity-delta').textContent =
        (changes[i] < 0 ? '−' : '+') + formatSensitivity(Math.abs(changes[i]));
    });
    const direction = d => d > 0 ? 'aumenta' : d < 0 ? 'disminuye' : 'no cambia';
    sensitivity.querySelector('.sensitivity-message').textContent =
      'Sin x = ' + x + ', r ' + direction(changes[0]) + ' en A y ' + direction(changes[1]) + ' en B.';
  }
  sensitivityChoice.addEventListener('change', updateSensitivity);
  updateSensitivity();
  sensitivity.querySelector('.sensitivity-controls').hidden = false;
  const sensitivityJump = document.getElementById('pearson-sensitivity-jump');
  const sensitivityJumpX = document.getElementById('pearson-sensitivity-jump-x');
  sensitivityJump.addEventListener('click', () => {
    const x = Number(choice.value);
    if (!rows.has(x)) return;
    sensitivityChoice.value = String(x);
    updateSensitivity();
    sensitivity.open = true;
    sensitivityChoice.focus({ preventScroll: true });
    sensitivityChoice.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  });
  sensitivityJump.hidden = false;
  function updatePearsonPrecision() {
    const places = Number(precisionControl.value);
    if (!Number.isInteger(places) || places < 2 || places > 6) return;
    const values = correlations.map(r => r.toFixed(places).replace('.', ','));
    chartPanel.dataset.precision = String(places);
    chartValues.forEach((label, index) => { label.textContent = values[index]; });
    precisionFeedback.textContent = values[0] === values[1]
      ? 'Ambos valores coinciden al redondear.'
      : 'Con ' + places + ' decimales ya se distinguen: A = ' + values[0] + '; B = ' + values[1] + '.';
  }
  precisionControl.addEventListener('change', updatePearsonPrecision);
  updatePearsonPrecision();
  precisionPanel.hidden = false;
  const plots = [...document.querySelectorAll('.pearson-charts svg')].map(svg => {
    const points = [...svg.querySelectorAll('circle')];
    const guide = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    guide.setAttribute('class', 'pearson-residual-guide');
    guide.setAttribute('aria-hidden', 'true');
    guide.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.insertBefore(guide, points[0]);
    const description = svg.querySelector("desc");
    return { points, guide, description, originalDescription: description.textContent };
  });
  const residualDetails = document.querySelector('.pearson-residual-details');
  const residualSelection = residualDetails.querySelector('.residual-selection');
  const residualSummary = document.getElementById('residual-selected-summary');
  const residualPicker = residualDetails.querySelector('.residual-picker');
  const residualChoice = document.getElementById('residual-x');
  const residualChange = document.getElementById('residual-change-x');
  residualChange.addEventListener('click', focusPearsonChoice);
  const residualTableRows = [...residualDetails.querySelectorAll('.residual-values-scroll tbody tr')];
  const residualTableJump = document.getElementById('residual-table-jump');
  const residualTableJumpX = document.getElementById('residual-table-jump-x');
  const residualTableReturn = document.getElementById('residual-table-return');
  residualTableRows.forEach(row => { row.cells[0].tabIndex = -1; });
  residualTableJump.addEventListener('click', () => {
    const cell = residualTableRows.find(row => row.getAttribute('aria-current') === 'true')?.cells[0];
    if (!cell) return;
    cell.focus({ preventScroll: true });
    cell.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  });
  residualTableReturn.addEventListener('click', () => {
    residualChoice.focus({ preventScroll: true });
    residualChoice.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  });
  const residualPlots = [...residualDetails.querySelectorAll('svg')].map(svg => {
    const description = svg.querySelector('desc');
    return { points: [...svg.querySelectorAll('circle')], description, originalDescription: description.textContent };
  });
  const guideKey = document.querySelector('.pearson-guide-key');
  const decimal = cents => (cents / 100).toFixed(2).replace('.', ',');
  const signed = cents => (cents < 0 ? '−' : cents > 0 ? '+' : '') + decimal(Math.abs(cents));
  // The residual is observed minus predicted. Keep its direction separate
  // from the absolute distance to the approximate line.
  function residualDirection(a, b) {
    const signA = Math.sign(a), signB = Math.sign(b);
    if (signA === signB) {
      return signA < 0 ? 'La recta predice por encima de ambos datos.'
        : signA > 0 ? 'La recta predice por debajo de ambos datos.'
        : 'La recta predice exactamente ambos datos.';
    }
    const direction = sign => sign < 0 ? 'una predicción demasiado alta'
      : sign > 0 ? 'una predicción demasiado baja' : 'una predicción exacta';
    return 'A tiene ' + direction(signA) + '; B, ' + direction(signB) + '.';
  }
  function updatePearsonExample() {
    const x = Number(choice.value);
    if (!rows.has(x)) return;
    const [a, b] = rows.get(x);
    const predicted = 300 + 50 * x;
    document.getElementById('pearson-predicted').textContent = decimal(predicted);
    document.getElementById('pearson-observed-a').textContent = decimal(a);
    document.getElementById('pearson-observed-b').textContent = decimal(b);
    document.getElementById('pearson-residual-value-a').textContent = signed(a - predicted);
    document.getElementById('pearson-residual-value-b').textContent = signed(b - predicted);
    // Judge closeness at this x by absolute residual, not its sign.
    const distanceA = Math.abs(a - predicted);
    const distanceB = Math.abs(b - predicted);
    const closer = distanceA < distanceB ? 'A' : 'B';
    const insight = distanceA === distanceB
      ? 'En x = ' + x + ', A y B están a la misma distancia vertical de la recta aproximada (' + decimal(distanceA) + ').'
      : 'En x = ' + x + ', ' + closer + ' está más cerca de la recta aproximada (distancia vertical: ' + decimal(Math.min(distanceA, distanceB)) + ' frente a ' + decimal(Math.max(distanceA, distanceB)) + ').';
    document.getElementById('pearson-residual-insight').textContent = insight + ' ' + residualDirection(a - predicted, b - predicted);
    document.getElementById('pearson-selected-x').textContent = 'x = ' + x;
    // The chart already uses x=4..14, y=2..12, from (38,158) at (4,2).
    const index = [...rows.keys()].indexOf(x);
    const fittedY = 158 - (predicted / 100 - 2) * 13;
    for (const { points, guide } of plots) {
      points.forEach((p, i) => p.classList.toggle('pearson-selected-point', i === index));
      const point = points[index];
      const plotX = Number(point.getAttribute('cx'));
      const plotY = Number(point.getAttribute('cy'));
      guide.setAttribute('d', 'M' + plotX + ' ' + plotY + 'V' + fittedY +
        'M' + (plotX - 4) + ' ' + fittedY + 'h8');
    }
  }
  // When enlarged text makes the plots scrollable, reveal the same chosen
  // observation in both charts. Never move the page vertically or the focus.
  const fitToggle = document.getElementById('pearson-fit');
  const exampleShare = document.querySelector('.pearson-example-share');
  const exampleShareX = document.getElementById('pearson-share-x');
  const exampleCopy = document.getElementById('copy-pearson-example');
  const resetExampleCopy = bindPearsonCopy(exampleCopy, document.getElementById('pearson-example-status'),
    pearsonExampleAddress, () => {
      const url = new URL('https://pagina-web-beta.onrender.com/#pearson');
      url.searchParams.set('pearson-x', choice.value);
      return url.href;
    });
  let sharedSelection = null;
  function syncPearsonExampleShare() {
    const selected = fitToggle.checked ? choice.value : null;
    if (selected !== sharedSelection) {
      resetExampleCopy();
      sharedSelection = selected;
    }
    exampleShareX.textContent = choice.value;
    exampleShare.hidden = selected === null;
  }
  // A shared example restores exactly one value from the known table.
  // Ignore duplicates, other anchors and noncanonical / out-of-range values.
  const linkedX = new URL(location.href).searchParams.getAll('pearson-x');
  if (location.hash === '#pearson' && linkedX.length === 1 &&
      [...rows.keys()].some(x => String(x) === linkedX[0])) {
    choice.value = linkedX[0];
    fitToggle.checked = true;
  }
  function syncPearsonGraphDescriptions() {
    const x = Number(choice.value);
    const active = fitToggle.checked && rows.has(x);
    plots.forEach(({description, originalDescription}, index) => {
      const y = rows.get(x)?.[index];
      const predicted = 300 + 50 * x;
      description.textContent = active
        ? 'Punto seleccionado: x = ' + x + ', y = ' + decimal(y) + '. Predicción: ' +
          decimal(predicted) + '. Residuo: ' + signed(y - predicted) + '.'
        : originalDescription;
    });
  }
  function syncResidualSelection(x, selected) {
    const predicted = 300 + 50 * x;
    const values = rows.get(x);
    residualSelection.hidden = !selected;
    residualTableReturn.hidden = !selected;
    residualTableJumpX.textContent = 'x = ' + x;
    residualTableRows.forEach(row => {
      if (selected && Number(row.cells[0].textContent) === x) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
    residualChoice.value = selected ? String(x) : '';
    residualSummary.textContent = selected
      ? 'x = ' + x + ' · Residuo A: ' + signed(values[0] - predicted) +
        ' · Residuo B: ' + signed(values[1] - predicted) + '. ' +
        residualDirection(values[0] - predicted, values[1] - predicted) + ' Puntos resaltados en ambas gráficas.'
      : '';
    residualPlots.forEach(({points, description, originalDescription}, index) => {
      points.forEach(point => point.classList.toggle('residual-selected-point', selected && Number(point.dataset.x) === x));
      description.textContent = originalDescription + (selected
        ? ' Punto seleccionado: x = ' + x + ', residuo ' + signed(values[index] - predicted) + '.'
        : '');
    });
  }
  function syncPearsonTableSelection() {
    const x = Number(choice.value);
    const selected = fitToggle.checked && rows.has(x);
    syncPointSteps();
    syncPearsonGraphDescriptions();
    syncResidualSelection(x, selected);
    tableSelection.hidden = !selected;
    tableReturn.hidden = !selected;
    tableSelectionX.textContent = 'x = ' + x;
    tableJumpX.textContent = 'x = ' + x;
    sensitivityJumpX.textContent = 'x = ' + x;
    pairJumpX.textContent = 'x = ' + x;
    syncPearsonExampleShare();
    tableRows.forEach(row => {
      if (selected && Number(row.cells[0].textContent) === x) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
  }
  function revealPearsonSelection() {
    if (!fitToggle.checked) return;
    for (const {points} of [...plots, ...(residualDetails.open ? residualPlots : [])]) {
      const point = points.find(p => p.classList.contains('pearson-selected-point') || p.classList.contains('residual-selected-point'));
      const plot = point?.closest('.pearson-plot, .residual-plot');
      if (!plot || plot.scrollWidth <= plot.clientWidth) continue;
      const frame = plot.getBoundingClientRect();
      const marker = point.getBoundingClientRect();
      if (marker.left >= frame.left && marker.right <= frame.right) continue;
      const center = (marker.left + marker.right) / 2 - frame.left;
      plot.scrollTo({left: plot.scrollLeft + center - plot.clientWidth / 2, behavior: 'instant'});
    }
  }
  residualDetails.addEventListener('toggle', () => {
    if (residualDetails.open) revealPearsonSelection();
  });
  // Select the same observed x without returning to the upper simulator.
  function selectResidualX(x) {
    if (!rows.has(x)) return;
    choice.value = String(x);
    fitToggle.checked = true;
    updatePearsonExample();
    syncPearsonTableSelection();
    revealPearsonSelection();
  }
  residualChoice.addEventListener('change', () => selectResidualX(Number(residualChoice.value)));
  for (const {points} of residualPlots) {
    const svg = points[0].ownerSVGElement;
    const region = svg.closest('.residual-plot');
    svg.classList.add('is-point-picker');
    function residualHit(event) {
      if (event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const transform = svg.getScreenCTM();
      if (!transform) return;
      const position = svg.createSVGPoint();
      position.x = event.clientX;
      position.y = event.clientY;
      const coordinate = position.matrixTransform(transform.inverse());
      if (coordinate.x < 33 || coordinate.x > 253 || coordinate.y < 23 || coordinate.y > 153) return;
      return points.reduce((nearest, point) =>
        Math.abs(Number(point.getAttribute('cx')) - coordinate.x) <
        Math.abs(Number(nearest.getAttribute('cx')) - coordinate.x) ? point : nearest, points[0]);
    }
    // Native touch panning remains enabled; only focus after a valid tap/click.
    svg.addEventListener('mousedown', event => {
      if (!residualHit(event)) return;
      event.preventDefault();
      region.focus({ preventScroll: true });
    });
    svg.addEventListener('click', event => {
      const point = residualHit(event);
      if (!point) return;
      const before = svg.getBoundingClientRect().top;
      selectResidualX(Number(point.dataset.x));
      // Selecting a first observation can reveal controls above the graph.
      // Keep the tapped graph in the same vertical position instead of jumping.
      region.focus({ preventScroll: true });
      const displacement = svg.getBoundingClientRect().top - before;
      if (Math.abs(displacement) > 1) window.scrollBy({ top: displacement, behavior: 'instant' });
    });
  }
  residualPicker.hidden = false;
  choice.addEventListener('change', () => {
    updatePearsonExample();
    syncPearsonTableSelection();
    revealPearsonSelection();
  });
  fitToggle.addEventListener('change', () => {
    syncPearsonTableSelection();
    revealPearsonSelection();
  });
  // Use the SVG coordinates, rather than the viewport or scroll offset,
  // so a tap on either graph works at any size and after horizontal panning.
  // Keep the page and focus where the visitor chose the observation.
  for (const {points} of plots) {
    const svg = points[0].ownerSVGElement;
    svg.classList.add('is-point-picker');
    function selectedIndex(event) {
      if (!fitToggle.checked || event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const transform = svg.getScreenCTM();
      if (!transform) return;
      const position = svg.createSVGPoint();
      position.x = event.clientX;
      position.y = event.clientY;
      const coordinate = position.matrixTransform(transform.inverse());
      if (coordinate.x < 33 || coordinate.x > 253 || coordinate.y < 23 || coordinate.y > 163) return;
      return points.reduce((nearest, point, i) =>
        Math.abs(Number(point.getAttribute('cx')) - coordinate.x) <
        Math.abs(Number(points[nearest].getAttribute('cx')) - coordinate.x) ? i : nearest, 0);
    }
    // Native focus on a tall scrollable region can jump the page on a tap.
    // Prevent only the synthesized mouse focus; do not cancel touch panning.
    svg.addEventListener('mousedown', event => {
      if (selectedIndex(event) === undefined) return;
      event.preventDefault();
      svg.closest('.pearson-plot').focus({ preventScroll: true });
    });
    svg.addEventListener('click', event => {
      const index = selectedIndex(event);
      if (index === undefined) return;
      const x = [...rows.keys()][index];
      if (!rows.has(x)) return;
      choice.value = String(x);
      updatePearsonExample();
      syncPearsonTableSelection();
      revealPearsonSelection();
    });
  }
  document.querySelector('.pearson-tap-hint').hidden = false;
  // Selecting a row is a deliberate navigation to the same simulator.
  // Preserve the header cell's numeric text (including in the CSV).
  tableRows.forEach(row => {
    const headerCell = row.cells[0];
    const x = headerCell.textContent.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pearson-row-choice';
    button.textContent = x;
    button.setAttribute('aria-label', 'Mostrar x = ' + x + ' en las gráficas');
    button.addEventListener('click', () => {
      choice.value = x;
      fitToggle.checked = true;
      updatePearsonExample();
      syncPearsonTableSelection();
      revealPearsonSelection();
      focusPearsonChoice();
    });
    headerCell.replaceChildren(button);
  });
  // Return directly to the data corresponding to the visible prediction.
  tableJump.addEventListener('click', () => {
    const row = tableRows.find(r => Number(r.cells[0].textContent) === Number(choice.value));
    const button = row?.querySelector('.pearson-row-choice');
    if (!button) return;
    pearsonData.open = true;
    button.focus({ preventScroll: true });
    button.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  });
  document.querySelector('.pearson-row-picker-hint').hidden = false;
  updatePearsonExample();
  syncPearsonTableSelection();
  pearsonSimulator.hidden = false;
  guideKey.hidden = false;
  revealPearsonSelection();
  // A narrower layout or enlarged text can hide the selected point without
  // changing its value. Reveal it only when the horizontal geometry changes,
  // not when the visitor pans a chart or the layout merely grows taller.
  const scrollPlots = [...plots, ...residualPlots].map(({ points }) => points[0].closest('.pearson-plot, .residual-plot'));
  const plotWidths = () => scrollPlots.map(plot => plot.clientWidth + ':' + plot.scrollWidth).join('|');
  let previousPlotWidths = plotWidths();
  function onPearsonLayoutChange() {
    const widths = plotWidths();
    if (widths === previousPlotWidths) return;
    previousPlotWidths = widths;
    revealPearsonSelection();
  }
  if ('ResizeObserver' in window) {
    const resizePlots = new ResizeObserver(onPearsonLayoutChange);
    scrollPlots.forEach(plot => {
      resizePlots.observe(plot);
      resizePlots.observe(plot.querySelector('svg'));
    });
  } else {
    window.addEventListener('resize', onPearsonLayoutChange, { passive: true });
  }
}
