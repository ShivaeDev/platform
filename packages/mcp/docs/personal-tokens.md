# Let a program in without a sign-in

A script or a scheduled job cannot open your sign-in page. A person makes a personal token for it instead, and the program sends it with every call:

```sh
curl https://notes.example.com/mcp -H "Authorization: Bearer notes_pat_…" …
```

It works at `/mcp` and nowhere else, beside the programs that sign in, and gives the same tools.

1. Make a registration. The prefix starts every token of your app, so that people and secret scanners can tell what a stray one is:

   ```ts
   import { personalTokens } from "@shivaedev/identity/server/personalTokens.ts";
   import type { AppModule } from "@shivaedev/server/AppModule.ts";

   export const personalTokensRegistration = personalTokens({ prefix: "notes_pat_" }) satisfies AppModule;
   ```

   The endpoint takes the tokens from then on. `pnpm migrate` makes their table.

2. Name the contract in the browser, and put the ready panel on a page of yours, such as beside [the connected clients](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/disconnect.md):

   ```ts
   // src/client/api.ts
   import { PersonalTokens } from "@shivaedev/identity/generated/PersonalTokens.ts";

   export const { api, client } = connect({ ...contracts, account: Account, personalTokens: PersonalTokens });
   ```

   ```ts
   import { PersonalTokensPanel } from "@shivaedev/mcp/client/ui/PersonalTokensPanel.ts";

   h.section(h.h2("Personal tokens"), PersonalTokensPanel(h));
   ```

The panel makes a token under a name, shows it once with a button to copy it until the person leaves the page, and lists each one with the day it was made and last used. The database keeps only a digest, so nobody can read a token again.

A token does not expire. After **Remove** the program's next call is refused with `401`. A new password ends all tokens of the person, and so does deleting the account. While somebody is banned, theirs are refused. A guest cannot make one.
