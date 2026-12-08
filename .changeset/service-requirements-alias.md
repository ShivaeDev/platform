---
"@shivaedev/service": minor
---

### Breaking

- `@shivaedev/service`: Removed the `ServiceRequirements` type and its module `@shivaedev/service/ServiceRequirements.ts`. Annotate an `Effect.fn` generator with `Effect.fn.Return<Success, Failure, Declared | CallerScope>`, naming the declared services directly.
- `@shivaedev/service`: `RequirementRecord` moved from `@shivaedev/service/ServiceRequirements.ts` to `@shivaedev/service/RequirementProof.ts`. Change the import path.
- `@shivaedev/service`: `RequirementsOf` moved from `@shivaedev/service/ServiceRequirements.ts` to `@shivaedev/service/RequirementProof.ts`. Change the import path.
