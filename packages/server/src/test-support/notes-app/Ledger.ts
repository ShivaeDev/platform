import { Context } from "effect";

// What the app itself noticed: who asked a policy and who reached a handler.
export class Ledger extends Context.Service<Ledger, string[]>()("@shivaedev/server/test/notes-app/Ledger") {}
