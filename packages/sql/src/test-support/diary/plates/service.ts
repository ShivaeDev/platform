import { defineService } from "@shivaedev/service/defineService.ts";
import { Pots } from "#test/diary/Pots.ts";
import { addPortion } from "#test/diary/plates/addPortion.ts";
import { loadPot } from "#test/diary/plates/loadPot.ts";

export const Plates = defineService({
	id: "@shivaedev/sql/shared-pots/Plates",
	methods: () => ({ addPortion, loadPot }),
	requires: [Pots],
});
