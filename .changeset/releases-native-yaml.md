---
"@shivaedev/releases": minor
---

### Added

- Changeset frontmatter is read as YAML 1.2 with Effect's YAML parser, so flow mappings such as `{ "@scope/pkg": minor }` and YAML double-quoted escapes in package names are accepted, and a YAML syntax error names the parser's reason.

### Breaking

- Frontmatter that was only accepted by the previous line reader is refused: a mapping without white space after its colon (`pkg:minor`, `"@scope/pkg":minor`), a comment without white space before its `#` (`pkg: minor#note`), and a package line indented under the one before it. Add a space after the colon and before `#`, and start every package line at the same indentation.
