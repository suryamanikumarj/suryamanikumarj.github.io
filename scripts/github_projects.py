"""Collect my public GitHub repositories and write them where they are shown.

    python scripts/github_projects.py json   data/projects.json   # for the website
    python scripts/github_projects.py readme README.md            # for the GitHub profile

Runs in GitHub Actions every few hours. A repository is included when it is
public, not a fork and not archived. Add the topic `hide` to a repository to
keep it off the list. The repository description becomes the text, so give
every new repository a one-sentence description.
"""
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone

USER = "suryamanikumarj"
SKIP = {USER, f"{USER}.github.io"}          # the profile and website repos themselves
NEW_DAYS = 30                                # "new" label for this many days
START, END = "<!-- projects:start -->", "<!-- projects:end -->"


def api(path):
    req = urllib.request.Request(f"https://api.github.com{path}",
                                 headers={"Accept": "application/vnd.github+json",
                                          "User-Agent": f"{USER}-portfolio"})
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def tests_status(repo):
    """'passing', 'failing' or None: the latest finished CI run on the default branch."""
    try:
        runs = api(f"/repos/{repo['full_name']}/actions/runs"
                   f"?branch={repo['default_branch']}&per_page=20")["workflow_runs"]
    except Exception:
        return None
    for run in runs:
        if run["name"].startswith("pages") or run["status"] != "completed":
            continue
        return "passing" if run["conclusion"] == "success" else "failing"
    return None


def collect():
    now = datetime.now(timezone.utc)
    repos = api(f"/users/{USER}/repos?type=owner&sort=pushed&per_page=100")
    projects = []
    for r in repos:
        if r["fork"] or r["archived"] or r["private"] or r["name"] in SKIP:
            continue
        if "hide" in r.get("topics", []):
            continue
        created = datetime.fromisoformat(r["created_at"].replace("Z", "+00:00"))
        projects.append({
            "name": r["name"],
            "title": r["name"].replace("-", " ").replace("_", " "),
            "description": r["description"] or "",
            "url": r["html_url"],
            "homepage": r["homepage"] or "",
            "language": r["language"] or "",
            "topics": r.get("topics", []),
            "stars": r["stargazers_count"],
            "created": r["created_at"][:10],
            "updated": r["pushed_at"][:10],
            "new": (now - created).days <= NEW_DAYS,
            "tests": tests_status(r),
        })
    return {"user": USER, "generated": now.strftime("%Y-%m-%d %H:%M UTC"), "projects": projects}


def readme_block(data):
    rows = ["| Project | What it is | Language | Tests | Last update |",
            "|---|---|---|---|---|"]
    for p in data["projects"]:
        name = f"[{p['title']}]({p['url']})" + (" 🆕" if p["new"] else "")
        tests = {"passing": "✅ passing", "failing": "❌ failing"}.get(p["tests"], "–")
        desc = p["description"].replace("|", "/") or "–"
        rows.append(f"| {name} | {desc} | {p['language'] or '–'} | {tests} | {p['updated']} |")
    rows.append("")
    rows.append(f"<sub>This list updates itself from my repositories ({data['generated']}).</sub>")
    return "\n".join(rows)


def main(mode, path):
    data = collect()
    if mode == "json":
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        old = open(path).read() if os.path.exists(path) else ""
        new = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
        # don't commit a new file only because the timestamp changed
        strip = lambda s: re.sub(r'"generated": "[^"]*"', "", s)  # noqa: E731
        if strip(old) != strip(new):
            open(path, "w").write(new)
    elif mode == "readme":
        text = open(path).read()
        if START not in text or END not in text:
            sys.exit(f"{path} needs the markers {START} and {END}")
        head, rest = text.split(START, 1)
        _, tail = rest.split(END, 1)
        old_block = rest.split(END, 1)[0]
        block = readme_block(data)
        if re.sub(r"<sub>.*</sub>", "", old_block).strip() != re.sub(r"<sub>.*</sub>", "", block).strip():
            open(path, "w").write(f"{head}{START}\n{block}\n{END}{tail}")
    else:
        sys.exit("mode must be json or readme")
    print(f"{len(data['projects'])} projects: " + ", ".join(p["name"] for p in data["projects"]))


if __name__ == "__main__":
    main(*sys.argv[1:3])
