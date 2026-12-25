---
"@shivaedev/identity": minor
---

### Breaking

- `betterAuthMount` no longer returns `revokeUnadmitted`. Delete the line that runs it: whoever you took off `signIn.accounts` still loses their sessions at their next request, and their open live connections end at the next change.
