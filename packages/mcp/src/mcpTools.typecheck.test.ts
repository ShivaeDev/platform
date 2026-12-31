import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { mcpTools } from "#mcpTools.ts";

const Outage = Schema.Union([ServiceUnavailable, InternalServerError]);
const Declared = Toolkit.make(Tool.make("declared", { failure: Outage }));
const Silent = Toolkit.make(Tool.make("silent"));
const Retryable = Toolkit.make(Tool.make("retryable", { failure: ServiceUnavailable }));
const Unexpected = Toolkit.make(Tool.make("unexpected", { failure: InternalServerError }));

mcpTools(Declared, { declared: () => Effect.fail(new Error("any failure reaches the boundary")) });

// @ts-expect-error A tool without a failure schema would answer with McpServer's fixed text.
mcpTools(Silent, { silent: () => Effect.void });

// @ts-expect-error A tool must declare InternalServerError as well as ServiceUnavailable.
mcpTools(Retryable, { retryable: () => Effect.void });

// @ts-expect-error A tool must declare ServiceUnavailable as well as InternalServerError.
mcpTools(Unexpected, { unexpected: () => Effect.void });
