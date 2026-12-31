import { Context, Effect, Layer, Option } from "effect";
import type { Rpc } from "effect/rpc";
import { unauthorized } from "@shivaedev/access/refusal.ts";
import { DefinedModule } from "@shivaedev/contract/defineModule.ts";
import { operationKind } from "@shivaedev/contract/operationKind.ts";
import { subjectHeader } from "@shivaedev/contract/subjectHeader.ts";
import { Identity } from "#identity.ts";
import { type Call, guarded } from "#server/guarded.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { type DelegationRequest, type DelegationRule, Subject, SubjectId, type SubjectMiddleware, SubjectResolver } from "#subject.ts";

function delegationRequest(rpc: Rpc.AnyWithProps, subject: SubjectId): DelegationRequest {
	const module = Option.getOrElse(Context.getOption(rpc.annotations, DefinedModule), () => rpc._tag.slice(0, rpc._tag.lastIndexOf(".")));
	return { kind: operationKind(rpc), module, operation: rpc._tag.slice(module.length + 1), subject };
}

function acts(id: string) {
	return Context.make(Subject, { id: SubjectId(id) });
}

const self = guarded(() => Effect.map(Identity, ({ id }) => acts(id)));

// The one place that decides whether an actor may act for a subject.
function delegated<E>(rule: DelegationRule<E>, deny: (id: string) => E) {
	return guarded(
		Effect.fnUntraced(function* ({ headers, rpc }: Call) {
			const { id: actor } = yield* Identity;
			// The subject is the only header taken from the call's own message, where anybody can write what they like: it names what to
			// act on, and the rule decides whether that is allowed. Session, origin and cookies come from the request itself.
			const subject = subjectHeader(headers) ?? actor;
			if (subject !== actor && !(yield* rule.allows(delegationRequest(rpc, SubjectId(subject))))) {
				return yield* Effect.fail(deny(subject));
			}
			return acts(subject);
		}),
	);
}

export function subjectResolverLayer() {
	return Layer.effect(
		SubjectResolver,
		Effect.map(Effect.serviceOption(SessionPolicy), (sessions) => {
			function resolved<E>(guard: SubjectMiddleware<E, SessionPolicy>): SubjectMiddleware<E> {
				return (effect, call) =>
					Option.isSome(sessions) ? guard(effect, call).pipe(Effect.provideService(SessionPolicy, sessions.value)) : Effect.fail(unauthorized());
			}
			return {
				delegated: <E>(rule: DelegationRule<E>, deny: (id: string) => E) => resolved(delegated(rule, deny)),
				self: resolved(self),
			};
		}),
	);
}
