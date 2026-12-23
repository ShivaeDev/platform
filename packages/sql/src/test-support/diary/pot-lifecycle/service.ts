import { defineService } from "@shivaedev/service/defineService.ts";
import { Pots } from "#test/diary/Pots.ts";
import { settlePot } from "#test/diary/pot-lifecycle/settle.ts";

export const PotLifecycle = defineService({
	id: "@shivaedev/sql/shared-pots/PotLifecycle",
	methods: () => ({ settlePot }),
	requires: [Pots],
});
