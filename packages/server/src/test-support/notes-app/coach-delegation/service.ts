import { SqlClient } from "effect/sql";
import { defineService } from "@shivaedev/service/defineService.ts";
import { allows } from "#test/notes-app/coach-delegation/allows.ts";

export const CoachDelegation = defineService({
	id: "@shivaedev/server/test/notes-app/CoachDelegation",
	methods: () => ({ allows }),
	requires: [SqlClient.SqlClient],
});
