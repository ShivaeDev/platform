# A person's data

For the two requests that everybody may make: give me a copy of my data, and delete it. Both follow the [`owner` marks](https://github.com/ShivaeDev/platform/tree/main/packages/identity#point-your-tables-at-a-person) of your models, so a new table is covered as soon as its model has one.

## Give people a copy

The ready [account page](https://github.com/ShivaeDev/platform/tree/main/packages/identity#build-the-account-pages) has a row for it. A person presses it and gets one JSON file with their profile, their sessions, the providers they sign in with and the rows of each table with an owner mark. Passwords, tokens and [fields that never leave the server](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/private-fields.md) are not in it.

**Four things are missing from it, and nothing tells you:**

- Rows that belong to the person only through another row, such as the pictures of a note. Give that table an owner column of its own.
- Tables that you use only through SQL of your own. Give such a table a model with an owner mark and a repository.
- What a group keeps although the person's name is on it, such as an expense or a loan. Name it in the `warning` of the account page, because afterwards the person cannot open it any more.
- What plugins of Better Auth store, and fields that you added to the user.

A page of your own asks the `copyLink` command of the `Account` module and opens the address that it answers. **Whoever has that address gets the file,** once and for five minutes, without a session.

## Hand over what others still need

Deleting the account removes every row with the person's mark. When a household or a project should go on without them, name a service as `accountHandOver` in a registration. It gives the rows to somebody else first:

```ts
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { HouseholdHandOver } from "#server/household-hand-over/service.ts";

export const householdRegistration = {
	accountHandOver: HouseholdHandOver,
	services: HouseholdHandOver.layer,
} satisfies AppModule;
```

The service names what its method uses, and a method that ends in `transact()` uses the last three:

```ts
import { SecureRandom } from "effect/crypto";
import { Reactivity } from "effect/reactivity";
import { SqlClient } from "effect/sql";
import { defineService } from "@shivaedev/service/defineService.ts";
import { handOver } from "#server/household-hand-over/handOver.ts";

export const HouseholdHandOver = defineService({
	id: "app/HouseholdHandOver",
	methods: () => ({ handOver }),
	requires: [HouseholdRepository, MembersRepository, Reactivity.Reactivity, SecureRandom.SecureRandom, SqlClient.SqlClient],
});
```

`handOver(userId)` is its only method, in `handOver.ts` beside `service.ts`: `export const handOver = Effect.fn("HouseholdHandOver.handOver")(…)`. It runs in the same transaction as the deletion. When it fails, everything is as it was, the person can still sign in, and the log has the reason. It runs too when somebody with `DeleteUsers` deletes the person in the admin area.

## Know that no column is forgotten

A column that points at a person needs an owner mark or `on delete set null`. With one that has neither, every copy and every deletion fails, for everybody. So each test that starts your app with [`startedHost`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app) fails first and names the column. You write nothing for that.

**Only a foreign key shows that a column points at a person.** Nobody finds an id in a column without one, or inside a JSON value.

There is one exception. A column may also refer to an owned row with `on delete cascade`, because it goes with that row. Its table needs an owner mark on a column of its own, and a key of several columns needs `not null` on all of them.
