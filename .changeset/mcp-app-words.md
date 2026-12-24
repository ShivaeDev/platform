---
"@shivaedev/mcp": minor
---

### Added

- `consentPage` takes `can`, your own short lines for what a connected program reads and changes. They stand under "It can", so an app that wrote its own `/consent` route to say this can delete it.
- `betterAuthMcp` takes `instructions`, the rules for the model that hold across your tools. A client gets them when it connects.

### Changed

- The page also says that what a program reads goes to whoever runs it.
