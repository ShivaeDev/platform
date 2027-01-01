# Let a program in without a sign-in

A script or a scheduled job cannot open your sign-in page. A person makes a personal token for it instead, and the program sends it with every call:

```sh
curl https://notes.example.com/mcp -H "Authorization: Bearer notes_pat_…" …
```

It works at `/mcp` and nowhere else, beside the programs that sign in, and gives the same tools.

1. Make a registration, which your app finds by itself. The prefix starts every token of your app, so that people and secret scanners can tell what a stray one is:

   ```ts
   import { personalTokens } from "@shivaedev/identity/server/personalTokens.ts";
   import type { AppModule } from "@shivaedev/server/AppModule.ts";

   export const personalTokensRegistration = personalTokens({ prefix: "notes_pat_" }) satisfies AppModule;
   ```

   The endpoint takes the tokens from then on. `pnpm migrate` makes their table.

2. Name the contract in the browser, and put the ready panel on a page of yours, such as the account page:

   ```ts
   // src/client/api.ts
   import { PersonalTokens } from "@shivaedev/identity/generated/PersonalTokens.ts";

   export const { api, client } = connect({ ...contracts, account: Account, personalTokens: PersonalTokens });
   ```

   ```ts
   import { PersonalTokensPanel } from "@shivaedev/mcp/client/ui/PersonalTokensPanel.ts";

   h.section(h.h2("Personal tokens"), PersonalTokensPanel(h));
   ```

**A token does not expire.** It works until the person presses **Remove**, sets a new password or deletes their account. The panel shows it once, and nobody can read it again, because the database keeps only a digest. A [guest](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) cannot make one.
