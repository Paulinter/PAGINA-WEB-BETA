/* Progressive enhancement: navigation, project filters, dialogs and contact. */
'use strict';
const header = document.querySelector('.site-header');
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.navlinks');
const navLinks = [...nav.querySelectorAll('a')];
function sizeAnchorOffset() {
  document.documentElement.style.setProperty('--portfolio-header-height', header.offsetHeight + 'px');
}
sizeAnchorOffset();
if ('ResizeObserver' in window) {
  new ResizeObserver(sizeAnchorOffset).observe(header);
} else {
  window.addEventListener('resize', sizeAnchorOffset, { passive: true });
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
mobileQuery.addEventListener('change', closeMenu);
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
        navLinks.forEach((link) => {
          const active = link.hash === '#' + entry.target.id;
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
filters.forEach((button) => button.addEventListener('click', () => {
  const value = button.dataset.filter;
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
}));
window.addEventListener('popstate', () => renderProjectFilter(getProjectFilter()));
renderProjectFilter(getProjectFilter());
document.querySelector('.project-filters').hidden = false;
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
      'Contacto por correo y formulario integrado con FormSubmit.',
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
let dialogTrigger;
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
  dialogTrigger = trigger;
  dialog.showModal();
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
dialog.addEventListener('click', (event) => {
  const rect = dialog.getBoundingClientRect();
  if (
    event.target === dialog &&
    (event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom)
  )
    dialog.close();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  document.body.classList.remove('dialog-open');
  // Native dialog close restores focus. Only fall back if focus was lost.
  if (document.activeElement === document.body || dialog.contains(document.activeElement)) {
    dialogTrigger?.focus();
  }
});
const copyButton = document.querySelector('.copy-email');
const copyFeedback = document.querySelector('.copy-feedback');
const copyManual = document.querySelector('.copy-manual');
const copyValue = document.querySelector('#copy-value');
const contactAddress = document.querySelector('.contact-address');
copyButton.hidden = false;
copyButton.addEventListener('click', async () => {
  const email = contactAddress.textContent.trim();
  copyFeedback.textContent = '';
  try {
    await navigator.clipboard.writeText(email);
    if (copyManual.contains(document.activeElement)) copyButton.focus();
    copyManual.hidden = true;
    copyFeedback.textContent = 'Correo copiado.';
  } catch {
    copyValue.value = email;
    copyManual.hidden = false;
    copyFeedback.textContent = 'La copia automática no está disponible. Copia el correo manualmente.';
    // Do not interrupt a visitor who moved to another field while the clipboard request was pending.
    if (document.activeElement === copyButton || document.activeElement === document.body) {
      copyValue.focus();
      copyValue.select();
    }
  }
});
const form = document.querySelector('.contact-form');
const submit = form.querySelector('[type="submit"]');
function resetSubmit() {
  submit.disabled = false;
  submit.removeAttribute('aria-busy');
  submit.querySelector('span').textContent = 'Enviar mensaje';
}
for (const field of [form.elements.nombre, form.elements.mensaje]) {
  field.addEventListener('input', () => {
    field.setCustomValidity(field.value.trim() ? '' : 'Escribe algo más que espacios.');
  });
}
form.addEventListener('submit', (event) => {
  if (localPreview) {
    event.preventDefault();
    const live = 'https://pagina-web-beta.onrender.com/#contacto';
    if (window.confirm('Esta es una copia local. ¿Quieres abrir el formulario en la página publicada?')) window.open(live, '_blank', 'noopener');
    return;
  }
  // Use the current public host so both GitHub Pages and Render return here.
  if (
    /^https?:$/.test(location.protocol) &&
    !['localhost', '127.0.0.1'].includes(location.hostname)
  ) {
    const returnUrl = new URL(location.pathname, location.origin);
    returnUrl.searchParams.set('enviado', '1');
    returnUrl.hash = 'contacto';
    form.elements._next.value = returnUrl.href;
  }
  submit.disabled = true;
  submit.setAttribute('aria-busy', 'true');
  submit.querySelector('span').textContent = 'Abriendo envío…';
});
window.addEventListener('pageshow', resetSubmit);
const url = new URL(location.href);
if (url.searchParams.get('enviado') === '1') {
  document.querySelector('.form-feedback').textContent =
    'Gracias por escribir. Si el servicio mostró un error, puedes contactarme directamente por correo.';
  url.searchParams.delete('enviado');
  history.replaceState({}, '', url.pathname + url.search + url.hash);
}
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
  const explanation = document.querySelector('#explanation');
  const announcement = document.querySelector('#lab-announcement');
  const announce = message => { announcement.textContent = message; };
  const intro = explanation.textContent;
  const comparisons = document.querySelector('#lab-comparisons');
  const swaps = document.querySelector('#lab-swaps');
  const run = document.querySelector('#run');
  const step = document.querySelector('#step');
  const reset = document.querySelector('#reset');
  let state;
  let timer = null;
  function paint(pair, message) {
    bars.forEach((bar, i) => {
      bar.textContent = state.values[i];
      bar.dataset.value = state.values[i];
      bar.classList.toggle('pair', pair !== null && (i === pair || i === pair + 1));
      bar.classList.toggle('sorted', !state.end || i > state.end);
    });
    comparisons.textContent = String(state.comparisons);
    swaps.textContent = String(state.swaps);
    explanation.textContent = message;
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    run.textContent = !state.end ? 'Repetir' : state.comparisons ? 'Continuar' : 'Iniciar';
  }
  function restart() {
    const values = (examples.get(picker.value) ?? initial).slice();
    state = { values, index: 0, end: values.length - 1, comparisons: 0, swaps: 0 };
    pause();
    step.disabled = false;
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
      paint(null, '¡Lista ordenada! Los valores van de menor a mayor.');
      announce('Lista ordenada. ' + state.comparisons + ' comparaciones y ' + state.swaps + ' intercambios.');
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
      announce('Pausa tras ' + state.comparisons + (state.comparisons === 1 ? ' comparación.' : ' comparaciones.'));
      return;
    }
    if (!state.end) restart();
    announce('Ordenamiento automático en curso.');
    run.textContent = 'Pausar';
    timer = setInterval(advance, 900);
    advance();
  });
  reset.addEventListener('click', () => {
    restart();
    announce('Lista reiniciada. Contadores en cero.');
  });
  picker.addEventListener('change', () => {
    restart();
    announce('Lista seleccionada: ' + picker.selectedOptions[0].textContent + '. Contadores en cero.');
  });
  step.addEventListener('click', () => {
    advance(true);
    pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timer !== null) pause();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && timer !== null) pause();
    }).observe(run.closest('.lab'));
  }
  restart();
  document.querySelector('.controls').hidden = false;
  document.querySelector('.lab-stats').hidden = false;
  document.querySelector('.lab-key').hidden = false;
  document.querySelector('.lab-example').hidden = false;
}
setupLab();
