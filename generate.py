import json
import re
import shutil
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from urllib.parse import quote, urlencode

import markdown
from bs4 import BeautifulSoup
from jinja2 import Environment, FileSystemLoader, StrictUndefined
from markupsafe import Markup


ROOT = Path(__file__).resolve().parent
DOCS = ROOT / "docs"
BLOG_OUT = ROOT / "blog"


@dataclass(frozen=True)
class ArchiveGroup:
    title: str
    content: Markup
    talk_count: int


@dataclass(frozen=True)
class ArchiveYear:
    year: str
    title: str
    groups: list[ArchiveGroup]

    @property
    def talk_count(self) -> int:
        return sum(group.talk_count for group in self.groups)


@dataclass(frozen=True)
class BlogPost:
    year: str
    num: str
    slug: str
    title: str
    orig_title: str
    speaker: str
    category: str
    category_slug: str
    date: str
    bili_url: str
    digest: str
    content: Markup
    url: str


def read_markdown(path: Path) -> tuple[str, BeautifulSoup]:
    html = markdown.markdown(path.read_text(encoding="utf-8"), extensions=["fenced_code", "tables"])
    document = BeautifulSoup(html, "html.parser")
    heading = document.find("h1")
    title = heading.extract().get_text(strip=True) if heading else path.parent.name
    return title, document


def parse_front_matter(text: str) -> tuple[dict[str, str], str]:
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return {}, text
    meta: dict[str, str] = {}
    end_idx = 0
    for idx in range(1, len(lines)):
        if lines[idx].strip() == "---":
            end_idx = idx
            break
        match = re.match(r"^([A-Za-z0-9_]+):\s*(.*)$", lines[idx].strip())
        if not match:
            continue
        key, raw_val = match.group(1), match.group(2).strip()
        if raw_val.startswith('"') and raw_val.endswith('"'):
            meta[key] = json.loads(raw_val)
        else:
            meta[key] = raw_val
    body = "\n".join(lines[end_idx + 1 :]).strip() if end_idx else text
    return meta, body


def read_blog_posts(year_dir: Path) -> list[BlogPost]:
    blog_dir = year_dir / "blog"
    if not blog_dir.is_dir():
        return []
    year = year_dir.name
    posts: list[BlogPost] = []
    for path in sorted(blog_dir.glob("*.md")):
        if path.name.lower() == "index.md":
            continue
        meta, body_md = parse_front_matter(path.read_text(encoding="utf-8"))
        slug = meta.get("slug") or path.stem
        html = markdown.markdown(
            body_md,
            extensions=["fenced_code", "tables"],
        )
        soup = BeautifulSoup(html, "html.parser")
        # Rewrite relative slide image paths so blog/<year>/<slug>.html resolves docs/<year>/blog/images/...
        for img in soup.find_all("img"):
            src = img.get("src", "")
            if src and not src.startswith(("http://", "https://", "/", ".")):
                img["src"] = f"../../docs/{year}/blog/{src}"
            img["loading"] = "lazy"
            img["decoding"] = "async"
            parent = img.parent
            if parent and parent.name == "p" and len(parent.contents) == 1:
                figure = soup.new_tag("figure", attrs={"class": "slide-figure"})
                img.extract()
                figure.append(img)
                parent.replace_with(figure)
        for link in soup.find_all("a"):
            href = link.get("href", "")
            if href.startswith(("http://", "https://")):
                link["target"] = "_blank"
                link["rel"] = "noopener noreferrer"

        posts.append(
            BlogPost(
                year=year,
                num=meta.get("num", ""),
                slug=slug,
                title=meta.get("title", slug),
                orig_title=meta.get("orig_title", meta.get("title", slug)),
                speaker=meta.get("speaker", ""),
                category=meta.get("category", ""),
                category_slug=meta.get("category_slug", ""),
                date=meta.get("date", f"{year}-12-26"),
                bili_url=meta.get("bili_url", ""),
                digest=meta.get("digest", ""),
                content=Markup(soup.decode_contents().strip()),
                url=f"blog/{year}/{slug}.html",
            )
        )
    return posts


def read_archive_year(directory: Path) -> ArchiveYear:
    group_files = {
        path.parent.name: path
        for path in directory.glob("*/index.md")
        if not path.parent.name.startswith(".") and path.parent.name != "blog"
    }
    title = directory.name
    order = []
    index = directory / "index.md"
    if index.is_file():
        title, document = read_markdown(index)
        order = [link["href"].rstrip("/") for link in document.select("li a[href]")]

    groups = []
    for name in dict.fromkeys([*order, *sorted(group_files)]):
        if name not in group_files:
            continue
        group_title, document = read_markdown(group_files[name])
        content = document.decode_contents().strip()
        if not content:
            continue
        count = sum(
            len(items.find_all("li", recursive=False))
            for items in document.find_all(["ul", "ol"], recursive=False)
        )
        groups.append(ArchiveGroup(group_title, Markup(content), count))
    return ArchiveYear(directory.name, title, groups)


def main() -> None:
    event = json.loads((DOCS / "2026/forum.json").read_text(encoding="utf-8"))
    day = date.fromisoformat(event["date"])
    submission = event["submission"]
    body = "\r\n\r\n".join(f"{label}：{hint}" for label, hint in submission["fields"].items())
    query = urlencode({"subject": submission["subject"], "body": body}, quote_via=quote)
    year_dirs = [
        path for path in sorted(DOCS.iterdir(), reverse=True)
        if path.is_dir() and path.name.isdigit()
    ]
    years = [read_archive_year(path) for path in year_dirs]

    all_posts_by_year: dict[str, list[BlogPost]] = {}
    for year_dir in year_dirs:
        posts = read_blog_posts(year_dir)
        if posts:
            all_posts_by_year[year_dir.name] = posts

    environment = Environment(
        loader=FileSystemLoader(ROOT / "templates"),
        autoescape=True,
        undefined=StrictUndefined,
        trim_blocks=True,
        lstrip_blocks=True,
        keep_trailing_newline=True,
    )

    posts_2026 = all_posts_by_year.get("2026", [])
    page = environment.get_template("forum.html").render(
        event=event,
        day=day,
        weekday="一二三四五六日"[day.weekday()],
        mailto=f"mailto:{submission['email']}?{query}",
        archive=[year for year in years if year.groups],
        posts_2026=posts_2026,
    )
    output = ROOT / "index.html"
    output.write_text(page, encoding="utf-8")
    print(f"已生成 {output}")

    if BLOG_OUT.exists():
        shutil.rmtree(BLOG_OUT)

    index_tpl = environment.get_template("blog_index.html")
    article_tpl = environment.get_template("article.html")

    for year, posts in all_posts_by_year.items():
        out_dir = BLOG_OUT / year
        out_dir.mkdir(parents=True, exist_ok=True)

        index_html = index_tpl.render(
            event=event,
            day=day,
            year=year,
            posts=posts,
        )
        (out_dir / "index.html").write_text(index_html, encoding="utf-8")

        for idx, post in enumerate(posts):
            prev_post = posts[idx - 1] if idx > 0 else None
            next_post = posts[idx + 1] if idx + 1 < len(posts) else None
            art_html = article_tpl.render(
                event=event,
                day=day,
                post=post,
                prev_post=prev_post,
                next_post=next_post,
            )
            (out_dir / f"{post.slug}.html").write_text(art_html, encoding="utf-8")
        print(f"已生成 {len(posts)} 篇 {year} 博客文章至 {out_dir}")


if __name__ == "__main__":
    main()
