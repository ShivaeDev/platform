import { Effect, Layer, Redacted, Schema, Struct } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Rpc, RpcGroup } from "effect/rpc";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { Conflict, InternalServerError } from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { servedHandlers } from "@shivaedev/server/servedHandlers.ts";
import { RequestId } from "#identity.ts";
import { RequestTracing } from "#middleware.ts";

const STORAGE_ERROR = "Storage failed with password=storage-plaintext";
const faults = {
	"crashes": () => Effect.die(new Error(STORAGE_ERROR)),
	"fails": () => Effect.fail(new Error(STORAGE_ERROR)),
	"fails with plain text": () => Effect.fail(STORAGE_ERROR),
} as const;

export type StorageFault = keyof typeof faults;

const Registration = Schema.Struct({
	devices: Schema.Array(Schema.Struct({ name: Schema.String, refreshToken: Schema.String })),
	email: Schema.String,
	note: Schema.Redacted(Schema.String),
	password: Schema.String,
	profile: Schema.Struct({ apiKey: Schema.String, nickname: Schema.String }),
});

const Accounts = RpcGroup.make(
	Rpc.make("Echo", { success: Schema.String }),
	Rpc.make("Register", { error: Conflict, payload: Registration }),
	Rpc.make("Crash", { payload: Registration }),
	Rpc.make("AskOutside", { error: Schema.String }),
).middleware(RequestTracing);

const Profiles = RpcGroup.make(
	Rpc.make("Save", { error: InternalServerError, payload: { storage: Schema.Literals(Struct.keys(faults)) } }),
).middleware(RequestTracing);

export const Api = Accounts.merge(Profiles);

export const SECRETS = [
	"cause-plaintext",
	"defect-plaintext",
	"key-plaintext",
	"note-plaintext",
	"password-plaintext",
	"refresh-plaintext",
	"storage-plaintext",
] as const;

export const registration = {
	devices: [{ name: "phone", refreshToken: "refresh-plaintext" }],
	email: "alice@example.test",
	note: Redacted.make("note-plaintext"),
	password: "password-plaintext",
	profile: { apiKey: "key-plaintext", nickname: "alice" },
};

function leakyDefect() {
	return Object.assign(new Error("The mailer broke: password=defect-plaintext", { cause: { reason: "nested", token: "cause-plaintext" } }), {
		apiKey: "key-plaintext",
	});
}

export const handlers = [
	Accounts.toLayer({
		AskOutside: () => Effect.fail("upstream rate limit"),
		Crash: () => Effect.die(leakyDefect()),
		Echo: () => Effect.andThen(Effect.logInfo("echo"), RequestId),
		Register: () => Effect.fail(new Conflict({ field: "email", message: "Email already registered" })),
	}),
	servedHandlers(
		Profiles,
		rpcHandlers(Profiles, {
			Save: ({ storage }): Effect.Effect<never, Error | string> => faults[storage](),
		}),
	).pipe(Layer.provide(liveServerLayer.pipe(Layer.provide(Reactivity.layer)))),
] as const;
