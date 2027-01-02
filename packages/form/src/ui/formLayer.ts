import { Context, Effect, Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { nearestServices } from "@shivaedev/client/ui/nearestServices.ts";
import { noticeServices } from "@shivaedev/client/ui/noticeServices.ts";
import { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { WaitBeforeRead } from "@shivaedev/client/ui/WaitBeforeRead.ts";
import { WaitBeforeShown } from "@shivaedev/client/ui/WaitBeforeShown.ts";
import { draftsOf } from "#ui/alone/draftsOf.ts";
import { noticeMount } from "#ui/alone/noticeMount.ts";
import { untoldFailures } from "#ui/alone/untoldFailures.ts";

const services = noticeMount.pipe(
	Layer.provideMerge(noticeServices(({ message }) => message, nearestServices<AtomRegistry.AtomRegistry | Reactivity.Reactivity>())),
	Layer.provide([GoTo.byAnchor, untoldFailures, AtomRegistry.layer, Reactivity.layer]),
);
// Without this the app's own toasts would show in this corner.
const sends = Layer.effectContext(Effect.map(Layer.build(services), Context.pick(SendCommand, WaitBeforeRead, WaitBeforeShown)));

interface FormLayerOptions {
	// Whose unsaved text this device keeps. With `null` it keeps none.
	readonly person: string | null;
}

export function formLayer({ person }: FormLayerOptions): Layer.Layer<SendCommand> {
	return Layer.merge(sends, draftsOf(person));
}
