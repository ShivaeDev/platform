# Acting for another person

For an app in which a coach works with a client's diary, or a parent with a child's account. The one who is signed in stays the caller, and the other one's data is what the operations work on.

## Say who may do it

Declare the rule once, in a file that the browser may load too. `service` names the service that answers for it, and `deny` makes what a refused caller receives:

```ts
import { Schema } from "effect";
import { delegatedSubject } from "@shivaedev/identity/subject.ts";

export class NotYourClient extends Schema.TaggedError<NotYourClient>()("NotYourClient", { client: Schema.String }) {}

export const actsAsCoach = delegatedSubject({
	deny: (client) => new NotYourClient({ client }),
	refusal: NotYourClient,
	service: "app/CoachDelegation",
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

Put `CoachDelegation.layer` into the `services` of a module's registration.

This rule lets a coach read an assigned client's data and change none of it. `kind` is `"write"` for a command and `"read"` for everything else; `module` and `operation` say which call it is, for a rule that differs between them.

`allows` is not asked when the caller and the person are the same, and `SessionUser` stays the coach, so a row can say who wrote it.

## Open the other person's data

On Effect UI you [say it with each operation](https://github.com/ShivaeDev/platform/tree/main/packages/client#work-in-somebody-elses-data), as `api.diary.of(clientId)` or `api.diary.mine`. In React, put [`<ActingFor subject={clientId}>`](https://github.com/ShivaeDev/platform/tree/main/packages/react#work-in-somebody-elses-data) around that part of the page.

## End the access

When the coach is no longer allowed, the next request is refused, and with the next change of the data an open screen shows the refusal in its place.

- **Access that ends at a time** needs [`isAhead`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#when-only-time-changes-the-answer) in `allows`, or a screen that is open at that moment stays.
- **Withdraw the open invitations between the two in the same transaction.** Otherwise an older link lets the coach in again.
