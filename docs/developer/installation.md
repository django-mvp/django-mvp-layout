# Installation

This page covers what a project needs for a layout to draw, and how to check it. Nothing in the
package needs a database, a migration or a setting.

```bash
pip install django-mvp-layout
```

The package depends on Django 5.2 or later and django-cotton 2.9 or later, and pip installs both.

## Add the app

Add the package, `django_cotton` and `django.contrib.staticfiles` to `INSTALLED_APPS`:

```python
INSTALLED_APPS = [
    # ...
    "django.contrib.staticfiles",
    "django_cotton",
    "mvp_layout",
]
```

- `mvp_layout` ships the stylesheet, the script, the components and the template tags.
- `django_cotton` draws the `<c-layout>` components. A project that writes its layout in plain
  templates never uses a component, but the package still lists django-cotton as a dependency.
- `django.contrib.staticfiles` serves `mvp_layout/layout.css` and `mvp_layout/layout.js`.

In a project built with django-mvp, list `mvp_layout` below `daisy_cotton`. See
[Using it with django-mvp](django-mvp.md).

## Add the request context processor

A sidebar that has a `persist` name remembers whether the reader closed it, and the width they
dragged it to, in a cookie. The server reads the cookie from the request and draws the sidebar in
that state on the first paint. Add the request context processor so the templates can see it:

```python
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                # ...
                "django.template.context_processors.request",
            ],
        },
    },
]
```

Without it the layout still draws, but the server ignores the cookie and draws every sidebar in the
state its options give, so a sidebar the reader closed opens again on the next page.

## Link the stylesheet and the script

Link both in the `<head>` of the base template, the script without `defer`:

```html+django
{% load static %}
<link rel="stylesheet" href="{% static 'mvp_layout/layout.css' %}" />
<script src="{% static 'mvp_layout/layout.js' %}"></script>
```

Each layout mounts itself from a script placed right after its markup, so its sidebars and toggles
are settled before the first paint. A page that does not load the script draws the layout in its
server-rendered state and raises no error.

## Check that it works

Write a layout on a page, as in [Build a first layout](getting-started.md), and run the development
server. The areas should sit where the layout code puts them, and resizing the window below the
sidebar's breakpoint should turn the sidebar into a drawer.

If the page is unstyled, the stylesheet is not linked or `collectstatic` has not run. If
`<c-layout>` appears as raw text in the page source, `django_cotton` is missing from
`INSTALLED_APPS`.

## Translations

The package marks three strings for translation: the default accessible names of the toggles, *Left
sidebar* and *Right sidebar*, and *Resize the sidebar*, the label of a resize handle. It ships only
the English catalogue. Give a toggle a `label` to name it yourself.

## Build its classes with Tailwind

The package's rules are in `mvp_layout/layout.css`, which a page links and which needs no build. A project that builds its own stylesheet with Tailwind can also have the classes the package writes included in that build. The package ships `mvp_layout/tailwind/index.css`, which scans the installed `mvp_layout` package for them, and `MvpLayoutConfig.tailwind_css` names it. The file defines no rules of its own and carries no daisyUI or theme: your build supplies both, and `layout.css` is still linked on the page.

- A project built with django-mvp names the package to django-mvp's `mvp_tailwind`, which finds the file through the app's `tailwind_css`.
- Any other project imports the file from its own Tailwind entry stylesheet:

```css
@import "../.venv/lib/python3.12/site-packages/mvp_layout/tailwind/index.css";
```
