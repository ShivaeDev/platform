import { Effect, Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { nearestServices } from "@shivaedev/client/ui/nearestServices.ts";
import { noticeServices } from "@shivaedev/client/ui/noticeServices.ts";
import { PersonDrafts } from "@shivaedev/client/ui/PersonDrafts.ts";
import type { SendServices } from "@shivaedev/client/ui/Sending.ts";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";

const { client } = connect({});
const context = Layer.effectContext(AtomRegistry.AtomRegistry.use((registry) => AtomRegistry.getResult(registry, client.runtime)));

// What stands behind a page of `sessionApp`: commands, notices and the router. Here so that the uses run without a server.
export const services = noticeServices(() => "Something went wrong. Try again.", nearestServices<SendServices>()).pipe(
	Layer.provideMerge(
		Layer.mergeAll(
			GoTo.toLayer(() => Effect.void),
			context,
			Reactivity.layer,
			Layer.effect(PageRegistry, AtomRegistry.AtomRegistry),
			Layer.succeed(PersonDrafts, undefined),
		),
	),
	Layer.provideMerge(AtomRegistry.layer),
);
