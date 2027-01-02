# django-mvp-layout

```{toctree}
:hidden:

Home <self>
Developer guide <developer/index>
Reference <reference/api/index>
Contributing <contributing/index>
Changelog <https://github.com/django-mvp/django-mvp-layout/blob/main/CHANGELOG.md>
```

django-mvp-layout arranges a Django page, or a box inside one, by a nine-letter layout code such as
`lHh LpR lff`: a header, two sidebars, the page and a footer. The sidebars open, close, collapse to
an icon rail and become drawers on a narrow layout.

## What it is for

A page with a header, a navigation sidebar and a footer needs the same work in every project: place
the areas, keep some of them in place while the rest scrolls, turn a sidebar into a drawer on a
narrow screen, and remember whether the reader closed it. This package does that work once, so a
project writes its areas and chooses a code.

It renders markup and ships one stylesheet and one script. It has no models, views, URLs or
settings. What goes inside each area, and how it looks, is the project's.

A layout is a page or a box inside one, such as a card, a dialog or the page area of another layout.
A layout nests inside itself.

## What is in the package

| Part | What it gives you | Read |
|---|---|---|
| Layout code | Nine letters that place the areas and say which stay in place. | [The layout code](developer/layout-code.md) |
| Components | `c-layout`, `c-layout.header`, `c-layout.sidebar`, `c-layout.page`, `c-layout.footer`, `c-layout.body` and `c-layout.toggle`, for django-cotton. | [Components](developer/cotton.md) |
| Template tags | `{% layout_attrs %}`, `{% sidebar_attrs %}` and `{% layout_uid %}`, for a project that writes the markup itself. | [Plain templates](developer/plain-templates.md) |
| Stylesheet | `mvp_layout/layout.css`, one cascade layer, with CSS variables, classes and data attributes you can rely on. | [Styling](developer/styling.md) |
| Script | `mvp_layout/layout.js`, which defines `MvpLayout` to open, close and read sidebars, and fires events on change. | [Scripting](developer/scripting.md) |
| Right-to-left | `left` and `right` follow the reading direction. | [Right to left](developer/right-to-left.md) |

## Requirements

- Python 3.12 or 3.13
- Django 5.2, 6.0 or 6.1
- django-cotton 2.9 or later, which the package depends on

daisyUI is not required. The stylesheet reads daisyUI's theme colours when they are there and falls
back to the system's colours when they are not.

## Where to start

1. [Install the package](developer/installation.md) and add it to `INSTALLED_APPS`.
2. [Build a first layout](developer/getting-started.md).
3. Read [how it fits with django-mvp](developer/django-mvp.md) if you use django-mvp.
