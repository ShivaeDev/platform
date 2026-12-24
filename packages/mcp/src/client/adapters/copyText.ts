import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";

export const copyText = Atom.fn<string>()((text) => Effect.tryPromise(() => navigator.clipboard.writeText(text)));
