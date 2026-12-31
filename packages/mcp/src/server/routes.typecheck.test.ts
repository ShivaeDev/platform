import { Context, Effect, type Layer, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import type { HttpRouter } from "effect/http";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { mcpTools } from "#mcpTools.ts";
import { mcpRoutes } from "#server/routes.ts";

class Notes extends Context.Service<Notes, { readonly title: Effect.Effect<string> }>()("@shivaedev/mcp/story/Notes") {}
class Ledger extends Context.Service<Ledger, { readonly total: Effect.Effect<number> }>()("@shivaedev/mcp/story/Ledger") {}

const Outage = Schema.Union([ServiceUnavailable, InternalServerError]);
const NoteTools = Toolkit.make(Tool.make("title", { failure: Outage, success: Schema.String }));
const LedgerTools = Toolkit.make(Tool.make("total", { failure: Outage, success: Schema.Number }));
const noteTools = mcpTools(NoteTools, { title: () => Effect.flatMap(Notes, ({ title }) => title) });
const ledgerTools = mcpTools(LedgerTools, { total: () => Effect.flatMap(Ledger, ({ total }) => total) });

const routes = mcpRoutes({
	audiences: [{ tools: noteTools }, { tools: ledgerTools }],
	name: "Story app",
	path: "/mcp",
	resourceMetadataUrl: "https://app.test/.well-known/oauth-protected-resource/mcp",
	version: "1",
});

type Needs<TService> = HttpRouter.HttpRouter | HttpRouter.Request<"Error", unknown> | HttpRouter.Request<"Requires", SessionPolicy | TService>;
function serves<TService>(_routes: Layer.Layer<never, unknown, Needs<TService>>) {
	return true;
}

serves<Ledger | Notes>(routes);

// @ts-expect-error A host without the ledger does not serve a tool that reads it.
serves<Notes>(routes);
