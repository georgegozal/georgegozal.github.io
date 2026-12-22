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

/* One <dialog> per page, filled on demand. */
function setupProjectDialog(projects) {
  let dialog = document.getElementById('project-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'project-dialog';
    dialog.setAttribute('aria-labelledby', 'project-dialog-title');
    document.body.appendChild(dialog);
    dialog.addEventListener('click', function (e) {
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
