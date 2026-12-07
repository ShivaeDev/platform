import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { SessionAuth } from "#client/module.ts";

export const auth: SessionAuth = { signOut: Atom.make(AsyncResult.initial<unknown, unknown>()) };
