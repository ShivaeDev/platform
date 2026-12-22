import { defineService } from "@shivaedev/service/defineService.ts";
import { Ledger } from "#test/notes-app/ledger.ts";
import { initialize } from "#test/notes-app/visit/initialize.ts";
import { read } from "#test/notes-app/visit/read.ts";

export const visitService = defineService({
	id: "@shivaedev/server/test/notes-app/Visit",
	initialize,
	methods: (visit) => ({ read: read(visit) }),
	requires: [Ledger],
});
