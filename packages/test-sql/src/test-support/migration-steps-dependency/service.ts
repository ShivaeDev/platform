import { defineService } from "@shivaedev/service/defineService.ts";

export const MigrationStepsDependency = defineService({
	id: "@shivaedev/test-sql/MigrationStepsDependency",
	methods: () => ({}),
	requires: [],
});
export type MigrationStepsDependency = typeof MigrationStepsDependency.Identifier;
