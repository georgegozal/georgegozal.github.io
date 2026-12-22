'use strict';

document.addEventListener('DOMContentLoaded', function () {
  const grid = document.getElementById('projects');
  const filters = document.getElementById('filters');

  fetchJSON('projects.json').then(function (data) {
    const labels = {};
    data.categories.forEach(function (c) { labels[c.id] = c.label; });

    /* Featured projects first, then the rest, keeping file order within each. */
    const ordered = data.projects.filter(function (p) { return p.featured; })
      .concat(data.projects.filter(function (p) { return !p.featured; }));
    grid.innerHTML = ordered.map(function (p) { return projectCard(p, labels[p.category]); }).join('');

    const buttons = [{ id: 'all', label: 'All' }].concat(data.categories);
    filters.innerHTML = buttons.map(function (c, i) {
      return '<button type="button" class="filter-btn" data-filter="' + esc(c.id) + '" aria-pressed="' + (i === 0) + '">' +
        esc(c.label) + '</button>';
    }).join('');

    filters.addEventListener('click', function (e) {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      const f = btn.dataset.filter;
      filters.querySelectorAll('.filter-btn').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      grid.querySelectorAll('[data-category]').forEach(function (card) {
        card.hidden = f !== 'all' && card.dataset.category !== f;
      });
    });

    setupProjectDialog(data.projects);
  }).catch(function (e) { showError(grid, e); });
});
