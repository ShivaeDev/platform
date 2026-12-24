import { Deferred, Effect, Layer, Queue, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { Identity, SessionUser, SessionUserWithProviderAccounts } from "@shivaedev/identity/identity.ts";
import { Answer } from "#test/Answer.ts";
import type { Desk } from "#test/Desk.ts";
import { Outage } from "#test/Outage.ts";
import { toolHandlers } from "#toolHandlers.ts";

export const Access = permission("admin.tools");
export const Roles = roleSet(role("admin", [Access.any]), role("user", []));

class Refused extends Schema.TaggedError<Refused>()("Refused", { message: Schema.String }) {}
class LedgerUnavailable extends Schema.TaggedError<LedgerUnavailable>()("LedgerUnavailable", { message: Schema.String }) {
	get isRetryable() {
		return true;
	}
}
class AuditBroken extends Schema.TaggedError<AuditBroken>()("AuditBroken", { message: Schema.String }) {}

const Notice = Schema.Struct({ copies: Schema.Number, flags: Schema.Array(Schema.Boolean), text: Schema.String });
export const ToolAnswer = Schema.Union([
	Answer,
	Schema.Struct({ after: Schema.String, before: Schema.String }),
	Schema.Struct({ by: Schema.String, published: Notice }),
]);
const SECRET = "postgres://ledger:hunter2@db.internal";

const MemberTools = Toolkit.make(
	Tool.make("whoami", { dependencies: [Identity], failure: Outage, success: Answer }),
	Tool.make("accounts", {
		dependencies: [SessionUserWithProviderAccounts],
		failure: Outage,
		success: Answer,
	}),
	Tool.make("meet", {
		dependencies: [Identity, SessionUser],
		failure: Outage,
		success: Schema.Struct({ after: Schema.String, before: Schema.String }),
	}),
	Tool.make("readFile", { failure: Outage, parameters: Schema.Struct({ slowly: Schema.optional(Schema.Boolean) }), success: Answer }),
);
const AdminTools = Toolkit.make(
	Tool.make("publish", {
		dependencies: [Identity],
		failure: Schema.Union([Refused, ServiceUnavailable, InternalServerError]),
		parameters: Schema.Struct({ notice: Schema.optional(Notice) }),
		success: Schema.Struct({ by: Schema.String, published: Notice }),
	}),
	Tool.make("ledger", { failure: Outage }),
	Tool.make("audit", { failure: Outage }),
	Tool.make("reconcile", { failure: Outage }),
);

const caller = Effect.all([Identity, SessionUser]).pipe(Effect.map(([{ id }, { email }]) => `${id}, ${email}`));

function turnFile({ file }: Desk, state: Desk["file"]["state"]) {
	return Effect.sync(() => {
		file.state = state;
	});
}

function openFile(desk: Desk) {
	return Effect.acquireRelease(turnFile(desk, "open"), () => Effect.andThen(turnFile(desk, "closed"), Deferred.succeed(desk.fileClosed, undefined)));
}

function memberTools(desk: Desk) {
	return McpServer.toolkit(MemberTools).pipe(
		Layer.provide(
			toolHandlers(MemberTools, {
				accounts: Effect.fnUntraced(function* () {
					const accounts = yield* (yield* SessionUserWithProviderAccounts).providerAccounts;
					return { text: accounts.map(({ accountId, providerId }) => `${accountId} at ${providerId}`).join(", ") };
				}),
				meet: Effect.fnUntraced(function* () {
					const before = yield* caller;
					yield* Queue.offer(desk.meeting, before);
					yield* Deferred.await(desk.meetingEnds);
					return { after: yield* caller, before };
				}),
				readFile: Effect.fnUntraced(function* ({ slowly = false }) {
					yield* openFile(desk);
					yield* Deferred.succeed(desk.fileOpened, undefined);
					return slowly ? yield* Effect.never : { text: "file contents" };
				}, Effect.scoped),
				whoami: () => Effect.map(Identity, ({ id }) => ({ text: id })),
			}),
		),
	);
}

const adminTools = McpServer.toolkit(AdminTools).pipe(
	Layer.provide(
		toolHandlers(AdminTools, {
			audit: () => Effect.fail(new AuditBroken({ message: `audit log at ${SECRET} is corrupt` })),
			ledger: () => Effect.fail(new LedgerUnavailable({ message: `${SECRET} refused the connection` })),
			publish: Effect.fnUntraced(function* ({ notice }) {
				if (notice === undefined) {
					return yield* new Refused({ message: "Write a notice first" });
				}
				return { by: (yield* Identity).id, published: notice };
			}),
			reconcile: () => Effect.die(new Error(`${SECRET} returned a row the ledger cannot decode`)),
		}),
	),
);

export function audiences(desk: Desk) {
	return [{ tools: memberTools(desk) }, { permission: Access.any, tools: adminTools }];
}
