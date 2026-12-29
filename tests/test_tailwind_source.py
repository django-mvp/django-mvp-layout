"""The Tailwind file a project imports covers every class the package writes."""

import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest
from django.apps import apps

STYLESHEET = Path(__file__).parent.parent / "mvp_layout" / "static" / "mvp_layout"
TAILWIND_VERSION = "4.3.2"
CLASS_ATTRIBUTE = re.compile(r"""\bclass=(["'])(.*?)\1""", re.DOTALL)
CLASS_SELECTOR = re.compile(r"\.((?:\\.|[^\s\\.,:{}>+~\[\]()])+)")
ESCAPE = re.compile(r"\\([0-9a-fA-F]{1,6}) ?|\\(.)", re.DOTALL)

SIDEBAR = (
    '<c-layout.sidebar side="{side}" collapse="{collapse}" behavior="{behavior}" '
    'breakpoint="{breakpoint}" {extra}>Menu</c-layout.sidebar>'
)
VARIANTS = [
    '<c-layout view="lHh LpR lff"><c-layout.page>x</c-layout.page></c-layout>',
    '<c-layout view="hHh LpR fFf" container><c-layout.page tag="main">x</c-layout.page></c-layout>',
    '<c-layout><c-layout.header><c-layout.toggle when="closed" />Top</c-layout.header></c-layout>',
    '<c-layout><c-layout.toggle side="right" /><c-layout.footer>End</c-layout.footer></c-layout>',
    '<c-layout><c-layout.sidebar view="HbF"><c-layout.header>H</c-layout.header>'
    "<c-layout.body>B</c-layout.body><c-layout.footer>F</c-layout.footer>"
    "</c-layout.sidebar></c-layout>",
    *(
        "<c-layout>"
        + SIDEBAR.format(
            side=side,
            collapse=collapse,
            behavior=behavior,
            breakpoint=breakpoint,
            extra=extra,
        )
        + "</c-layout>"
        for side in ("left", "right")
        for collapse in ("offcanvas", "icons", "none")
        for behavior in ("auto", "docked", "overlay")
        for breakpoint in ("sm", "md", "lg", "xl", "2xl")
        for extra in ('closed="true"', 'persist="nav" resizable="true"')
    ),
]


def selector_names(stylesheet):
    """Return the class names a stylesheet has a rule for."""
    return {
        ESCAPE.sub(unescaped, escaped) for escaped in CLASS_SELECTOR.findall(stylesheet)
    }


def unescaped(match):
    """Return the character a CSS escape stands for."""
    hexadecimal = match.group(1)
    return chr(int(hexadecimal, 16)) if hexadecimal else match.group(2)


@pytest.fixture(scope="session")
def produced(tmp_path_factory):
    """Build the file the app names with Tailwind, as a project's build imports it."""
    config = apps.get_app_config("mvp_layout")
    source = Path(config.path) / config.tailwind_css
    npm = shutil.which("npm")
    if npm is None:
        unavailable = "Node is not installed, and the Tailwind build runs on it"
        if os.environ.get("CI"):
            pytest.fail(unavailable, pytrace=False)
        pytest.skip(unavailable)
    root = tmp_path_factory.mktemp("tailwind")
    install = [
        npm,
        "install",
        "--silent",
        "--no-audit",
        "--no-fund",
        f"tailwindcss@{TAILWIND_VERSION}",
        f"@tailwindcss/cli@{TAILWIND_VERSION}",
    ]
    subprocess.run(install, cwd=root, check=True, capture_output=True)  # noqa: S603
    relative = os.path.relpath(source, root)
    (root / "entry.css").write_text(
        f'@import "tailwindcss" source(none);\n@import "{relative}";\n',
        encoding="utf-8",
    )
    build = [root / "node_modules" / ".bin" / "tailwindcss", "-i", "entry.css"]
    built = subprocess.run(  # noqa: S603
        [*build, "-o", "out.css"], cwd=root, capture_output=True, text=True, check=False
    )
    assert built.returncode == 0, built.stderr
    return selector_names((root / "out.css").read_text(encoding="utf-8"))


class TestTailwindSource:
    def test_the_app_names_its_tailwind_file(self):
        config = apps.get_app_config("mvp_layout")

        assert (Path(config.path) / config.tailwind_css).is_file()

    @pytest.mark.parametrize("source", VARIANTS)
    def test_every_class_in_a_drawn_component_gets_a_rule(self, source, produced, render):
        html = render(source, request=None)
        written = {
            name
            for match in CLASS_ATTRIBUTE.finditer(html)
            for name in match.group(2).split()
        }
        own = selector_names((STYLESHEET / "layout.css").read_text(encoding="utf-8"))

        missing = written - own - produced
        assert written
        assert not missing, f"Classes with no rule: {sorted(missing)}"
