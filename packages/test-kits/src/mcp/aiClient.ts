import { Cause, Effect, ErrorReporter, Layer, Logger, LogLevel, Predicate, type Scope } from "effect";
import { McpProtocol, type McpSchema, McpServer, McpTest } from "effect/ai";
import {
	Identity,
	LinkedAccounts,
	type ProviderAccountValue,
	SessionUser,
	type SessionUserValue,
	type SignedIn,
} from "@shivaedev/identity/identity.ts";
import { CallingProgram } from "@shivaedev/mcp/CallingProgram.ts";
import { audienceTools } from "@shivaedev/mcp/server/audienceTools.ts";
import type { AnyAudience } from "@shivaedev/mcp/server/routes.ts";
import { toolText } from "#mcp/toolText.ts";

export type ToolAnswer = { readonly answer: unknown } | { readonly cause?: string; readonly refused: string };

export interface AiClient {
	readonly calls: (tool: string, parameters?: Readonly<Record<string, unknown>>) => Effect.Effect<ToolAnswer, McpSchema.InputRequired>;
	readonly tools: () => Effect.Effect<readonly string[], McpSchema.McpError>;
}

export interface AiClientPerson extends SessionUserValue {
	readonly providerAccounts?: readonly ProviderAccountValue[];
}

export interface AiClientProgram {
	readonly id: string;
	readonly name: string | null;
}

type AppServices<R> = Exclude<McpServer.McpRequest.Only<"Requires", R> | McpServer.McpRequest.Without<R>, McpServer.McpServer | Scope.Scope>;

const CALL = "@shivaedev/test-kits/call";
const CLAUDE: AiClientProgram = { id: "claude", name: "Claude" };

// A client is never told why a tool broke. The app reports or logs the cause, and the answer carries it for the author of the story.
function hearsCauses(heard: (cause: string) => void) {
	const logger = Logger.make(({ cause, logLevel }) => {
		if (cause.reasons.length > 0 && LogLevel.isGreaterThanOrEqualTo(logLevel, "Warn")) {
			heard(Cause.pretty(cause));
		}
	});
	const reporter = ErrorReporter.make(({ error, severity }) => {
		if (LogLevel.isGreaterThanOrEqualTo(severity, "Error")) {
			heard(Cause.pretty(Cause.die(error)));
		}
	});
	return Layer.merge(Logger.layer([logger], { mergeWithExisting: true }), ErrorReporter.layer([reporter], { mergeWithExisting: true }));
}

const connect = Effect.fnUntraced(function* (
	tools: Layer.Layer<never, unknown, unknown>,
	person: AiClientPerson | undefined,
	program: AiClientProgram = CLAUDE,
) {
	const causes = new Map<unknown, string>();
	const signedIn = McpServer.middleware(
		(call, { requestContext }) => {
			const id = requestContext.requestMetadata?.[CALL];
			const reported = call.pipe(Effect.provide(hearsCauses((cause) => causes.set(id, cause))));
			if (person === undefined) {
				return reported;
			}
			const { providerAccounts = [], ...user } = person;
			return reported.pipe(
				Effect.provideService(CallingProgram, program),
				Effect.provideService(Identity, { id: user.id }),
				Effect.provideService(SessionUser, user),
				Effect.provideService(LinkedAccounts, { list: Effect.succeed(providerAccounts) }),
			);
		},
		{ global: true },
	);
	const client = yield* McpTest.makeClient(Layer.merge(tools, signedIn), { protocols: [McpProtocol.v2026_07_28] });
	let calls = 0;
	return {
		calls: (tool: string, parameters: Readonly<Record<string, unknown>> = {}) =>
			Effect.suspend(() => {
				calls += 1;
				const id = calls;
				function refused(reason: string) {
					const cause = causes.get(id);
					return cause === undefined ? { refused: reason } : { cause, refused: reason };
				}
				return client.callTool({ _meta: { [CALL]: id }, arguments: parameters, name: tool }).pipe(
					Effect.map((result) => (result.isError === true ? refused(toolText(result)) : { answer: result.structuredContent ?? toolText(result) })),
					Effect.catchIf(
						(error): error is McpSchema.McpError => !Predicate.isTagged(error, "InputRequired"),
						(error) => Effect.succeed(refused(error.message)),
					),
				);
			}),
		tools: () => Effect.map(client.listTools(), (listed) => listed.tools.map(({ name }) => name)),
	};
});

export function aiClient<TAudience extends AnyAudience>(
	audiences: readonly TAudience[],
	person: AiClientPerson,
	program?: AiClientProgram,
): Effect.Effect<
	AiClient,
	Layer.Error<TAudience["tools"]>,
	Exclude<AppServices<Layer.Services<TAudience["tools"]>>, CallingProgram | SignedIn> | Scope.Scope
>;
export function aiClient(audiences: readonly AnyAudience[], person: AiClientPerson, program?: AiClientProgram) {
	return connect(audienceTools(audiences), person, program);
}

export function localAiClient<E, R>(tools: Layer.Layer<never, E, R>): Effect.Effect<AiClient, E, AppServices<R> | Scope.Scope>;
export function localAiClient(tools: Layer.Layer<never, unknown, unknown>) {
	return connect(tools, undefined);
}
