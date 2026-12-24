# A person's data

For the two requests that everybody may make: give me a copy of my data, and delete it. Both follow the [`owner` marks](https://github.com/ShivaeDev/platform/tree/main/packages/identity#point-your-tables-at-a-person) of your models, so a new table is covered as soon as its model has one.

## Give people a copy

```ts
import { accountData } from "@shivaedev/identity/server/better-auth/accountData.ts";
import { AppAuth } from "#server/AppAuth.ts";

const data = accountData(AppAuth);

const { id } = yield* SessionUser;
const { account, owned } = yield* data.exportAccount(id);
```

`account` has their profile, their sessions and the providers they sign in with. `owned` has one `{ table, rows }` for each table with an owner mark, also when it holds nothing of them. Passwords, tokens and fields that never leave the server are not in it.

**Two things are missing from it, and nothing tells you:**

- Rows that belong to the person only through another row, such as the pictures of a note. Give that table an owner column of its own.
- What plugins of Better Auth store, and fields that you added to the user. Add them to the answer yourself.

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

`HouseholdHandOver` is a service of your own with one method, `handOver(userId)`. When several registrations name one, all of them run, in the order of the registrations. They run in the same transaction as the deletion. When one of them fails, everything is as it was, the person can still sign in, and the log has the reason.

A person deletes their own account with their password. On their page in the admin area, somebody with `DeleteUsers` deletes it for them, with the same hand-over.

## Know that no column is forgotten

`data.check` fails and names each column that points at a person and has neither an owner mark nor `on delete set null`. Every copy and every deletion runs it first, so with such a column both fail for everybody. Run it in a story over your migrated database, and you hear of it before they do.

There is one exception. A column may also refer to an owned row with `on delete cascade`, because it goes with that row. Its table needs an owner mark on a column of its own, and a key of several columns needs `not null` on all of them.

A table that you use only through SQL of your own is not seen. Give it a model with an owner mark and a repository.
