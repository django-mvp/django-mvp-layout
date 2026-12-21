# Contributing

For anyone working on the package itself.

Everyone taking part follows the
[code of conduct](https://github.com/django-mvp/.github/blob/main/CODE_OF_CONDUCT.md), which also
says where to report a problem with someone's conduct.

```{toctree}
:maxdepth: 1

set-up-a-development-environment
run-the-tests-and-checks
standards/testing
standards/code-documentation
standards/documentation
standards/django
```

The [roadmap](https://github.com/django-mvp/django-mvp-layout/blob/main/docs/ROADMAP.md) sets out
what is built next.

## Recording a change

Record each change as a file in `changelog.d/` instead of editing `CHANGELOG.md`. Run `scriv create` (it needs the `[tool.scriv]` settings from `templates/scriv.toml` in the shared CI repository, django-mvp/shared, pasted into `pyproject.toml`), or add the file by hand: a Markdown file with a `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed` or `### Security` heading and one bullet for the change. The release collects the files into `CHANGELOG.md`.
