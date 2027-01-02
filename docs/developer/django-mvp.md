# Using it with django-mvp

django-mvp-layout does not depend on django-mvp, and a project can use it alone. django-mvp is the
main project that builds on it. This page covers what django-mvp takes from the package, what it
leaves to it, and what a project built with django-mvp does to set the layout up.

## What django-mvp uses it for

- **The application shell.** `mvp/base.html` draws one layout, with the id `mvp-app`. Its header,
  left sidebar, page and footer are `<c-layout.header>`, `<c-layout.sidebar>`,
  `<c-layout.page>` and `<c-layout.footer>`, and a right sidebar is drawn when a page fills it.
  The sidebars' open and closed state, their drawers and their icon rail are this package's.
- **Cards, dialogs and sheets.** Their header, body and footer parts are stacked by this package. A
  card or a dialog given a `view` is itself laid out by a layout code, and holds
  `<c-layout.sidebar>` and `<c-layout.page>` between its header and footer.

## What a project built with django-mvp sets

`INSTALLED_APPS` lists `mvp_layout` below `daisy_cotton`, as
[django-mvp's getting started](https://github.com/django-mvp/django-mvp/blob/main/docs/getting-started.md)
shows. django-mvp's system checks report a missing `mvp_layout` and a missing `request` context
processor, each naming the line to add.

The shell is arranged by django-mvp's `MVP_CONFIG["layout"]["view"]`, whose default is
`lHh LpR lff`, and its sidebars by `MVP_CONFIG["layout"]["sidebar"]` and
`MVP_CONFIG["layout"]["secondary_sidebar"]`. Those keys hold the options this package describes:
`behavior`, `breakpoint`, `collapse`, `width` and `resizable`. django-mvp's
[layout page](https://github.com/django-mvp/django-mvp/blob/main/docs/layout.md) lists every key,
its default and how a value resolves. A layout code and a sidebar option mean the same in both.

Everything else in this guide applies unchanged: the [layout code](layout-code.md), the
[styling hooks](styling.md), the [`MvpLayout` script](scripting.md) and
[right-to-left pages](right-to-left.md).

## Tailwind

django-mvp's `mvp_tailwind` finds this package's `tailwind/index.css` through the app's
`tailwind_css`, so a project built with django-mvp gets the classes this package writes from its
one Tailwind build. See [Build its classes with Tailwind](installation.md#build-its-classes-with-tailwind).

## Where the line is

| This package | django-mvp |
|---|---|
| Arranges the areas by a layout code | Chooses the code for the shell, from `MVP_CONFIG` |
| Opens, closes and remembers a sidebar | Fills the sidebars with a brand row, a menu and a footer |
| Ships `layout.css` and `layout.js` | Supplies the theme, the navbar and the page title |
