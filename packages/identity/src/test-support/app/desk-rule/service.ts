import { defineService } from "@shivaedev/service/defineService.ts";
import { UserDirectory } from "#server/UserDirectory.ts";
import { allows } from "#test/app/desk-rule/allows.ts";

export const DeskRule = defineService({
	id: "@shivaedev/identity/test/app/DeskRule",
	methods: () => ({ allows }),
	requires: [UserDirectory],
});
