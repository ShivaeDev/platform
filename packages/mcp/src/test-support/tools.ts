import { Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { Identity } from "@shivaedev/identity/identity.ts";
import { Outage } from "#test/Outage.ts";
import { toolHandlers } from "#toolHandlers.ts";

export const Access = permission("admin.tools");
export const Roles = roleSet(role("admin", [Access.any]), role("user", []));
export class Refused extends Schema.TaggedError<Refused>()("Refused", { message: Schema.String }) {}
const Request = Schema.Struct({ count: Schema.Number, flags: Schema.Array(Schema.Boolean), message: Schema.String });
export const AdminAnswer = Schema.Struct({ caller: Schema.String, received: Request });
export const UserAnswer = Schema.Struct({ caller: Schema.String });
export const UserTools = Toolkit.make(Tool.make("whoami", { dependencies: [Identity], failure: Outage, success: UserAnswer }));
export const AdminTools = Toolkit.make(
	Tool.make("adminOnly", {
		dependencies: [Identity],
		failure: Outage,
		parameters: Schema.Struct({ request: Schema.optional(Request) }),
		success: AdminAnswer,
	}),
	Tool.make("refuse", { failure: Schema.Union([Refused, ServiceUnavailable, InternalServerError]) }),
);
class LedgerUnavailable extends Schema.TaggedError<LedgerUnavailable>()("LedgerUnavailable", { message: Schema.String }) {
	get isRetryable() {
		return true;
	}
}
class AuditBroken extends Schema.TaggedError<AuditBroken>()("AuditBroken", { message: Schema.String }) {}
export const SECRET = "postgres://ledger:hunter2@db.internal";
export const OutageTools = Toolkit.make(
	Tool.make("ledger", { failure: Outage }),
	Tool.make("audit", { failure: Outage }),
	Tool.make("reconcile", { failure: Outage }),
);
export const audiences = [
	{
		tools: McpServer.toolkit(UserTools).pipe(
			Layer.provide(toolHandlers(UserTools, { whoami: () => Effect.map(Identity, ({ id }) => ({ caller: id })) })),
		),
	},
	{
		permission: Access.any,
		tools: McpServer.toolkit(AdminTools).pipe(
			Layer.provide(
				toolHandlers(AdminTools, {
					adminOnly: ({ request }) => Effect.map(Identity, ({ id }) => ({ caller: id, received: request ?? { count: 0, flags: [], message: "" } })),
					refuse: () => Effect.fail(new Refused({ message: "Application refused" })),
				}),
			),
		),
	},
	{
		permission: Access.any,
		tools: McpServer.toolkit(OutageTools).pipe(
			Layer.provide(
				toolHandlers(OutageTools, {
					audit: () => Effect.fail(new AuditBroken({ message: `audit log at ${SECRET} is corrupt` })),
					ledger: () => Effect.fail(new LedgerUnavailable({ message: `${SECRET} refused the connection` })),
					reconcile: () => Effect.die(new Error(`${SECRET} returned a row the ledger cannot decode`)),
				}),
			),
		),
	},
];
