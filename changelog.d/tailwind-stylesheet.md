### Added

- The app names a Tailwind stylesheet, `mvp_layout/tailwind/index.css`, on `MvpLayoutConfig.tailwind_css`. A project built with django-mvp gets the package's classes from its one Tailwind build, and any other project can import the file from its own Tailwind entry stylesheet. It adds no rules and changes nothing on the page: `mvp_layout/layout.css` is still linked as before.
