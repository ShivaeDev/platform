# Changelog

## 0.2.11 - 2027-01-02

### Changed

- Update `@shivaedev/kit` from 0.10.2 to 0.11.0.

## 0.2.10 - 2027-01-02

### Changed

- Update `@shivaedev/kit` from 0.10.1 to 0.10.2.

## 0.2.9 - 2027-01-02

### Changed

- Update `@shivaedev/kit` from 0.10.0 to 0.10.1.

## 0.2.8 - 2027-01-02

### Changed

- Notices leave room for the composer only on a computer, because a phone has them at the top.

## 0.2.7 - 2027-01-01

### Fixed

- A notice, such as the one about a new version, no longer lies over the Send button of a chat.

## 0.2.6 - 2027-01-01

### Fixed

- The site that `markdown` names behind a link always reads the right way round.

## 0.2.5 - 2027-01-01

### Changed

- Update `@shivaedev/kit` from 0.7.2 to 0.8.0.

## 0.2.4 - 2027-01-01

### Fixed

- A conversation that opens while its page is still loading no longer reports "Composer reads the shared state of Draft, and nothing supplies it"

## 0.2.3 - 2027-01-01

### Changed

- Update `@shivaedev/kit` from 0.7.0 to 0.7.1.

## 0.2.2 - 2027-01-01

### Changed

- Update `@shivaedev/kit` from 0.6.0 to 0.7.0.

## 0.2.1 - 2027-01-01

### Fixed

- Where the browser refuses to copy what a tool got or gave, it stands there selected.
- The guide says how a page reads what its agent is doing, which is `queries: () => ({ guide: Guide.atom })`.

## 0.2.0 - 2027-01-01

### Added

- Conversations for apps on Effect UI. `agent(name, path)` and `AgentChat(h, agent)` are a whole chat with an agent that speaks AG-UI: its answer streams in, somebody can stop it and try again, and it goes on while they are on another page. `inBrowser` holds tools that run on the page, and each tool's answer is drawn like a column of a table. `Chat` shows messages that your server keeps, and `Composer` is the field alone. What somebody has written stays until it has arrived, also after a reload.

## 0.1.0 - 2026-12-31

### Added

- The name, without code yet. It will hold a conversation with a model: its messages, what streams in and the box to write in.
