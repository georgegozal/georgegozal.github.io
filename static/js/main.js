/* Shared helpers for every page. All content comes from data/*.json and is
   escaped before it reaches the DOM. */

'use strict';

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Only http(s) links and local paths are allowed into href/src. */
function safeUrl(url) {
  if (!url) return '';
  const s = String(url).trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[\w./-]+$/.test(s) && !s.startsWith('//')) return s;
  return '';
}

async function fetchJSON(name) {
  const res = await fetch('data/' + name, { cache: 'no-cache' });
  if (!res.ok) throw new Error('Could not load ' + name + ' (' + res.status + ')');
  return res.json();
}

function tags(list, cls) {
  return (list || [])
    .map(function (t) { return '<span class="chip ' + (cls || '') + '">' + esc(t) + '</span>'; })
    .join('');
}

function showError(container, err) {
  if (container) container.innerHTML = '<p class="text-danger small">' + esc(err.message) + '</p>';
  console.error(err);
}

/* ---------- Dates ---------- */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseYM(s) {
  const [y, m] = String(s).split('-').map(Number);
  return { y: y, m: m || null };
}

function formatYM(s) {
  if (!s) return 'Present';
  const d = parseYM(s);
  return d.m ? MONTHS[d.m - 1] + ' ' + d.y : String(d.y);
}

function duration(start, end) {
  const a = parseYM(start);
  if (!a.m) return '';
  let b;
  if (end) {
    b = parseYM(end);
  } else {
    const now = new Date();
    b = { y: now.getFullYear(), m: now.getMonth() + 1 };
  }
  const months = (b.y - a.y) * 12 + (b.m - a.m) + 1; /* both ends inclusive */
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [];
  if (y) parts.push(y + (y === 1 ? ' yr' : ' yrs'));
  if (m) parts.push(m + (m === 1 ? ' mo' : ' mos'));
  return parts.join(' ');
}

/* ---------- Projects ---------- */

function projectCover(p) {
  if (p.images && p.images.length) {
    return '<img class="card-cover" loading="lazy" src="static/img/projects/' + esc(p.images[0]) +
      '" alt="Screenshot of ' + esc(p.title) + '">';
  }
  return '<div class="card-cover cover-' + esc(p.category) + '"><span>' + esc(p.title) + '</span></div>';
}

function projectCard(p, categoryLabel) {
  return (
    '<article class="col-md-6 col-lg-4" data-category="' + esc(p.category) + '">' +
      '<button type="button" class="project-card" data-slug="' + esc(p.slug) + '" aria-haspopup="dialog">' +
        projectCover(p) +
        '<span class="project-body">' +
          '<span class="project-kicker">' + esc(categoryLabel || '') + '</span>' +
          '<span class="project-title">' + esc(p.title) + '</span>' +
          '<span class="project-summary">' + esc(p.summary) + '</span>' +
          '<span class="project-tags">' + tags(p.tech) + '</span>' +
        '</span>' +
      '</button>' +
    '</article>'
  );
}

function bulletSection(heading, items) {
  if (!items || !items.length) return '';
  return '<h3>' + esc(heading) + '</h3>' +
    '<ul class="approach">' + items.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>';
}

function projectDetail(p) {
  const imgs = (p.images || []).map(function (src) {
    return '<a href="static/img/projects/' + esc(src) + '" target="_blank" rel="noopener">' +
      '<img loading="lazy" src="static/img/projects/' + esc(src) + '" alt="Screenshot of ' + esc(p.title) + '"></a>';
  }).join('');
  const code = safeUrl(p.code);
  return (
    '<header class="dialog-head">' +
      '<h2 id="project-dialog-title">' + esc(p.title) + '</h2>' +
      '<button type="button" class="btn-close" data-close aria-label="Close"></button>' +
    '</header>' +
    '<p class="lead-sm">' + esc(p.summary) + '</p>' +
    (p.stats && p.stats.length ? '<div class="stats">' + tags(p.stats, 'chip-stat') + '</div>' : '') +
    (imgs ? '<div class="gallery">' + imgs + '</div>' : '') +
    (p.imageNote ? '<p class="small text-muted">' + esc(p.imageNote) + '</p>' : '') +
    bulletSection('What it does', p.features) +
    bulletSection('How it’s built', p.approach) +
    '<div class="project-tags mb-3">' + tags(p.tech) + '</div>' +
    (p.note ? '<p class="small text-muted">' + esc(p.note) + '</p>' : '') +
    '<p class="mb-0">' +
      (code
        ? '<a class="btn btn-dark btn-sm" href="' + esc(code) + '" target="_blank" rel="noopener">View code on GitHub</a>'
        : '<span class="small text-muted">Source code is private — happy to walk through it in an interview.</span>') +
    '</p>'
  );
}

/* Screenshots open on top of the project, with arrows, keys and swipes to go through them.
   They stay normal links, so Ctrl+click still opens one in a new tab. */
function createImageViewer() {
  const viewer = document.createElement('dialog');
  viewer.id = 'image-viewer';
  viewer.setAttribute('aria-label', 'Screenshots');
  viewer.innerHTML =
    '<div class="viewer-stage"><img alt=""></div>' +
    '<span class="viewer-count" aria-live="polite"></span>' +
    '<button type="button" class="viewer-btn viewer-close" data-close aria-label="Close">×</button>' +
    '<button type="button" class="viewer-btn viewer-prev" data-step="-1" aria-label="Previous screenshot">‹</button>' +
    '<button type="button" class="viewer-btn viewer-next" data-step="1" aria-label="Next screenshot">›</button>';
  document.body.appendChild(viewer);
  const img = viewer.querySelector('img');
  const count = viewer.querySelector('.viewer-count');
  let links = [];
  let index = 0;
  let touch = null;

  function at(i) { return links[(i + links.length) % links.length]; }

  function show(i) {
    index = (i + links.length) % links.length;
    img.src = links[index].href;
    img.alt = links[index].querySelector('img').alt + ', ' + (index + 1) + ' of ' + links.length;
    count.textContent = (index + 1) + ' / ' + links.length;
    /* Load the neighbours, so that the next step is instant. */
    [1, -1].forEach(function (step) { new Image().src = at(index + step).href; });
  }

  viewer.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-step]');
    if (btn) show(index + Number(btn.dataset.step));
    else if (e.target !== img) viewer.close();
  });
  viewer.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey || links.length < 2) return;
    const target = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: links.length - 1 }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    show(target);
  });
  /* One finger sideways steps. Two fingers zoom, and a zoomed page is moved, not stepped. */
  viewer.addEventListener('touchstart', function (e) {
    const zoomed = window.visualViewport && window.visualViewport.scale > 1.05;
    touch = e.touches.length === 1 && !zoomed ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  viewer.addEventListener('touchend', function (e) {
    if (!touch || links.length < 2) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
  });
  viewer.addEventListener('close', function () {
    img.removeAttribute('src');
    if (links[index]) links[index].focus();
  });

  return function (link) {
    links = Array.from(link.closest('.gallery').querySelectorAll('a'));
    viewer.classList.toggle('single', links.length < 2);
    show(links.indexOf(link));
    viewer.showModal();
  };
}

/* One <dialog> per page, filled on demand. */
function setupProjectDialog(projects) {
  let dialog = document.getElementById('project-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'project-dialog';
    dialog.setAttribute('aria-labelledby', 'project-dialog-title');
    document.body.appendChild(dialog);
    const viewImage = createImageViewer();
    dialog.addEventListener('click', function (e) {
      const shot = e.target.closest('.gallery a');
      if (shot && !(e.ctrlKey || e.metaKey || e.shiftKey)) {
        e.preventDefault();
        viewImage(shot);
        return;
      }
      if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    });
  }
  const bySlug = {};
  projects.forEach(function (p) { bySlug[p.slug] = p; });

  function open(slug) {
    const p = bySlug[slug];
    if (!p) return;
    dialog.innerHTML = '<div class="dialog-inner">' + projectDetail(p) + '</div>';
    if (!dialog.open) dialog.showModal();
    history.replaceState(null, '', '#' + slug);
  }

  document.addEventListener('click', function (e) {
    const card = e.target.closest('.project-card');
    if (card) open(card.dataset.slug);
  });

  if (location.hash) open(decodeURIComponent(location.hash.slice(1)));
  return open;
}

/* ---------- Layout ---------- */

document.addEventListener('DOMContentLoaded', function () {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const page = document.body.dataset.page;
  document.querySelectorAll('[data-nav]').forEach(function (a) {
    if (a.dataset.nav === page) {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
    }
  });
});
