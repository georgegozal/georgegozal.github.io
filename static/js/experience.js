'use strict';

document.addEventListener('DOMContentLoaded', function () {
  const list = document.getElementById('roles');
  fetchJSON('experience.json').then(function (data) {
    list.innerHTML = data.roles.map(function (r) {
      const span = duration(r.start, r.end);
      return '<li class="role">' +
        '<p class="role-dates">' + esc(formatYM(r.start)) + ' – ' + esc(formatYM(r.end)) +
          (span ? ' · ' + esc(span) : '') + ' · ' + esc(r.place) + '</p>' +
        '<h2>' + esc(r.company) + '</h2>' +
        '<p class="role-title">' + esc(r.title) + '</p>' +
        '<ul>' + r.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
        '<div>' + tags(r.tags) + '</div>' +
      '</li>';
    }).join('');
  }).catch(function (e) { showError(list, e); });
});
