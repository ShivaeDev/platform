import { Effect } from "effect";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";

// The type of a plain Command may ask for no service. The person's atoms are there all the same, because `ChosenPhotos` reads them.
export const personAtoms = Effect.flatMap(Effect.serviceOption(AtomRegistry), Effect.fromOption).pipe(Effect.orDie);
