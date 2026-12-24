---
"@shivaedev/identity": patch
"@shivaedev/mcp": patch
---

### Changed

- `@shivaedev/identity`: `betterAuthOauthProvider` refuses the consent of a guest with the new code `GUEST_NEEDS_ACCOUNT`, so a program never gets a token for a guest.
- `@shivaedev/mcp`: A guest who opens the page of `consentPage` reads that connecting a program needs an account of their own. An app that refused guests itself can delete that code.
