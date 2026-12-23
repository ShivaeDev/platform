import { defineService } from "@shivaedev/service/defineService.ts";

export const Missing = defineService({
	id: "@shivaedev/test-sql/types/Missing",
	methods: () => ({}),
	requires: [],
});
export type Missing = typeof Missing.Identifier;
