'use strict';

/* One button that opens a menu: a row per CV, with a download link for each language. */
function cvMenu(cvs) {
  const rows = (cvs || []).map(function (cv) {
    const files = (cv.files || []).map(function (f) {
      const href = safeUrl(f.file);
      if (!href) return '';
      /* The PDFs share a name across languages, so the saved copy gets the language added. */
      const saveAs = href.split('/').pop().replace(/\.pdf$/i, '_' + String(f.lang).toUpperCase() + '.pdf');
      return '<a href="' + esc(href) + '" download="' + esc(saveAs) + '" aria-label="' + esc(cv.label) +
        ' CV, ' + esc(f.label) + '">' + esc(f.label) + '</a>';
    }).join('');
    return files ? '<div class="cv-row"><span>' + esc(cv.label) + '</span>' + files + '</div>' : '';
  }).join('');
  return rows ? '<details class="cv-menu"><summary class="btn btn-primary">Download CV</summary>' +
    '<div class="cv-panel">' + rows + '</div></details>' : '';
}

/* Close the menu after a choice, on a click elsewhere, or with Escape. */
function setupCvMenu() {
  const menu = document.querySelector('.cv-menu');
  if (!menu) return;
  document.addEventListener('click', function (e) {
    if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false;
  });
  menu.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary').focus();
  });
}

function renderHero(profile) {
  document.getElementById('name').textContent = profile.name;
  document.getElementById('headline').textContent = profile.headline;
  document.getElementById('focus').textContent = profile.focus;
  document.getElementById('bio').textContent = profile.bio;
  document.getElementById('location').textContent = profile.location;

  const badge = document.getElementById('availability');
  if (profile.availability && profile.availability.openToWork) {
    badge.textContent = profile.availability.text;
    badge.hidden = false;
  }

  const links = profile.links || {};
  const buttons = [cvMenu(profile.cvs)];
  if (safeUrl(links.linkedin)) {
    buttons.push('<a class="btn btn-outline-light" href="' + esc(safeUrl(links.linkedin)) + '" target="_blank" rel="noopener">LinkedIn</a>');
  }
  if (safeUrl(links.github)) {
    buttons.push('<a class="btn btn-outline-light" href="' + esc(safeUrl(links.github)) + '" target="_blank" rel="noopener">GitHub</a>');
  }
  document.getElementById('hero-actions').innerHTML = buttons.join('');
  setupCvMenu();
}

function renderLanguagesAndCerts(profile) {
  document.getElementById('languages').innerHTML = (profile.languages || []).map(function (l) {
    return '<li><span>' + esc(l.name) + '</span><span class="text-muted">' + esc(l.level) + '</span></li>';
  }).join('');

  document.getElementById('certificates').innerHTML = (profile.certifications || []).map(function (c) {
    const url = safeUrl(c.url);
    const title = url
      ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(c.title) + '</a>'
      : esc(c.title);
    return '<li><span>' + title + ' <span class="text-muted">· ' + esc(c.issuer) + '</span></span>' +
      '<span class="text-muted">' + esc(c.year) + '</span></li>';
  }).join('');
}

function renderContact(profile) {
  const body = document.getElementById('contact-body');
  const id = profile.contact && profile.contact.formspreeId;
  const linkedin = safeUrl(profile.links && profile.links.linkedin);
  const intro = '<p>The quickest way to reach me is a message on <a href="' + esc(linkedin) +
    '" target="_blank" rel="noopener">LinkedIn</a>' + (id ? ', or the form below.' : '.') + '</p>';

  if (!id || !/^[A-Za-z0-9]+$/.test(id)) {
    body.innerHTML = intro;
    return;
  }
  body.innerHTML = intro +
    '<form class="contact-form" action="https://formspree.io/f/' + esc(id) + '" method="POST">' +
      '<div class="row g-3">' +
        '<div class="col-md-6"><label class="form-label" for="cf-name">Name</label>' +
          '<input class="form-control" id="cf-name" name="name" required maxlength="100" autocomplete="name"></div>' +
        '<div class="col-md-6"><label class="form-label" for="cf-email">Your email</label>' +
          '<input class="form-control" id="cf-email" name="email" type="email" required maxlength="200" autocomplete="email"></div>' +
        '<div class="col-12"><label class="form-label" for="cf-message">Message</label>' +
          '<textarea class="form-control" id="cf-message" name="message" rows="5" required maxlength="5000"></textarea></div>' +
        /* Honeypot: bots fill it in, people never see it. */
        '<input type="text" name="_gotcha" class="d-none" tabindex="-1" autocomplete="off">' +
        '<div class="col-12 d-flex align-items-center gap-3 flex-wrap">' +
          '<button class="btn btn-primary" type="submit">Send</button>' +
          '<p class="form-status mb-0" role="status" aria-live="polite"></p>' +
        '</div>' +
      '</div>' +
    '</form>';
  enhanceContactForm(body.querySelector('form'));
}

/* Send in the background so the visitor stays on the page. If anything goes
   wrong, fall back to a normal form post, which always reaches Formspree. */
function enhanceContactForm(form) {
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    button.disabled = true;
    status.className = 'form-status mb-0 text-muted';
    status.textContent = 'Sending…';
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('Formspree answered ' + res.status);
      form.reset();
      status.className = 'form-status mb-0 text-success';
      status.textContent = 'Thanks! Your message was sent — I’ll reply by email.';
      button.disabled = false;
    } catch (err) {
      console.warn('Background send failed, posting the form normally:', err);
      HTMLFormElement.prototype.submit.call(form);
    }
  });
}

function renderSkills(data) {
  document.getElementById('skills').innerHTML = data.groups.map(function (g) {
    return '<div class="col-md-6 col-lg-4"><div class="skill-group"><h3>' + esc(g.name) + '</h3>' +
      '<div>' + tags(g.skills) + '</div></div></div>';
  }).join('');
}

function renderRecentRoles(data) {
  document.getElementById('recent-roles').innerHTML = data.roles.slice(0, 3).map(function (r) {
    return '<div class="col-lg-4"><div class="role-mini">' +
      '<p class="role-dates">' + esc(formatYM(r.start)) + ' – ' + esc(formatYM(r.end)) + '</p>' +
      '<h3>' + esc(r.company) + '</h3>' +
      '<p class="role-title">' + esc(r.title) + '</p>' +
      '<p class="small mb-0">' + esc(r.summary || r.highlights[0]) + '</p>' +
    '</div></div>';
  }).join('');
}

function renderFeatured(data) {
  const labels = {};
  data.categories.forEach(function (c) { labels[c.id] = c.label; });
  const featured = data.projects.filter(function (p) { return p.featured; });
  document.getElementById('featured').innerHTML = featured.map(function (p) {
    return projectCard(p, labels[p.category]);
  }).join('');
  setupProjectDialog(data.projects);
}

document.addEventListener('DOMContentLoaded', function () {
  fetchJSON('profile.json').then(function (profile) {
    renderHero(profile);
    renderLanguagesAndCerts(profile);
    renderContact(profile);
  }).catch(function (e) { showError(document.getElementById('bio'), e); });

  fetchJSON('projects.json').then(renderFeatured)
    .catch(function (e) { showError(document.getElementById('featured'), e); });
  fetchJSON('skills.json').then(renderSkills)
    .catch(function (e) { showError(document.getElementById('skills'), e); });
  fetchJSON('experience.json').then(renderRecentRoles)
    .catch(function (e) { showError(document.getElementById('recent-roles'), e); });
});
