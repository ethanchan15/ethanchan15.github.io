# Ethan Chan — portfolio

My personal site: UX case studies, apps, games, and things I've sewn.

Plain HTML, CSS, and a little JavaScript, with no build step, so it runs on GitHub Pages as is.

## Structure

```
index.html            Home: hero, work, the rack, about, contact
work/                 One page per case study
  mtd-connect.html
  meal-planner.html
  thrift-at-the-bins.html
assets/
  css/site.css        All styles (colors and fonts are at the top)
  js/site.js          Hero doodles, rack panels, scroll reveals, video player
  img/                Project images
  video/              Beanie process clips
  doodles/            Hand-drawn SVGs
  ethan-chan-resume.pdf
```

## Run it locally

```bash
python3 -m http.server 8123
```

Then open http://localhost:8123.

## Publish with GitHub Pages

In the repo on GitHub, go to **Settings → Pages**. Set the source to **Deploy from a branch**, choose `main` and `/ (root)`, and save. The site is live at https://ethanchan15.github.io.
