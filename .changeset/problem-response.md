---
"@shivaedev/errors": minor
---

### Breaking

- Replace `problemDetails` with `problemResponse`, which answers the request itself. Change `ProblemDetails.toResponse(problemDetails(failure))` to `problemResponse(failure)`, import it from `@shivaedev/errors/problemResponse.ts` and drop the import of `effect/http/ProblemDetails`.
