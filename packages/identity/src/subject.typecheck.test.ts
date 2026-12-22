import { Effect, type Layer, Option, Schema } from "effect";
import { Rpc, type RpcGroup } from "effect/rpc";
import { expectTypeOf } from "vitest";
import { contract } from "@shivaedev/contract/contract.ts";
import { command } from "@shivaedev/contract/operation.ts";
import type { subjectLayers } from "@shivaedev/contract/subjectLayers.ts";
import type { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import type { DelegationRuleMissing } from "#DelegationRuleMissing.ts";
import { Identity, SessionUser } from "#identity.ts";
import type { IdentityFailures } from "#middleware.ts";
import { recheckEachUpdate } from "#server/recheckEachUpdate.ts";
import type { SessionShape } from "#server/session.ts";
import { delegatedSubject, Subject, type SubjectId, type SubjectResolver, selfSubject } from "#subject.ts";

type Automatic = InternalServerError | ServiceUnavailable;

class CannotAct extends Schema.TaggedError<CannotAct>()("CannotAct", { account: Schema.String }) {}
const write = command("write", { invalidates: () => [] });
const Own = contract("own", { commands: [write], subject: selfSubject });
const service = Effect.gen(function* () {
	expectTypeOf((yield* Subject).id).toEqualTypeOf<SubjectId>();
	yield* Identity;
	yield* SessionUser;
});
const own: Layer.Layer<never> = Own.application.toLayer({ "own.write": () => service });
const Plain = contract("plain", { commands: [write] });
// @ts-expect-error A contract without a subject cannot supply the service's request context.
const missing: Layer.Layer<never> = Plain.application.toLayer({ "plain.write": () => service });
// @ts-expect-error An unchecked client id is not an authorized subject id.
const unchecked: SubjectId = "alice";
expectTypeOf<Rpc.ErrorExit<Rpc.ExtractTag<RpcGroup.Rpcs<typeof Own>, "own.write">>>().toEqualTypeOf<IdentityFailures | Automatic>();
expectTypeOf<Rpc.Payload<Rpc.ExtractTag<RpcGroup.Rpcs<typeof Own>, "own.write">>>().toEqualTypeOf<void>();
void [own, missing, unchecked];

expectTypeOf<Layer.Services<ReturnType<typeof subjectLayers<RpcGroup.Rpcs<typeof Own>>>>>().toEqualTypeOf<SubjectResolver>();

expectTypeOf<Rpc.ServicesServer<RpcGroup.Rpcs<typeof Own>>>().toEqualTypeOf<never>();
expectTypeOf<Rpc.ServicesClient<RpcGroup.Rpcs<typeof Own>>>().toEqualTypeOf<never>();

const lookup = Effect.succeed(Option.none<SessionShape>());
recheckEachUpdate<SessionShape, never, never>(Rpc.make("read"), "alice", lookup);

const Coached = contract("coached", {
	commands: [write],
	subject: delegatedSubject({ deny: (account) => new CannotAct({ account }), refusal: CannotAct, service: "app/CoachRule" }),
});
const coached: Layer.Layer<never> = Coached.application.toLayer({ "coached.write": () => service });
void coached;
expectTypeOf<Rpc.ErrorExit<Rpc.ExtractTag<RpcGroup.Rpcs<typeof Coached>, "coached.write">>>().toEqualTypeOf<
	IdentityFailures | CannotAct | Automatic
>();
// The rule's service is a requirement of the subject's Layer, so a host that does not provide it is rejected by the compiler.
expectTypeOf<Layer.Services<ReturnType<typeof subjectLayers<RpcGroup.Rpcs<typeof Coached>>>>>().toEqualTypeOf<SubjectResolver | "app/CoachRule">();
const Combined = Own.merge(Coached);
expectTypeOf<Layer.Services<ReturnType<typeof subjectLayers<RpcGroup.Rpcs<typeof Combined>>>>>().toEqualTypeOf<SubjectResolver | "app/CoachRule">();
expectTypeOf<Layer.Error<ReturnType<typeof subjectLayers<RpcGroup.Rpcs<typeof Coached>>>>>().toEqualTypeOf<DelegationRuleMissing>();
// @ts-expect-error A refusal must match the declared error schema.
delegatedSubject({ deny: () => ({ _tag: "Other" }), refusal: CannotAct, service: "app/CoachRule" });
