# Acting for another person

For an app in which a coach works with a client's diary, or a parent with a child's account. The one who is signed in stays the caller, and the other one's data is what the operations work on.

## Say who may do it

Declare the rule once, in a file that the browser may load too. `service` names the service that answers for it, and `deny` makes what a refused caller receives:

```ts
import { Schema } from "effect";
import { delegatedSubject } from "@shivaedev/identity/subject.ts";

export class NotYourClient extends Schema.TaggedError<NotYourClient>()("NotYourClient", { client: Schema.String }) {}

export const actsAsCoach = delegatedSubject({
	service: "app/CoachDelegation",
	refusal: NotYourClient,
	deny: (client) => new NotYourClient({ client }),
});
```

Give it to every module that it covers, in place of `selfSubject`. Their operations do not change, because `(yield* Subject).id` is now the client:

```ts
export const Training = defineModule({ name: "training", operations: [Plan, SavePlan], subject: actsAsCoach, wire: trainingWire });
```

The answer is your own service with one method, `allows`:

```ts
// src/server/coach-delegation/allows.ts
import { Effect, Option } from "effect";
import { SqlClient } from "effect/sql";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import type { DelegationRequest } from "@shivaedev/identity/subject.ts";

export const allows = Effect.fn("CoachDelegation.allows")(function* ({ kind, subject }: DelegationRequest) {
	const coach = yield* CurrentViewer;
	if (Option.isNone(coach) || kind === "write") {
		return false;
	}
	const sql = yield* SqlClient.SqlClient;
	const assigned = yield* sql`select 1 from coach_assignments where coach = ${coach.value.id} and client = ${subject}`.pipe(Effect.orDie);
	return assigned.length > 0;
});
```

```ts
// src/server/coach-delegation/service.ts
import { SqlClient } from "effect/sql";
import { defineService } from "@shivaedev/service/defineService.ts";
import { allows } from "#server/coach-delegation/allows.ts";

export const CoachDelegation = defineService({
	id: "app/CoachDelegation",
	methods: () => ({ allows }),
	requires: [SqlClient.SqlClient],
});
```

Put `CoachDelegation.layer` into the `services` of a module's registration. An app without it does not compile.

This rule lets a coach read an assigned client's data and change none of it. `kind` is `"write"` for a command and `"read"` for everything else; `module` and `operation` say which call it is, for a rule that differs between them.

## Open the other person's data

Put [`<ActingFor subject={clientId}>`](https://github.com/ShivaeDev/platform/tree/main/packages/react#work-in-somebody-elses-data) around that part of the page. Everything it reads and saves in these modules is then theirs.

A page on Effect UI binds each module of `api` with `forSubject`, once for its queries and once for each form:

```ts
import { forSubject } from "@shivaedev/contract/forSubject.ts";

function addEntryFor(clientId: string) {
	return form(forSubject(api.diary, clientId).add, (entry, { save }) => [entry.text("What did they eat?"), save("Add")]);
}

export const ClientDiaryPage = page("/clients/:clientId/diary", {
	queries: ({ params }) => ({ entries: forSubject(api.diary, params.clientId).entries.query() }),
	rejections: { NotYourClient: () => ({ message: "This diary is not shared with you." }) },
	title: "Client's diary",
	view: (h, { entries, params }) => h.main(entryList(h, entries), addEntryFor(params.clientId)(h, {})),
	who: "signedIn",
});
```

**A form without `forSubject` saves into the coach's own diary,** and nothing warns of it. Let a story look at the client's page after the coach has saved.

- **Your own data needs no rule.** `allows` is not asked when the caller and the person are the same. A page for one's own data still has to say what `NotYourClient` shows, because it asks the same operations.
- **`SessionUser` stays the coach,** so a row can say who wrote it.
- **When the coach is no longer allowed,** the next request is refused. With the next change of the data, an open screen shows the refusal in its place, and the browser forgets its copy. For access that ends at a time, let `allows` ask [`isAhead`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#when-only-time-changes-the-answer), and the screen closes at that moment.
- **When access ends, so does every way back.** In the transaction that ends it, withdraw the open invitations between the two as well. Otherwise an older link lets the coach in again.
