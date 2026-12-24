import { Context } from "effect";

// The name of every operation that the app serves and the host counts, so the overview also shows what nobody uses.
export class AppOperations extends Context.Service<AppOperations, readonly string[]>()("@shivaedev/admin/AppOperations") {}
