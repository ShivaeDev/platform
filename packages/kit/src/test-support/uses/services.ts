import { Effect, Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import { withServices } from "@shivaedev/client/adapters/withServices.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { noticeCorner } from "@shivaedev/client/ui/noticeCorner.ts";
import { noticeServices } from "@shivaedev/client/ui/noticeServices.ts";
import { noticeView } from "@shivaedev/client/ui/noticeView.ts";
import { PersonDrafts } from "@shivaedev/client/ui/PersonDrafts.ts";
import type { SendServices } from "@shivaedev/client/ui/Sending.ts";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";

const { client } = connect({});
const context = Layer.effectContext(AtomRegistry.AtomRegistry.use((registry) => AtomRegistry.getResult(registry, client.runtime)));

// What stands behind a page of `sessionApp`: commands, notices and the router. Here so that the uses run without a server.
export const Corner = noticeCorner(noticeView, undefined);
export const services = noticeServices(() => "Something went wrong. Try again.", withServices<SendServices>()).pipe(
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
