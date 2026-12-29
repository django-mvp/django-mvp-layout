# Installation

```bash
pip install django-mvp-layout
```

Add the app to `INSTALLED_APPS`:

```python
INSTALLED_APPS = [
    # ...
    "mvp_layout",
]
```

## Build its classes with Tailwind

The package's rules are in `mvp_layout/layout.css`, which a page links and which needs no build. A project that builds its own stylesheet with Tailwind can also have the classes the package writes included in that build. The package ships `mvp_layout/tailwind/index.css`, which scans the installed `mvp_layout` package for them, and `MvpLayoutConfig.tailwind_css` names it. The file defines no rules of its own and carries no daisyUI or theme: your build supplies both, and `layout.css` is still linked on the page.

- A project built with django-mvp names the package to django-mvp's `mvp_tailwind`, which finds the file through the app's `tailwind_css`.
- Any other project imports the file from its own Tailwind entry stylesheet:

```css
@import "../.venv/lib/python3.12/site-packages/mvp_layout/tailwind/index.css";
```
