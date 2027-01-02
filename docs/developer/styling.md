# Styling

The package ships one stylesheet, `mvp_layout/layout.css`. It is plain CSS and needs no build in
the host project. It places the areas, sizes the sidebars, slides them in and out, and draws the drawers. The
colours, type and everything inside the areas are the host project's. This page covers how to
restyle a layout with variables and hooks, and lists every public name the package uses.

## The stylesheet is one cascade layer

Every rule in the stylesheet is inside one cascade layer, `mvpl`. Rules outside a layer beat rules
inside one at any specificity and in any order, so your own rule on a package class wins:

```css
.mvpl-sidebar { background-color: oklch(0.96 0.01 250); }
.mvpl-sidebar[data-mvpl-state="closed"] { opacity: 0.8; }
```

Put such rules in the base template's `styles` block or in any stylesheet. No `!important` or extra
specificity is needed.

The package styles only its own elements. Every rule reaches an area through the layout's own
structure (`.mvpl-grid > .mvpl-sidebar`), so a rule of yours on a bare `aside` or `header` is not
changed, and the package changes nothing outside a layout.

## Where the layer sits among yours

The stylesheet starts with `@layer base, mvpl;`, which fixes the order of two layers before any
rule is read. A layer of yours named `base`, which is where Tailwind puts its preflight, sorts
below `mvpl`, so the reset cannot remove the package's borders. Layers you declare after the
package's stylesheet, such as Tailwind's `theme`, `components` and `utilities` and daisyUI's, sort
above `mvpl`. A project with no `base` layer gets an empty one, which does nothing.

## Change a colour

| Variable | Default | |
|---|---|---|
| `--mvpl-sidebar-bg` | `--color-base-100`, then `Canvas` | A sidebar's and a drawer's background. |
| `--mvpl-line` | `--color-base-300`, then a mix of `CanvasText` and `Canvas` | The border between a sidebar and the page, and the line under a fixed header. |

The defaults read daisyUI's theme variables when they are there, and fall back to the system colours
when they are not, so a layout is legible with no theme at all. Set either variable on a layout or
on a single sidebar:

```html+django
<div id="app" {% layout_attrs style="--mvpl-sidebar-bg: var(--color-base-200);" %}>
```

## Change a size

| Variable | Default | |
|---|---|---|
| `--mvpl-w` | `16rem` left, `18rem` right | A sidebar's open width. The `width` argument of `{% sidebar_attrs %}` sets it, and setting it on a layout or any element around it sizes every sidebar inside. |
| `--mvpl-drawer-w` | `20rem` | A sidebar's width as a drawer over the page. The `drawer_width` argument of `{% sidebar_attrs %}` and the `drawer-width` attribute of `<c-layout.sidebar>` set it for one sidebar. A drawer always leaves a 3.5rem strip of the page beside it to tap, so on a narrow phone it is narrower. |
| `--mvpl-rail-w` | `4rem` | An icon rail's width. The `rail_width` argument sets it. |
| `--mvpl-min-w`, `--mvpl-max-w` | `12rem`, `32rem` | The narrowest and widest a resizable sidebar is dragged to. The `min_width` and `max_width` arguments set them for one sidebar. |
| `--mvpl-resizer-color` | the theme's primary colour | The line a resizable sidebar's handle draws while it is hovered, focused or dragged. |

The open width and the drawer width are separate, so a sidebar can be narrow beside the page and wide enough to tap on a phone. Set either on `:root` for every sidebar of a site:

```css
:root { --mvpl-w: 15rem; --mvpl-drawer-w: 22rem; }
```

## Change how long a sidebar takes to open

| Variable | Default | |
|---|---|---|
| `--mvpl-transition` | `0.2s` beside the page, `0.25s` as a drawer | How long a sidebar takes to open and close, as a CSS time. The `transition` argument of `{% sidebar_attrs %}` and the `transition` attribute of `<c-layout.sidebar>` set it for one sidebar. |

Set it on `:root` to give every sidebar of the site the same time, and on a single sidebar to give
that one its own:

```css
:root { --mvpl-transition: 300ms; }
```

```html
<c-layout.sidebar side="right" transition="150ms">…</c-layout.sidebar>
```

Beside the page, the page moves with the sidebar's edge over the same time. A reader who asks for
reduced motion gets no transition at all.

The header's and footer's heights are measured by the script, so a fixed sidebar sticks just below
a fixed header whatever its height.

## Restyle the inside of an icon rail

A host project on Tailwind v4 can add a variant for content inside a sidebar closed to its icon
rail:

```css
@custom-variant mvpl-rail (&:where(.mvpl-sidebar[data-mvpl-rail] *));
```

```html
<a class="mvpl-rail:justify-center mvpl-rail:px-0" href="/inbox/">…</a>
```

Without Tailwind, `.mvpl-rail-hide` hides an element in the rail and `.mvpl-rail-only` shows an
element only there. See
[Show different content in an icon rail](plain-templates.md#show-different-content-in-an-icon-rail).

## Every public name

Every class, data attribute, CSS variable and cookie the package uses starts with `mvpl`, so a host
project's own names don't collide with them. The four classes that stack a sidebar's panel are the
one exception, and are matched only together with `.mvpl-panel` or the parts inside them.

### Classes

| Class | On |
|---|---|
| `.mvpl` | A layout's root. |
| `.mvpl-grid` | The layout's only child, which holds the areas. |
| `.mvpl-header`, `.mvpl-page`, `.mvpl-footer` | The areas. |
| `.mvpl-sidebar` | A sidebar's `aside`. |
| `.mvpl-panel` | What a sidebar holds, and what slides as a drawer. |
| `.hbf`, `.Hbf`, `.hbF`, `.HbF` | A sidebar's panel that stacks its content as a header, a body and a footer. Upper case makes that part sticky. |
| `.mvpl-body` | The body of a stacked panel, between its `.mvpl-header` and `.mvpl-footer`. |
| `.mvpl-backdrop` | The shade behind an open drawer. |
| `.mvpl-rail-hide`, `.mvpl-rail-only` | Content hidden in, or shown only in, an icon rail. |
| `.mvpl-toggle` | A toggle the script hides when there is nothing to toggle. See [Add a toggle](plain-templates.md#add-a-toggle). |
| `.mvpl-locked` | The `html` element while a drawer holds the page. |

### Data attributes

| Attribute | On | Holds |
|---|---|---|
| `data-mvpl` | The root | Marks a layout. |
| `data-mvpl-view` | The root | The layout code. |
| `data-mvpl-container` | The root | Present on a layout that fills its box. |
| `data-mvpl-header-fixed`, `data-mvpl-footer-fixed`, `data-mvpl-left-fixed`, `data-mvpl-right-fixed` | The root | Present while that area stays in place. |
| `data-mvpl-scrolled` | The root | Present while the layout is scrolled away from its top. The package draws a line under a fixed header then. |
| `data-mvpl-side` | A sidebar | `left` or `right`. |
| `data-mvpl-collapse` | A sidebar | `offcanvas`, `icons` or `none`. |
| `data-mvpl-breakpoint` | A sidebar | `sm`, `md`, `lg`, `xl` or `2xl`. |
| `data-mvpl-behavior` | A sidebar | `auto`, `docked` or `overlay`. |
| `data-mvpl-state` | A sidebar | `open` or `closed`, beside the page. |
| `data-mvpl-persist` | A sidebar | The name its state is remembered under. |
| `data-mvpl-resizable` | A sidebar | Present on a sidebar its reader can resize. The script adds its handle, a `.mvpl-resizer` element, as the sidebar's last child. |
| `data-mvpl-resize-label` | A sidebar | The accessible name the script gives the handle. |
| `data-mvpl-resizing` | A sidebar | Present while its handle is being dragged. The root element has the class `mvpl-resizing` then. |
| `data-mvpl-overlay` | A sidebar | `open` while its drawer is open. |
| `data-mvpl-mode` | A sidebar | `docked` or `overlay`, as the stylesheet decided. |
| `data-mvpl-rail` | A sidebar | Present while it is closed to its icon rail. |
| `data-mvpl-toggle` | A toggle | The side it toggles. |
| `data-mvpl-when` | A toggle | Shows it only while its sidebar is open or closed. |
| `data-mvpl-layout` | A toggle | The id of the layout it controls, when it sits outside it. |
| `data-mvpl-close` | A backdrop | Closes the drawer when clicked. |

### Variables

| Variable | Set by | Holds |
|---|---|---|
| `--mvpl-sidebar-bg`, `--mvpl-line` | You | Colours, as above. |
| `--mvpl-w`, `--mvpl-drawer-w`, `--mvpl-rail-w`, `--mvpl-min-w`, `--mvpl-max-w` | You | Sizes, as above. |
| `--mvpl-resizer-color` | You | The colour of a resize handle's line, as above. |
| `--mvpl-dragged-w` | `{% sidebar_attrs %}` and the script | The width a resizable sidebar was dragged to. |
| `--mvpl-transition` | You | How long a sidebar takes to open and close, as above. |
| `--mvpl-mode` | The stylesheet | `docked` or `overlay` on a sidebar. |
| `--mvpl-areas`, `--mvpl-left-top`, `--mvpl-left-bottom`, `--mvpl-right-top`, `--mvpl-right-bottom` | `{% layout_attrs %}` | The grid and the offsets fixed sidebars stick at. |
| `--mvpl-header-h`, `--mvpl-footer-h` | The script | The measured heights. |
| `--mvpl-dir` | The stylesheet | `1`, or `-1` under `dir="rtl"`. |
| `--mvpl-vh` | The stylesheet, and the script in a contained layout | The height a fixed sidebar is sized from: the window's, or the box a contained layout scrolls in. |

### Cookie

`mvpl-<name>` holds the open or closed state of the sidebar whose `persist` is `<name>`, with the
value `open` or `closed`. The script writes it and `{% sidebar_attrs %}` reads it from the request.
See [Remember a sidebar's state](plain-templates.md#remember-a-sidebars-state).

`mvpl-<name>.width` holds the width, in whole pixels, that a resizable sidebar whose `persist` is
`<name>` was dragged to. See [Let a reader resize a sidebar](plain-templates.md#let-a-reader-resize-a-sidebar).

## Change how a sidebar closes

A sidebar that closes beside the page slides its panel away with `translate`, over 0.2 s unless
[`--mvpl-transition`](#change-how-long-a-sidebar-takes-to-open) says otherwise. Its column gives up
or takes back its width over the same time and with the same easing, so the page beside it narrows
or widens with the panel's edge on every frame. Whatever is centred in the page, such as a
`max-w-3xl mx-auto` container, moves steadily one way and never jumps. The page is laid out on
every frame of the slide, which a page of a few thousand elements takes in its stride. An icon
rail changes width at once and does not slide.

To change the slide, set `transition` and `translate` on `.mvpl-sidebar[data-mvpl-state="closed"]
> .mvpl-panel`. The column follows the time and easing of the panel's first transition. Your rule
wins without extra specificity, because the stylesheet is in a cascade layer.
`prefers-reduced-motion: reduce` turns the slide off.

## Hooks for your own rules

| Selector | Matches |
|---|---|
| `.mvpl-sidebar[data-mvpl-state="closed"]` | A sidebar closed beside the page. |
| `.mvpl-sidebar[data-mvpl-rail]` | A sidebar closed to its icon rail. |
| `.mvpl-sidebar[data-mvpl-overlay="open"]` | An open drawer. |
| `.mvpl[data-mvpl-scrolled]` | A layout scrolled away from its top. |

## Why one cascade layer

A layout's rules need a fairly specific selector to reach only their own areas, which would beat a
host's one-class rule in an ordinary stylesheet. Putting the whole stylesheet in one layer lets any
unlayered rule of yours win without a fight over specificity. The base template links the
stylesheet before the `styles` block, so your own layers come after it as well.
