---
"@shivaedev/sql": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/sql`: `int4Array` from `@shivaedev/sql/int4Array.ts` is gone. Use the array schema itself for an `int4[]` column, in every variant: `values: Schema.Array(Schema.Int)`. Empty lists work too.
- `@shivaedev/sql`: The type `RepositoryFilter` from `@shivaedev/sql/repositoryFilter.ts` is gone. Use `FindManyFilter` from the same module.
- `@shivaedev/test-kits`: `withChangeCoverage`, `ChangeCoverage` and `UnannouncedWrites` are gone from `@shivaedev/test-kits/sql/testing.ts`. Use `expectPublished(keys)` from the same module to check which keys a write announced.
