import { Effect, Layer, Redacted, Schema, Struct } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Rpc, RpcGroup } from "effect/rpc";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import {
	BadRequest,
	Conflict,
	Forbidden,
	InternalServerError,
	NotFound,
	PreconditionFailed,
	ServiceUnavailable,
	TooManyRequests,
} from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { servedHandlers } from "@shivaedev/server/servedHandlers.ts";
import { RequestId } from "#identity.ts";
import { RequestTracing } from "#middleware.ts";

export class Invalid extends Schema.TaggedError<Invalid>()("Invalid", { field: Schema.Literals(["title"]), message: Schema.String }) {}

const rejections = {
	"a bad request on a field": () => new BadRequest({ field: "name", message: "Name is required" }),
	"a bad request on the whole form": () => new BadRequest({ message: "Malformed" }),
	"a conflict on a field": () => new Conflict({ field: "name", message: "Name is taken" }),
	"a failed precondition": () => new PreconditionFailed({ message: "Profile changed" }),
	"a forbidden change": () => new Forbidden({ message: "No" }),
	"a missing profile": () => new NotFound({ message: "No profile" }),
	"an app-defined field error": () => new Invalid({ field: "title", message: "Too long" }),
	"storage that is unavailable": () => new ServiceUnavailable({ message: "Storage is unavailable" }),
	"too many requests": () => new TooManyRequests({ message: "Slow down" }),
} as const;
const STORAGE_ERROR = "Storage failed with password=storage-plaintext";
const faults = {
	"crashes": () => Effect.die(new Error(STORAGE_ERROR)),
	"fails": () => Effect.fail(new Error(STORAGE_ERROR)),
	"fails with plain text": () => Effect.fail(STORAGE_ERROR),
} as const;

export type Rejection = keyof typeof rejections;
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
	Rpc.make("Rename", {
		error: Schema.Union([NotFound, BadRequest, Conflict, Forbidden, PreconditionFailed, ServiceUnavailable, TooManyRequests, Invalid]),
		payload: { rejectWith: Schema.Literals(Struct.keys(rejections)) },
	}),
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
			Rename: ({ rejectWith }) => Effect.fail(rejections[rejectWith]()),
			Save: ({ storage }): Effect.Effect<never, Error | string> => faults[storage](),
		}),
	).pipe(Layer.provide(liveServerLayer.pipe(Layer.provide(Reactivity.layer)))),
] as const;
