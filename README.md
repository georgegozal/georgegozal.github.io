# Portfolio

Giorgi Gozalishvili's portfolio: a static site served by GitHub Pages. There is no build step and no backend. All content lives in `data/*.json`; edit a file, push, and the site updates in a minute or two.

## Pages

| Page | File | Content from |
|------|------|--------------|
| Home | `index.html` | `profile.json`, `projects.json` (featured), `skills.json`, `experience.json` (latest three) |
| Projects | `projects.html` | `projects.json` |
| Experience | `experience.html` | `experience.json` |

The words used here (Project, Role, Featured project, Category…) are defined in [`GLOSSARY.md`](GLOSSARY.md).

## Adding a project

1. Save screenshots as JPG, about 1280 px wide, in `static/img/projects/` (e.g. `my-app-1.jpg`).
   Use demo data, never real personal data.
2. Add an entry to `projects` in `data/projects.json`:

```json
{
  "slug": "my-app",
  "title": "My App",
  "category": "web",
  "featured": false,
  "summary": "One sentence: what it is and who it is for.",
  "features": ["What it does, one point per line."],
  "approach": ["How it is built and why, one point per line."],
  "stats": ["Short facts or numbers"],
  "tech": ["Flask", "PostgreSQL"],
  "images": ["my-app-1.jpg"],
  "code": null
}
```

- `category` is one of the `id`s in `categories` at the top of the file.
- `featured: true` puts it on the home page. Keep that to about six.
- `code` is a public GitHub URL, or `null` for a private repo.
- Optional: `imageNote` (caption under screenshots) and `note` (small print at the end).
- Open a project directly with `projects.html#<slug>`.

Only your own work goes in Projects. Work for employers and clients goes in `experience.json`, described by skills and techniques, never with their code, data or screenshots.

## Other content

- **Profile, CV buttons, languages, certificates:** `data/profile.json`.
- **Open-to-work badge:** set `availability.openToWork` to `false` to hide it.
- **CVs:** `static/cv/<language>/` (`en`, `it`), listed under `cvs` in `data/profile.json` with one file per language. These are public copies: the email is fine, but remove the phone number.
- **Skills:** `data/skills.json`.
- **Roles:** `data/experience.json`. Each role has a one-line `summary` and `highlights`; `type` is e.g. `Full-time` or `Internship`. Dates are `YYYY-MM` (or `YYYY`); `"end": null` means the role is current.

## Contact form

The Contact section shows a LinkedIn link. To add a form, create a free form at [formspree.io](https://formspree.io), then put its ID (the part after `/f/`) in `profile.json` → `contact.formspreeId`. Your email address never appears on the page.

## Run it locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening the HTML files directly from disk does not work, because the pages load their JSON with `fetch`.

## Security

- Every page sets a Content Security Policy that only allows the site's own scripts, styles and images, and lets only the contact form talk to Formspree.
- Content from the JSON files is HTML-escaped before it is shown, and links must be `http(s)` or local paths.
- The only email address is the one inside the CV PDFs. No phone number, API key or client code is stored in this repo. Everything here is public.

## Publishing (GitHub Pages)

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, branch **`main`**, folder **`/ (root)`**.
