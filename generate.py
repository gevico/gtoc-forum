import json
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


def read_markdown(path: Path) -> tuple[str, BeautifulSoup]:
    html = markdown.markdown(path.read_text(encoding="utf-8"), extensions=["fenced_code", "tables"])
    document = BeautifulSoup(html, "html.parser")
    heading = document.find("h1")
    title = heading.extract().get_text(strip=True) if heading else path.parent.name
    return title, document


def read_archive_year(directory: Path) -> ArchiveYear:
    group_files = {
        path.parent.name: path for path in directory.glob("*/index.md")
        if not path.parent.name.startswith(".")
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
    years = [
        read_archive_year(path) for path in sorted(DOCS.iterdir(), reverse=True)
        if path.is_dir() and path.name.isdigit()
    ]

    environment = Environment(
        loader=FileSystemLoader(ROOT / "templates"),
        autoescape=True,
        undefined=StrictUndefined,
        trim_blocks=True,
        lstrip_blocks=True,
        keep_trailing_newline=True,
    )
    page = environment.get_template("forum.html").render(
        event=event,
        day=day,
        weekday="一二三四五六日"[day.weekday()],
        mailto=f"mailto:{submission['email']}?{query}",
        archive=[year for year in years if year.groups],
    )
    output = ROOT / "index.html"
    output.write_text(page, encoding="utf-8")
    print(f"已生成 {output}")


if __name__ == "__main__":
    main()
