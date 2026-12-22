import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { defineService } from "@shivaedev/service/defineService.ts";
import { allows } from "#test/notes-app/coach-delegation/allows.ts";

export const CoachDelegation = defineService({
	id: "@shivaedev/server/test/notes-app/CoachDelegation",
	initialize: Effect.void,
	methods: () => ({ allows }),
	requires: [SqlClient.SqlClient],
});
