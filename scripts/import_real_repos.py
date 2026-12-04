#!/usr/bin/env python3
"""Mirror the two public GitHub repositories into local assets and mock data.

The prototype has no backend, so real repository content is mirrored:
- the repository tree/assets are copied under public/repos/<slug>/
- metadata, commits and text file contents are written to src/mock/realRepos.json

GitHub's REST API is used for the metadata; its public endpoints need no token.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "real-repos"
META = DATA / "meta"
PUBLIC = ROOT / "public"
OUT = ROOT / "src" / "mock" / "realRepos.json"
API = "https://api.github.com"

REPOS = [
    {
        "id": "r8",
        "publisherId": "u16",
        "owner": "itsMelo",
        "repo": "dan-koe-notes-zh",
        "topics": ["Writing", "Creativity", "DanKoe"],
        "category": "Writing",
        "cardStyle": "text",
        "featured": "true",
        "avatarFile": "itsmelo.png",
        "bio": "Maintains the Chinese notes and translations of DanKoe's essays.",
    },
    {
        "id": "r9",
        "publisherId": "u17",
        "owner": "liu-ziting",
        "repo": "what-to-eat",
        "topics": ["AI", "Cooking", "Vibe Coding"],
        "category": "Engineering",
        "cardStyle": "code",
        "featured": "true",
        "avatarFile": "liuziting.png",
        "bio": "Builds small AI products. Author of What to Eat.",
    },
]

TEXT_EXT = {
    ".md", ".mdx", ".txt", ".json", ".json5", ".js", ".mjs", ".cjs", ".ts", ".tsx",
    ".jsx", ".vue", ".css", ".scss", ".sass", ".less", ".html", ".yml", ".yaml",
    ".toml", ".sh", ".bash", ".py", ".go", ".rs", ".java", ".kt", ".swift", ".sql",
    ".svg", ".env", ".example", ".gitignore", ".nvmrc", ".editorconfig", ".lock",
}
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".bmp", ".avif"}


def api(path: str, cache_name: str | None = None):
    if cache_name:
        cache = META / cache_name
        if cache.exists():
            return json.loads(cache.read_text())
    req = urllib.request.Request(API + path, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "xinyuji-real-repo-importer",
        "X-GitHub-Api-Version": "2022-11-28",
    })
    with urllib.request.urlopen(req, timeout=45) as response:
        payload = json.loads(response.read())
    if cache_name:
        META.mkdir(parents=True, exist_ok=True)
        (META / cache_name).write_text(json.dumps(payload, ensure_ascii=False, indent=2))
    return payload


def download(url: str, target: Path):
    target.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "xinyuji-real-repo-importer"})
    with urllib.request.urlopen(req, timeout=60) as response:
        target.write_bytes(response.read())


def encode_path(path: str) -> str:
    return "/".join(urllib.parse.quote(part) for part in path.split("/"))


def rewrite_readme_images(markdown: str, repo_dir: Path, slug: str) -> str:
    def resolve(url: str) -> str | None:
        if re.match(r"^(https?:|data:|#)", url, re.I):
            return None
        clean = url.split("#", 1)[0].split("?", 1)[0]
        if clean.startswith("./"):
            clean = clean[2:]
        if not clean or not (repo_dir / clean).is_file():
            return None
        return f"/repos/{slug}/{encode_path(clean)}"

    def md_image(match: re.Match[str]) -> str:
        alt, url = match.group(1), match.group(2)
        local = resolve(url)
        return f"![{alt}]({local})" if local else match.group(0)

    def html_image(match: re.Match[str]) -> str:
        whole, url = match.group(0), match.group(1)
        local = resolve(url)
        return whole.replace(url, local) if local else whole

    markdown = re.sub(r"!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+[\"'][^\"']*[\"'])?\s*\)", md_image, markdown)
    markdown = re.sub(r"<img[^>]+src=[\"']([^\"']+)[\"'][^>]*>", html_image, markdown, flags=re.I)
    return markdown


def iso(value: str) -> str:
    return value


def main():
    DATA.mkdir(parents=True, exist_ok=True)
    META.mkdir(parents=True, exist_ok=True)
    (PUBLIC / "repos").mkdir(parents=True, exist_ok=True)
    (PUBLIC / "repos" / "real-covers").mkdir(parents=True, exist_ok=True)
    (PUBLIC / "avatars").mkdir(parents=True, exist_ok=True)

    users, publishers, repositories, branches, commits, files, policies = [], [], [], [], [], [], []

    for config in REPOS:
        slug = config["repo"]
        owner = config["owner"]
        repo_dir = DATA / slug
        if not repo_dir.exists():
            raise SystemExit(f"missing local mirror: {repo_dir}")

        repo = api(f"/repos/{owner}/{slug}", f"{slug}-repo.json")
        user = api(f"/users/{owner}", f"{slug}-user.json")
        commit_list = api(f"/repos/{owner}/{slug}/commits?per_page=15", f"{slug}-commits.json")

        # Copy the complete checkout so relative README assets and image files resolve locally.
        public_repo = PUBLIC / "repos" / slug
        if public_repo.exists():
            shutil.rmtree(public_repo)
        shutil.copytree(repo_dir, public_repo, ignore=shutil.ignore_patterns(".git", ".DS_Store", "__pycache__"))

        avatar_target = PUBLIC / "avatars" / config["avatarFile"]
        download(user.get("avatar_url") or f"https://github.com/{owner}.png", avatar_target)
        cover_target = PUBLIC / "repos" / "real-covers" / f"{slug}.png"
        try:
            download(f"https://opengraph.githubassets.com/1/{owner}/{slug}", cover_target)
        except Exception:
            cover_target = Path("/covers/code.svg")

        readme_path = None
        for candidate in repo_dir.iterdir():
            if candidate.is_file() and candidate.name.lower() == "readme.md":
                readme_path = candidate
                break
        readme = rewrite_readme_images(readme_path.read_text(encoding="utf-8", errors="replace"), repo_dir, slug) if readme_path else repo.get("description") or ""

        # Commit details give us real changed-file lists.
        detailed = []
        for commit in commit_list:
            sha = commit["sha"]
            try:
                detailed.append(api(f"/repos/{owner}/{slug}/commits/{sha}", f"{slug}-commit-{sha[:10]}.json"))
            except Exception:
                detailed.append(commit)
        detailed.sort(key=lambda item: item.get("commit", {}).get("author", {}).get("date", ""), reverse=True)

        branch_name = repo.get("default_branch") or "main"
        branch_id = f"b-{config['id']}-{branch_name}"
        policy_id = f"policy-{config['id']}"
        latest_sha = (detailed[0].get("sha") if detailed else "") or (commit_list[0]["sha"] if commit_list else "")
        latest_sha_short = latest_sha[:7]
        latest_date = (detailed[0].get("commit", {}).get("author", {}).get("date") if detailed else None) or repo.get("pushed_at") or datetime.now(timezone.utc).isoformat()
        latest_message = ((detailed[0].get("commit", {}).get("message") if detailed else None) or "Initial import").split("\n")[0]

        commit_ids = []
        for index, item in enumerate(detailed):
            sha = item.get("sha", latest_sha)
            msg = (item.get("commit", {}).get("message") or "Update repository content").strip()
            first, _, body = msg.partition("\n")
            stats = item.get("stats") or {}
            changed = [entry.get("filename") for entry in item.get("files", []) if entry.get("filename")]
            commit = {
                "id": f"c-{config['id']}-{sha[:10]}",
                "hash": sha,
                "shortHash": sha[:7],
                "message": first,
                "body": body.strip() or None,
                "authorId": config["publisherId"],
                "branchId": branch_id,
                "repositoryId": config["id"],
                "committedAt": item.get("commit", {}).get("author", {}).get("date") or latest_date,
                "additions": stats.get("additions", 0),
                "deletions": stats.get("deletions", 0),
                "changedFiles": changed,
                "version": f"v1.0.{len(detailed) - index}",
            }
            commits.append(commit)
            commit_ids.append((commit["id"], commit["committedAt"], changed, sha))

        branch = {
            "id": branch_id,
            "name": branch_name,
            "isDefault": True,
            "latestCommit": f"c-{config['id']}-{latest_sha[:10]}",
            "updatedAt": latest_date,
            "accessPolicyId": policy_id,
            "repositoryId": config["id"],
        }
        branches.append(branch)

        # Walk the checkout, adding directories and files in a stable order.
        all_paths = []
        for root, dirs, names in os.walk(repo_dir):
            dirs[:] = sorted(d for d in dirs if d not in {".git", "__pycache__"})
            for name in sorted(names):
                if name in {".DS_Store"}:
                    continue
                full = Path(root) / name
                rel = full.relative_to(repo_dir).as_posix()
                all_paths.append(rel)
        all_paths.sort()

        directories = set()
        for rel in all_paths:
            parent = Path(rel).parent.as_posix()
            while parent and parent != ".":
                directories.add(parent)
                parent = Path(parent).parent.as_posix()

        for index, directory in enumerate(sorted(directories)):
            files.append({
                "id": f"d-{config['id']}-{index}-{re.sub(r'[^a-zA-Z0-9]', '-', directory)}",
                "repositoryId": config["id"],
                "path": directory,
                "name": directory.split("/")[-1],
                "type": "directory",
                "content": "",
                "size": 0,
                "updatedAt": latest_date,
                "lastCommitId": f"c-{config['id']}-{latest_sha[:10]}",
                "accessLevel": "free",
                "branchId": branch_id,
            })

        latest_commit_id = f"c-{config['id']}-{latest_sha[:10]}"
        for index, rel in enumerate(all_paths):
            full = repo_dir / rel
            size = full.stat().st_size
            ext = full.suffix.lower()
            media = "text"
            raw_url = f"/repos/{slug}/{encode_path(rel)}"
            if ext in IMAGE_EXT:
                media = "image"
                content = ""
            else:
                raw = full.read_bytes()
                if b"\x00" in raw[:8192]:
                    media = "binary"
                    content = ""
                else:
                    try:
                        content = raw.decode("utf-8")
                    except UnicodeDecodeError:
                        media = "binary"
                        content = ""
            if rel.lower() == "readme.md":
                content = readme
            commit_id = latest_commit_id
            for cid, _, changed, _ in commit_ids:
                if rel in changed:
                    commit_id = cid
                    break
            files.append({
                "id": f"f-{config['id']}-{index}-{re.sub(r'[^a-zA-Z0-9]', '-', rel)[:72]}",
                "repositoryId": config["id"],
                "path": rel,
                "name": full.name,
                "type": "file",
                "content": content,
                "size": size,
                "updatedAt": latest_date,
                "lastCommitId": commit_id,
                "accessLevel": "free",
                "branchId": branch_id,
                "mediaType": media,
                "rawUrl": raw_url,
            })

        stars = int(repo.get("stargazers_count") or 0)
        repository = {
            "id": config["id"],
            "name": slug,
            "fullName": f"{owner}/{slug}",
            "slug": slug,
            "description": repo.get("description") or "",
            "readme": readme,
            "coverImage": f"/repos/real-covers/{slug}.png" if cover_target.suffix == ".png" else "/covers/code.svg",
            "avatar": f"/avatars/{config['avatarFile']}",
            "publisherId": config["publisherId"],
            "category": config["category"],
            "topics": config["topics"],
            "visibility": "public",
            "accessModel": "free",
            "defaultBranch": branch_name,
            "branches": [branch_id],
            "latestCommit": {
                "hash": latest_sha,
                "shortHash": latest_sha_short,
                "message": latest_message,
                "authorId": config["publisherId"],
                "committedAt": latest_date,
            },
            "commitCount": len(detailed),
            "fileCount": len(all_paths),
            "subscriberCount": 0,
            "monthlyPrice": 0,
            "yearlyPrice": 0,
            "currency": "CNY",
            "createdAt": repo.get("created_at") or latest_date,
            "updatedAt": repo.get("pushed_at") or latest_date,
            "publishedAt": repo.get("created_at") or latest_date,
            "license": (repo.get("license") or {}).get("spdx_id") or "No license",
            "stats": {
                "views": stars * 8 + 120,
                "readers": stars,
                "completionRate": 0.82 if slug == "dan-koe-notes-zh" else 0.76,
                "weeklyReads": [max(1, stars // 10 + offset) for offset in (2, 4, 3, 6, 5, 8, 7)],
            },
            "status": "published",
            "cardStyle": config["cardStyle"],
            "featured": True,
        }
        repositories.append(repository)

        policies.append({
            "id": policy_id,
            "repositoryId": config["id"],
            "accessModel": "free",
            "readmeFree": True,
            "freeAccessMode": "date",
            "freeAccessDate": None,
            "freeAccessCommitId": None,
            "createdAt": repository["createdAt"],
            "updatedAt": repository["updatedAt"],
        })

        user_name = user.get("name") or owner
        username = user.get("login") or owner
        users.append({
            "id": config["publisherId"],
            "name": user_name,
            "username": username,
            "avatar": f"/avatars/{config['avatarFile']}",
            "bio": config["bio"],
            "website": user.get("blog") or f"https://github.com/{owner}",
            "location": user.get("location") or "",
            "joinedAt": user.get("created_at") or latest_date,
            "role": "publisher",
        })
        publishers.append({
            "userId": config["publisherId"],
            "repositoryCount": 1,
            "subscriberCount": 0,
            "totalReads": stars,
            "followers": int(user.get("followers") or 0),
            "monthlyRevenue": 0,
            "totalEarnings": 0,
        })

    payload = {
        "users": users,
        "publisherStats": publishers,
        "repositories": repositories,
        "branches": branches,
        "commits": commits,
        "files": files,
        "accessPolicies": policies,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2))
    print(f"wrote {OUT} ({OUT.stat().st_size / 1024:.0f} KB)")
    print(f"repos={len(repositories)} files={len(files)} commits={len(commits)}")


if __name__ == "__main__":
    main()
