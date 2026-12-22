import { Context } from "effect";

// What the app itself noticed: who asked a policy, who reached a handler, and what was built for them.
export class Ledger extends Context.Service<Ledger, string[]>()("@shivaedev/server/test/notes-app/Ledger") {}
