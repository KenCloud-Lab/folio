#!/usr/bin/env python3
"""Build a real-only repository catalogue from GitHub.

Mirrors every requested public repository as a partial clone (trees and commit
metadata only), then writes metadata + READMEs + file trees to
src/mock/realCatalog.json. File bodies other than the README are lazy-loaded
from raw.githubusercontent.com by the reader; cover/avatar images are downloaded
locally. No fake repositories are written.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "real-repos2"
META = ROOT / "data" / "real-repos" / "meta2" / "repos.json"
PUBLIC = ROOT / "public"
OUT = ROOT / "src" / "mock" / "realCatalog.json"
MAX_FILES = 220
MAX_README = 160_000

# canonical, slug, display name, category, topics, card style
CATALOG = [
    ("EbookFoundation/free-programming-books", "free-programming-books", "free-programming-books", "Books", ["Books", "Learning", "Programming"], "text"),
    ("jwasham/coding-interview-university", "coding-interview-university", "coding-interview-university", "Learning", ["Computer Science", "Interview", "Learning"], "text"),
    ("donnemartin/system-design-primer", "system-design-primer", "system-design-primer", "Systems", ["System Design", "Architecture", "Interview"], "text"),
    ("sindresorhus/awesome", "awesome", "awesome", "Resources", ["Awesome", "Resources", "Open Source"], "text"),
    ("public-apis/public-apis", "public-apis", "public-apis", "Resources", ["APIs", "Resources", "Open Source"], "data"),
    ("nilbuild/developer-roadmap", "developer-roadmap", "developer-roadmap", "Career", ["Career", "Learning", "Roadmap"], "text"),
    ("codecrafters-io/build-your-own-x", "build-your-own-x", "build-your-own-x", "Learning", ["Learning", "Engineering", "Tutorials"], "code"),
    ("996icu/996.ICU", "996.ICU", "996.ICU", "Culture", ["Culture", "Open Source", "Work"], "text"),
    ("kelseyhightower/nocode", "nocode", "nocode", "Culture", ["Humor", "Engineering"], "code"),
    ("chinese-poetry/chinese-poetry", "chinese-poetry", "chinese-poetry", "Culture", ["Poetry", "Chinese", "Data"], "data"),
    ("Anduin2017/HowToCook", "HowToCook", "HowToCook", "Cooking", ["Cooking", "Chinese", "Guides"], "text"),
    ("trimstray/the-book-of-secret-knowledge", "the-book-of-secret-knowledge", "the-book-of-secret-knowledge", "Systems", ["CLI", "Security", "Systems"], "text"),
    ("mtdvio/every-programmer-should-know", "every-programmer-should-know", "every-programmer-should-know", "Career", ["Career", "Fundamentals", "Interview"], "text"),
    ("ruanyf/document-style-guide", "document-style-guide", "document-style-guide", "Writing", ["Writing", "Chinese", "Documentation"], "text"),
    ("jlevy/the-art-of-command-line", "the-art-of-command-line", "the-art-of-command-line", "Systems", ["CLI", "Linux", "Productivity"], "text"),
    ("ChHsiching/GitHub-Chinese-Top-Charts", "GitHub-Chinese-Top-Charts", "GitHub-Chinese-Top-Charts", "Open Source", ["Open Source", "Data", "Chinese"], "data"),
    ("papers-we-love/papers-we-love", "papers-we-love", "papers-we-love", "Research", ["Research", "Computer Science", "Papers"], "text"),
    ("practical-tutorials/project-based-learning", "project-based-learning", "project-based-learning", "Learning", ["Learning", "Tutorials", "Projects"], "text"),
    ("ripienaar/free-for-dev", "free-for-dev", "free-for-dev", "Resources", ["DevOps", "Resources", "Cloud"], "data"),
    ("CyC2018/CS-Notes", "CS-Notes", "CS-Notes", "Learning", ["Computer Science", "Interview", "Chinese"], "text"),
    ("Snailclimb/JavaGuide", "JavaGuide", "JavaGuide", "Engineering", ["Java", "Backend", "Interview"], "text"),
    ("ruanyf/weekly", "weekly", "weekly", "News", ["News", "Technology", "Chinese"], "text"),
    ("f/prompts.chat", "awesome-chatgpt-prompts", "awesome-chatgpt-prompts", "AI", ["AI", "Prompting", "ChatGPT"], "text"),
    ("VoltAgent/awesome-design-md", "awesome-design-md", "awesome-design-md", "Design", ["Design", "AI", "Reference"], "text"),
    ("multica-ai/andrej-karpathy-skills", "andrej-karpathy-skills", "andrej-karpathy-skills", "AI", ["AI", "Agents", "Prompting"], "text"),
    ("dair-ai/Prompt-Engineering-Guide", "Prompt-Engineering-Guide", "Prompt-Engineering-Guide", "AI", ["AI", "Prompting", "Research"], "text"),
    ("remoteintech/remote-jobs", "remote-jobs", "remote-jobs", "Career", ["Remote", "Career", "Jobs"], "data"),
    ("MisterBooo/LeetCodeAnimation", "LeetCodeAnimation", "LeetCodeAnimation", "Algorithms", ["Algorithms", "Interview", "Animation"], "code"),
    ("getify/You-Dont-Know-JS", "You-Dont-Know-JS", "You-Dont-Know-JS", "Books", ["JavaScript", "Books", "Programming"], "text"),
    ("h5bp/Front-end-Developer-Interview-Questions", "Front-end-Developer-Interview-Questions", "Front-end-Developer-Interview-Questions", "Interview", ["Frontend", "Interview", "Web"], "text"),
    ("tldr-pages/tldr", "tldr", "tldr", "Systems", ["CLI", "Documentation", "Linux"], "text"),
    ("jaywcjlove/linux-command", "linux-command", "linux-command", "Systems", ["Linux", "CLI", "Chinese"], "text"),
    ("dwmkerr/hacker-laws", "hacker-laws", "hacker-laws", "Culture", ["Engineering", "Culture", "Principles"], "text"),
    ("rikai/OpenYourMouth", "OpenYourMouth", "OpenYourMouth", "Cooking", ["Cooking", "Recipes", "Community"], "text"),
    ("diegoleme/awesome-open-source-alternatives", "awesome-open-source-alternatives", "awesome-open-source-alternatives", "Resources", ["Open Source", "Tools", "Resources"], "text"),
    ("szabgab/awesome-for-non-programmers", "awesome-for-non-programmers", "awesome-for-non-programmers", "Open Source", ["Open Source", "Community", "Learning"], "text"),
    ("EvanLi/Github-Ranking", "Github-Ranking", "Github-Ranking", "Open Source", ["Open Source", "Data", "Ranking"], "data"),
    ("itsMelo/dan-koe-notes-zh", "dan-koe-notes-zh", "dan-koe-notes-zh", "Writing", ["Writing", "Creativity", "DanKoe"], "text"),
    ("liu-ziting/what-to-eat", "what-to-eat", "what-to-eat", "Engineering", ["AI", "Cooking", "Vibe Coding"], "code"),
]

TEXT_EXT = {".md", ".mdx", ".txt", ".json", ".json5", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".vue", ".css", ".scss", ".sass", ".less", ".html", ".yml", ".yaml", ".toml", ".sh", ".bash", ".py", ".go", ".rs", ".java", ".kt", ".swift", ".sql", ".rb", ".php", ".c", ".h", ".cpp", ".hpp", ".cs", ".r", ".pl", ".lua", ".svg", ".gitignore", ".nvmrc", ".editorconfig", ".env", ".example", ".lock"}
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".bmp", ".avif", ".tiff"}
BINARY_EXT = {".pdf", ".zip", ".gz", ".tgz", ".tar", ".rar", ".7z", ".woff", ".woff2", ".ttf", ".otf", ".eot", ".mp4", ".webm", ".mov", ".mp3", ".wav", ".ogg", ".jar", ".war", ".class", ".exe", ".dll", ".so", ".dylib", ".bin", ".ppt", ".pptx", ".doc", ".docx", ".xls", ".xlsx", ".psd", ".ai", ".sketch", ".fig"}


def run(args: list[str], cwd: Path | None = None, timeout: int = 120) -> str:
    result = subprocess.run(args, cwd=cwd, capture_output=True, text=True, timeout=timeout)
    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip()[:300] or "command failed")
    return result.stdout


def download(url: str, target: Path, timeout: int = 45) -> bool:
    try:
        target.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(url, headers={"User-Agent": "xinyuji-catalog"})
        with urllib.request.urlopen(req, timeout=timeout) as response:
            target.write_bytes(response.read())
        return True
    except Exception:
        return False


def encode(path: str) -> str:
    return "/".join(urllib.parse.quote(part) for part in path.split("/"))


def raw_url(owner: str, repo: str, branch: str, path: str) -> str:
    return f"https://raw.githubusercontent.com/{owner}/{repo}/{urllib.parse.quote(branch)}/{encode(path)}"


def rewrite_readme(markdown: str, owner: str, repo: str, branch: str) -> str:
    def repl(match: re.Match[str]) -> str:
        alt, url = match.group(1), match.group(2)
        if re.match(r"^(https?:|data:|#|mailto:)", url, re.I):
            return match.group(0)
        clean = url.split("#", 1)[0].split("?", 1)[0].lstrip("./")
        return f"![{alt}]({raw_url(owner, repo, branch, clean)})"
    markdown = re.sub(r"!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+[\"'][^\"']*[\"'])?\s*\)", repl, markdown)
    return markdown[:MAX_README]


def main():
    DATA.mkdir(parents=True, exist_ok=True)
    PUBLIC.joinpath("repos/real-covers").mkdir(parents=True, exist_ok=True)
    PUBLIC.joinpath("avatars").mkdir(parents=True, exist_ok=True)
    metadata = json.loads(META.read_text()) if META.exists() else {}
    meta_index = {**metadata, **{value.get('full_name'): value for value in metadata.values() if value.get('full_name')}}

    users = []
    publishers = []
    repositories = []
    branches = []
    commits = []
    files = []
    policies = []
    owner_users: dict[str, str] = {}

    for index, (full, slug, name, category, topics, card_style) in enumerate(CATALOG, start=1):
        owner, repo = full.split("/", 1)
        meta = meta_index.get(full) or meta_index.get(f"{owner}/{repo}")
        if not meta:
            try:
                req = urllib.request.Request(
                    f"https://api.github.com/repos/{full}",
                    headers={"User-Agent": "xinyuji-catalog", "Accept": "application/vnd.github+json"},
                )
                with urllib.request.urlopen(req, timeout=30) as response:
                    meta = json.load(response)
                meta_index[full] = meta
            except Exception as error:
                raise SystemExit(f"missing metadata for {full}: {error}")
        branch = meta.get("default_branch") or "main"
        repo_dir = DATA / slug
        if not repo_dir.exists():
            print(f"clone {full}")
            clone_url = f"https://github.com/{full}.git"
            try:
                run(["git", "clone", "--depth", "5", "--filter=blob:none", "--no-checkout", clone_url, str(repo_dir)], timeout=240)
            except Exception as error:
                print(f"  partial clone failed ({error}); retrying shallow")
                shutil.rmtree(repo_dir, ignore_errors=True)
                run(["git", "clone", "--depth", "1", "--filter=blob:none", "--no-checkout", clone_url, str(repo_dir)], timeout=240)
        tree_paths = run(["git", "ls-tree", "-r", "--name-only", "HEAD"], cwd=repo_dir, timeout=120).splitlines()
        tree_paths = sorted({path for path in tree_paths if path and not path.startswith(".git/")})
        readme_path = next((path for path in tree_paths if re.fullmatch(r"(?i)readme(\.md|\.rst|\.txt)?", path)), None)
        if not readme_path:
            readme_path = next((path for path in tree_paths if re.search(r"(^|/)readme(\.md)?$", path, re.I)), None)
        selected = tree_paths
        if len(selected) > MAX_FILES:
            priority = [p for p in selected if p == readme_path or p.lower().endswith(".md") or "/" not in p]
            rest = [p for p in selected if p not in priority]
            selected = (priority + rest)[:MAX_FILES]
            if readme_path and readme_path not in selected:
                selected.append(readme_path)
        readme = ""
        if readme_path:
            try:
                readme = run(["git", "show", f"HEAD:{readme_path}"], cwd=repo_dir, timeout=45)
            except Exception:
                readme = ""
            readme = rewrite_readme(readme, owner, repo, branch)

        log_format = "%H%x1f%an%x1f%aI%x1f%s%x1f%b%x1e"
        log = run(["git", "log", "-n", "5", f"--pretty=format:{log_format}"], cwd=repo_dir, timeout=60)
        parsed_commits = []
        for record in [r for r in log.split("\x1e") if r.strip()]:
            parts = record.split("\x1f")
            if len(parts) < 4:
                continue
            sha, author, date, subject = parts[0], parts[1], parts[2], parts[3]
            body = parts[4].strip() if len(parts) > 4 else ""
            changed = []
            try:
                changed = run(["git", "diff-tree", "--no-commit-id", "--name-only", "-r", "--root", sha], cwd=repo_dir, timeout=30).splitlines()[:20]
            except Exception:
                pass
            parsed_commits.append({"sha": sha, "author": author, "date": date, "subject": subject, "body": body, "changed": changed})

        stars = int(meta.get("stargazers_count") or 0)
        if owner not in owner_users:
            uid = f"u-{re.sub(r'[^a-zA-Z0-9]+', '-', owner).strip('-')}"
            owner_users[owner] = uid
            avatar_file = f"real-{re.sub(r'[^a-zA-Z0-9]+', '-', owner).strip('-').lower()}.png"
            download(f"https://github.com/{owner}.png?size=200", PUBLIC / "avatars" / avatar_file)
            users.append({
                "id": uid,
                "name": owner,
                "username": owner,
                "avatar": f"/avatars/{avatar_file}",
                "bio": f"Open-source maintainer of {repo}.",
                "website": f"https://github.com/{owner}",
                "location": "",
                "joinedAt": meta.get("created_at") or datetime.now(timezone.utc).isoformat(),
                "role": "publisher",
            })
        uid = owner_users[owner]

        owner_avatar = f"/avatars/{re.sub(r'[^a-zA-Z0-9]+', '-', owner).strip('-').lower()}.png"
        cover_file = f"real-covers/{slug}.png"
        if not download(f"https://opengraph.githubassets.com/1/{owner}/{repo}", PUBLIC / "repos" / cover_file):
            cover_file = None

        repo_id = f"r{index:02d}"
        branch_id = f"b-{repo_id}-{branch}"
        policy_id = f"policy-{repo_id}"
        latest = parsed_commits[0] if parsed_commits else None
        latest_id = f"c-{repo_id}-{latest['sha'][:10]}" if latest else f"c-{repo_id}-initial"
        latest_date = latest["date"] if latest else (meta.get("pushed_at") or datetime.now(timezone.utc).isoformat())
        latest_message = latest["subject"] if latest else "Initial commit"

        for commit_index, item in enumerate(parsed_commits):
            commits.append({
                "id": f"c-{repo_id}-{item['sha'][:10]}",
                "hash": item["sha"],
                "shortHash": item["sha"][:7],
                "message": item["subject"],
                "body": item["body"] or None,
                "authorId": uid,
                "branchId": branch_id,
                "repositoryId": repo_id,
                "committedAt": item["date"],
                "additions": 0,
                "deletions": 0,
                "changedFiles": item["changed"],
                "version": f"v1.0.{len(parsed_commits) - commit_index}",
            })
        branches.append({
            "id": branch_id,
            "name": branch,
            "isDefault": True,
            "latestCommit": latest_id,
            "updatedAt": latest_date,
            "accessPolicyId": policy_id,
            "repositoryId": repo_id,
        })

        directories = set()
        for path in selected:
            parent = Path(path).parent.as_posix()
            while parent and parent != ".":
                directories.add(parent)
                parent = Path(parent).parent.as_posix()
        for directory_index, directory in enumerate(sorted(directories)):
            files.append({
                "id": f"d-{repo_id}-{directory_index}-{re.sub(r'[^a-zA-Z0-9]', '-', directory)[:48]}",
                "repositoryId": repo_id,
                "path": directory,
                "name": directory.split("/")[-1],
                "type": "directory",
                "content": "",
                "size": 0,
                "updatedAt": latest_date,
                "lastCommitId": latest_id,
                "accessLevel": "free",
                "branchId": branch_id,
            })

        for file_index, path in enumerate(selected):
            ext = Path(path).suffix.lower()
            if ext in IMAGE_EXT:
                media = "image"
            elif ext in BINARY_EXT:
                media = "binary"
            else:
                media = "text"
            content = readme if path == readme_path else ""
            files.append({
                "id": f"f-{repo_id}-{file_index}-{re.sub(r'[^a-zA-Z0-9]', '-', path)[:60]}",
                "repositoryId": repo_id,
                "path": path,
                "name": Path(path).name,
                "type": "file",
                "content": content,
                "size": len(content.encode("utf-8")) if content else 0,
                "updatedAt": latest_date,
                "lastCommitId": latest_id,
                "accessLevel": "free",
                "branchId": branch_id,
                "mediaType": media,
                "rawUrl": raw_url(owner, repo, branch, path),
            })

        repositories.append({
            "id": repo_id,
            "name": name,
            "fullName": full,
            "slug": slug,
            "description": meta.get("description") or f"{name} on GitHub",
            "readme": readme,
            "coverImage": f"/repos/{cover_file}" if cover_file else owner_avatar,
            "avatar": owner_avatar,
            "publisherId": uid,
            "category": category,
            "topics": topics,
            "visibility": "public",
            "accessModel": "free",
            "defaultBranch": branch,
            "branches": [branch_id],
            "latestCommit": {
                "hash": latest["sha"] if latest else latest_id,
                "shortHash": latest["sha"][:7] if latest else latest_id[:7],
                "message": latest_message,
                "authorId": uid,
                "committedAt": latest_date,
            },
            "commitCount": len(parsed_commits),
            "fileCount": len(selected),
            "subscriberCount": 0,
            "monthlyPrice": 0,
            "yearlyPrice": 0,
            "currency": "CNY",
            "createdAt": meta.get("created_at") or latest_date,
            "updatedAt": meta.get("pushed_at") or latest_date,
            "publishedAt": meta.get("created_at") or latest_date,
            "license": (meta.get("license") or {}).get("spdx_id") or "No license",
            "stats": {
                "views": stars * 5 + 200,
                "readers": stars,
                "completionRate": 0.7,
                "weeklyReads": [max(1, stars // 100 + offset) for offset in (2, 4, 3, 5, 6, 8, 7)],
            },
            "status": "published",
            "cardStyle": card_style,
            "featured": index <= 8,
        })
        policies.append({
            "id": policy_id,
            "repositoryId": repo_id,
            "accessModel": "free",
            "readmeFree": True,
            "freeAccessMode": "date",
            "freeAccessDate": None,
            "freeAccessCommitId": None,
            "createdAt": meta.get("created_at") or latest_date,
            "updatedAt": latest_date,
        })
        if owner not in [p["userId"] for p in publishers]:
            publishers.append({
                "userId": uid,
                "repositoryCount": 1,
                "subscriberCount": 0,
                "totalReads": stars,
                "followers": max(1, round(stars / 100)),
                "monthlyRevenue": 0,
                "totalEarnings": 0,
            })
        else:
            stat = next(item for item in publishers if item["userId"] == uid)
            stat["repositoryCount"] += 1
            stat["totalReads"] += stars

    payload = {
        "users": users,
        "publisherStats": publishers,
        "repositories": repositories,
        "branches": branches,
        "commits": commits,
        "files": files,
        "accessPolicies": policies,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2))
    print(f"wrote {OUT} ({OUT.stat().st_size / 1024 / 1024:.1f} MB) repos={len(repositories)} files={len(files)} commits={len(commits)} users={len(users)}")


if __name__ == "__main__":
    main()
