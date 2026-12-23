import { Effect } from "effect";
import { defineService } from "#defineService.ts";

defineService({
	id: "@shivaedev/service/invalid/MethodValue",
	methods: () => ({ value: Effect.succeed("value") }),
	requires: [],
});
