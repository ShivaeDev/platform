import { Effect, Option } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";

// The application's own when it has one, so its open lists hear of the change; a script has none.
export const heldReactivity = Effect.flatMap(
	Effect.serviceOption(Reactivity.Reactivity),
	Option.match({ onNone: () => Reactivity.make, onSome: Effect.succeed }),
);
