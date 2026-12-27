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
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        // The statistics lab is reached from Projects and belongs with it in the menu.
        const current = entry.target.id === 'pearson' ? 'proyectos' : entry.target.id;
        navLinks.forEach((link) => {
          const active = link.hash === '#' + current;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    },
    { rootMargin: '-15% 0px -65% 0px', threshold: 0 },
  );
  document.querySelectorAll('main section[id]').forEach((section) => observer.observe(section));
}
const cards = [...document.querySelectorAll('.project-card')];
const filters = [...document.querySelectorAll('.filter')];
// Keep the selected project category in shared links and browser history.

// Preview: a local file can change its hash, but not always its query string.
const localPreview = location.protocol === 'file:';
const projectCount = document.querySelector('.project-count');
const projectGrid = document.querySelector('#project-grid');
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
  return rect.bottom > top && rect.top < bottom && rect.right > left && rect.left < right;
}
let selectedFilter;
let copyRequest = 0;
filterCopy.addEventListener('click', async () => {
  const request = ++copyRequest;
  const url = new URL('https://pagina-web-beta.onrender.com/#proyectos');
  if (selectedFilter !== 'all') url.searchParams.set('filtro', selectedFilter);
  filterCopyStatus.textContent = '';
  try {
    await navigator.clipboard.writeText(url.href);
    if (request !== copyRequest) return;
    if (document.activeElement === filterUrl) filterCopy.focus({ preventScroll: true });
    filterManual.hidden = true;
    filterCopyStatus.textContent = 'Enlace copiado.';
  } catch {
    if (request !== copyRequest) return;
    filterUrl.value = url.href;
    filterManual.hidden = false;
    filterCopyStatus.textContent = 'Copia el enlace manualmente.';
    if (canFocusCopyFallback(filterCopy)) {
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
  return validFilters.has(value) ? value : 'all';
}
function renderProjectFilter(value) {
  if (selectedFilter !== value) {
    selectedFilter = value;
    copyRequest++;
    if (document.activeElement === filterUrl) filterCopy.focus();
    filterManual.hidden = true;
    filterCopyStatus.textContent = '';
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
    return;
  }
  const url = new URL(location.href);
  url.hash = 'proyectos';
  if (value === 'all') url.searchParams.delete('filtro');
  else url.searchParams.set('filtro', value);
  if (url.href !== location.href) history.pushState(null, '', url);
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
let dialogTrigger;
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
  dialogTrigger = trigger;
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
dialogLab.addEventListener('click', (event) => {
  if (event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) return;
  dialog.close();
  document.body.classList.remove('dialog-open');
});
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
    if (destination?.matches('main section[id][tabindex="-1"], #lab-title')) {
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
let emailCopyRequest = 0;
copyButton.hidden = false;
copyButton.addEventListener('click', async () => {
  const request = ++emailCopyRequest;
  const email = contactAddress.textContent.trim();
  copyFeedback.textContent = '';
  try {
    await navigator.clipboard.writeText(email);
    if (request !== emailCopyRequest) return;
    if (copyManual.contains(document.activeElement)) copyButton.focus({ preventScroll: true });
    copyManual.hidden = true;
    copyFeedback.textContent = 'Correo copiado.';
  } catch {
    if (request !== emailCopyRequest) return;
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
  overLimitNote.textContent = state === 'over' ? ' Reduce el mensaje.' : '';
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
messageField.addEventListener('input', updateMessageCount);
window.addEventListener('pageshow', updateMessageCount);
updateMessageCount();
function resetSubmit() {
  submit.disabled = false;
  submit.removeAttribute('aria-busy');
  submit.querySelector('span').textContent = 'Enviar mensaje';
}
// Refresh the current message before validating ALL fields. This also handles
// restored/autofilled text that changes without an input event.
form.addEventListener('submit', (event) => {
  updateMessageCount();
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
    : left + ' y ' + right + ' ya están en orden.';
}

function setupLab() {
  const bars = [...document.querySelectorAll('#bars li')];
  const initial = bars.map(bar => Number(bar.dataset.value));
  const ascending = initial.slice().sort((a, b) => a - b);
  const examples = new Map([['mixed', initial], ['sorted', ascending], ['reverse', ascending.slice().reverse()]]);
  const picker = document.querySelector('#lab-example');
  const speed = document.querySelector('#lab-speed');
  const mode = document.querySelector('#lab-mode');
  const intervals = new Map([['slow', 1500], ['normal', 900], ['fast', 450]]);
  const startTimer = () => setInterval(advance, intervals.get(speed.value) ?? 900);
  const explanation = document.querySelector('#explanation');
  const announcement = document.querySelector('#lab-announcement');
  const announce = message => { announcement.textContent = message; };
  const intro = explanation.textContent;
  const comparisons = document.querySelector('#lab-comparisons');
  const swaps = document.querySelector('#lab-swaps');
  const swapTarget = document.querySelector('#lab-swap-target');
  const passes = document.querySelector('#lab-passes');
  const passTotal = initial.length - 1;
  const run = document.querySelector('#run');
  const runLabel = run.querySelector('.run-label');
  const step = document.querySelector('#step');
  const reset = document.querySelector('#reset');
  const compareMode = document.querySelector('#compare-mode');
  const historyPanel = document.querySelector('.lab-history');
  const historyResults = new Map();
  const historyCells = new Map(['full', 'early'].map(key => [key, document.querySelector('#lab-history-' + key)]));
  function updateHistory() {
    historyPanel.hidden = historyResults.size === 0;
    for (const [key, cell] of historyCells) {
      const result = historyResults.get(key);
      if (!result) {
        cell.textContent = 'Por completar';
        continue;
      }
      const count = document.createElement('strong');
      count.textContent = result.comparisons + ' comparaciones';
      cell.replaceChildren(count, document.createTextNode(result.swaps + (result.swaps === 1 ? ' intercambio' : ' intercambios') + ' · ' + result.passes + (result.passes === 1 ? ' pasada' : ' pasadas')));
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
    let inversions = 0;
    for (let i = 0; i < values.length; i++) {
      for (let j = i + 1; j < values.length; j++) {
        if (values[i] > values[j]) inversions++;
      }
    }
    swapTarget.textContent = ' de ' + inversions;
    state = { values, index: 0, end: values.length - 1, comparisons: 0, swaps: 0,
      passes: 0, swapsAtPassStart: 0, early: mode.value === 'early', stoppedEarly: false };
    pause();
    step.disabled = false;
    compareMode.hidden = true;
    historyResults.delete(mode.value);
    updateHistory();
    document.querySelector('#bars').setAttribute('aria-describedby', 'lab-chart-state');
    paint(null, intro);
  }
  function advance(manual = false) {
    const pair = state.index;
    const previousEnd = state.end;
    const message = bubbleStep(state);
    if (!state.end) {
      pause();
      if (document.activeElement === step) run.focus();
      step.disabled = true;
      compareMode.textContent = state.early ? 'Probar modo Completo' : 'Probar modo Optimizado';
      compareMode.hidden = false;
      historyResults.set(state.early ? 'early' : 'full', { comparisons: state.comparisons, swaps: state.swaps, passes: state.passes });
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
    if (timer === null) return;
    clearInterval(timer);
    timer = startTimer();
  });
  reset.addEventListener('click', () => {
    restart();
    announce('Lista reiniciada. Contadores en cero.');
  });
  picker.addEventListener('change', () => {
    historyResults.clear();
    restart();
    announce('Lista seleccionada: ' + picker.selectedOptions[0].textContent + '. Contadores en cero.');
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
  restart();
  document.querySelector('.controls').hidden = false;
  document.querySelector('.lab-stats').hidden = false;
  document.querySelector('.lab-inversion-note').hidden = false;
  document.querySelector('.lab-key').hidden = false;
  document.querySelector('.lab-example').hidden = false;
  document.querySelector('.lab-speed').hidden = false;
  document.querySelector('.lab-mode').hidden = false;
  document.querySelector('.lab-initial').hidden = false;
}
setupLab();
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
    const rows = [...document.querySelectorAll('#pearson tbody tr')];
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

// Reuse the same clipboard / manual-copy behavior for both Pearson links.
function bindPearsonCopy(button, feedback, addressField, getAddress) {
  const manual = addressField.closest('.project-share-manual');
  let generation = 0;
  const reset = () => {
    generation++;
    if (document.activeElement === addressField) button.focus({ preventScroll: true });
    manual.hidden = true;
    addressField.value = '';
    feedback.textContent = '';
  };
  button.addEventListener('click', async () => {
    const request = ++generation;
    const address = getAddress();
    feedback.textContent = '';
    try {
      await navigator.clipboard.writeText(address);
      if (request !== generation) return;
      if (document.activeElement === addressField) button.focus({ preventScroll: true });
      manual.hidden = true;
      feedback.textContent = 'Enlace copiado.';
    } catch {
      if (request !== generation) return;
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
  const rows = new Map(tableRows.map(row => {
    const [x, a, b] = [...row.cells].map(cell => cell.textContent.trim());
    return [Number(x), [a, b].map(value => Math.round(Number(value.replace(',', '.')) * 100))];
  }));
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
  const guideKey = document.querySelector('.pearson-guide-key');
  const decimal = cents => (cents / 100).toFixed(2).replace('.', ',');
  const signed = cents => (cents < 0 ? '−' : cents > 0 ? '+' : '') + decimal(Math.abs(cents));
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
  function syncPearsonTableSelection() {
    const x = Number(choice.value);
    const selected = fitToggle.checked && rows.has(x);
    syncPearsonGraphDescriptions();
    tableSelection.hidden = !selected;
    tableReturn.hidden = !selected;
    tableSelectionX.textContent = 'x = ' + x;
    tableJumpX.textContent = 'x = ' + x;
    syncPearsonExampleShare();
    tableRows.forEach(row => {
      if (selected && Number(row.cells[0].textContent) === x) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
  }
  function revealPearsonSelection() {
    if (!fitToggle.checked) return;
    for (const {points} of plots) {
      const point = points.find(p => p.classList.contains('pearson-selected-point'));
      const plot = point?.closest('.pearson-plot');
      if (!plot || plot.scrollWidth <= plot.clientWidth) continue;
      const frame = plot.getBoundingClientRect();
      const marker = point.getBoundingClientRect();
      if (marker.left >= frame.left && marker.right <= frame.right) continue;
      const center = (marker.left + marker.right) / 2 - frame.left;
      plot.scrollTo({left: plot.scrollLeft + center - plot.clientWidth / 2, behavior: 'instant'});
    }
  }
  choice.addEventListener('change', () => {
    updatePearsonExample();
    syncPearsonTableSelection();
    revealPearsonSelection();
  });
  fitToggle.addEventListener('change', () => {
    syncPearsonTableSelection();
    revealPearsonSelection();
  });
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
  const scrollPlots = plots.map(({ points }) => points[0].closest('.pearson-plot'));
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
