# Build a first layout

This page builds one page with a header, a navigation sidebar, the page and a footer, then turns on
the things a reader notices: a toggle, an icon rail and a remembered state. It uses the components.
A project without django-cotton follows [Plain templates](plain-templates.md) instead.

Before you start, [install the package](installation.md), add `request` to your context
processors, and link the stylesheet and script in your base template's `<head>`.

## Write the layout

Put this in a template that your view renders:

```html+django
<c-layout view="lHh LpR lff" id="app">
  <c-layout.header>
    <c-layout.toggle side="left" when="closed" label="Open navigation" />
    My project
  </c-layout.header>
  <c-layout.sidebar side="left" label="Navigation">
    <nav>…</nav>
  </c-layout.sidebar>
  <c-layout.page tag="main">
    <h1>Hello</h1>
  </c-layout.page>
  <c-layout.footer>© My project</c-layout.footer>
</c-layout>
```

Open the page. The header, the page and the footer are drawn as the code `lHh LpR lff` places
them: the left sidebar runs the full height beside the header and footer, and the header and the
sidebars stay in place while the page scrolls. The areas are written in reading order because screen
readers and the Tab key follow the markup, not the grid. See [The layout code](layout-code.md).

The right sidebar is left out, and a layout draws no column for a sidebar that is absent.

## Let the reader close the sidebar

The toggle in the header is hidden while the sidebar is open, because of `when="closed"`. Narrow the
window below the left sidebar's breakpoint, `lg`, and the sidebar becomes a drawer over the page:
the toggle shows, and activating it opens the drawer. Activating the backdrop closes it again.

Add a close button to the sidebar the same way, with `when="open"`:

```html+django
<c-layout.sidebar side="left" label="Navigation">
  <c-layout.toggle side="left" when="open" label="Close navigation" />
  <nav>…</nav>
</c-layout.sidebar>
```

## Shrink it to an icon rail

Give the sidebar `collapse="icons"`. Closing it leaves a rail of icons beside the page instead of
sliding it away. Mark what belongs to the open sidebar with the class `mvpl-rail-hide`, and what
belongs to the rail with `mvpl-rail-only`:

```html+django
<c-layout.sidebar side="left" collapse="icons" label="Navigation">
  <a href="/"><span class="icon">⌂</span><span class="mvpl-rail-hide">Home</span></a>
</c-layout.sidebar>
```

See [Show different content in an icon rail](plain-templates.md#show-different-content-in-an-icon-rail).

## Remember the reader's choice

Give the sidebar `persist="nav"`. The script writes the open or closed state to the cookie
`mvpl-nav`, and the server reads it, so the next page is drawn the way the reader left it from its
first paint:

```html+django
<c-layout.sidebar side="left" collapse="icons" persist="nav" label="Navigation">
```

## Where to go next

| To | Read |
|---|---|
| Choose a different arrangement | [The layout code](layout-code.md) |
| See every attribute of every component | [Components](cotton.md) |
| Put a layout in a card or a dialog | [Put a layout in a box](cotton.md#c-layout) |
| Change colours and sizes | [Styling](styling.md) |
| Open a sidebar from your own script | [Scripting](scripting.md) |
