'use strict';

document.addEventListener('DOMContentLoaded', function () {
  const list = document.getElementById('roles');
  fetchJSON('experience.json').then(function (data) {
    list.innerHTML = data.roles.map(function (r) {
      const span = duration(r.start, r.end);
      const meta = [formatYM(r.start) + ' – ' + formatYM(r.end)];
      if (span) meta.push(span);
      if (r.type) meta.push(r.type);
      meta.push(r.place);
      return '<li class="role">' +
        '<p class="role-dates">' + meta.map(esc).join(' · ') + '</p>' +
        '<h2>' + esc(r.company) + '</h2>' +
        '<p class="role-title">' + esc(r.title) + '</p>' +
        (r.summary ? '<p class="role-summary">' + esc(r.summary) + '</p>' : '') +
        '<ul>' + r.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
        '<div>' + tags(r.tags) + '</div>' +
      '</li>';
    }).join('');
  }).catch(function (e) { showError(list, e); });
});
