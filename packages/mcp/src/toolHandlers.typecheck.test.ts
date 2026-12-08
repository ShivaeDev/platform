import { Context, Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { toolHandlers } from "#toolHandlers.ts";

const Outage = Schema.Union([ServiceUnavailable, InternalServerError]);
const Declared = Toolkit.make(Tool.make("declared", { failure: Outage }));
const Silent = Toolkit.make(Tool.make("silent"));
const Retryable = Toolkit.make(Tool.make("retryable", { failure: ServiceUnavailable }));
const Unexpected = Toolkit.make(Tool.make("unexpected", { failure: InternalServerError }));

toolHandlers(Declared, { declared: () => Effect.fail(new Error("any failure reaches the boundary")) });

// @ts-expect-error A tool without a failure schema would answer with McpServer's fixed text.
toolHandlers(Silent, { silent: () => Effect.void });

// @ts-expect-error A tool must declare InternalServerError as well as ServiceUnavailable.
toolHandlers(Retryable, { retryable: () => Effect.void });

// @ts-expect-error A tool must declare ServiceUnavailable as well as InternalServerError.
toolHandlers(Unexpected, { unexpected: () => Effect.void });

class Ledger extends Context.Service<Ledger, { readonly total: Effect.Effect<number> }>()("@shivaedev/mcp/story/Ledger") {}
const Totals = Toolkit.make(Tool.make("total", { failure: Outage, success: Schema.Number }));

// @ts-expect-error A handler reads only the services its tool lists in its dependencies.
toolHandlers(Totals, { total: () => Effect.flatMap(Ledger, ({ total }) => total) });
