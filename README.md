# suryamanikumarj.github.io

My personal page: https://suryamanikumarj.github.io

## Files

- `index.html`: the whole page (HTML + CSS, no JavaScript, no build step)
- `img/`: pictures used on the page
- `cv.pdf`: add your CV here (a version without address and phone number)
- `img/photo.jpg`: optional photo; then replace `SJ` in `index.html` with `<img src="img/photo.jpg" alt="">`

## Publish

1. Create a **public** repository on GitHub named exactly `suryamanikumarj.github.io`.
2. Upload the files of this folder (Add file → Upload files) or push them with git.
3. Settings → Pages → Source: "Deploy from a branch", Branch: `main`, folder `/ (root)`.
4. After 1–2 minutes the page is live at https://suryamanikumarj.github.io

To change text, edit `index.html` directly on GitHub (pencil icon) and commit.

## Preview before going live

`preview/index.html` is a test copy of the page, served at
https://suryamanikumarj.github.io/preview/ with a yellow "Preview" bar and
hidden from search engines. Changes go there first; once they look right,
they are copied to the main `index.html`.

## Automatic project list

`.github/workflows/update-projects.yml` runs every 6 hours (and by hand under
Actions → update projects → Run workflow). It reads my public repositories with
`scripts/github_projects.py` and writes `data/projects.json`. The "More on GitHub"
box shows every repository that is not already featured on the page.
New repositories appear automatically; add the topic `hide` to keep one off the list.
