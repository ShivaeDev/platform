import { Random } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { defineService } from "@shivaedev/service/defineService.ts";
import { enter } from "#live-server/enter.ts";
import { initialize } from "#live-server/initialize.ts";
import { register } from "#live-server/register.ts";
import { resync } from "#live-server/resync.ts";
import { synced } from "#live-server/synced.ts";
import { whoIsHere } from "#live-server/whoIsHere.ts";

export const LiveServer = defineService({
	id: "@shivaedev/contract/LiveServer",
	initialize,
	methods: (state) => ({
		enter: enter(state),
		register: register(state),
		resync: resync(state),
		synced: synced(state),
		whoIsHere: whoIsHere(state),
	}),
	requires: [Reactivity.Reactivity, Random.Random],
});
