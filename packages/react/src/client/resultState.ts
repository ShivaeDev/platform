import { RegistryContext, useAtomRefresh, useAtomSet, useAtomValue } from "@effect/atom-react";
import { Cause, Option, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useContext, useEffect, useState } from "react";
import { type ActionOptions, type OperationActionOptions, useActionSource } from "#client/actionCompletion.ts";
import type { BoundOperation } from "#client/boundOperation.ts";
import type { FailureChoices, FailuresChecked } from "#client/failures.ts";
import { useSessionRecheck } from "#client/sessionBoundary.ts";
import { useActionResult } from "#client/useActionResult.ts";
import { useFinishedWork } from "#client/useFinishedWork.ts";
import { usePermissionFailure } from "#client/usePermissionFailure.ts";
import { useRefreshFailures } from "#client/useRefreshFailures.ts";
import { firstUnauthorized } from "#sessionRecheck.ts";

export interface ResultState<A, E> {
	readonly cause: Option.Option<Cause.Cause<E>>;
	readonly data: Option.Option<A>;
	readonly pending: boolean;
	readonly refreshing: boolean;
	readonly result: AsyncResult.AsyncResult<A, E>;
}
function state<A, E>(result: AsyncResult.AsyncResult<A, E>, data: Option.Option<A>, cause: Option.Option<Cause.Cause<E>>): ResultState<A, E> {
	return {
		cause,
		data,
		pending: result.waiting,
		refreshing: result.waiting && Option.isSome(data),
		result,
	};
}
function useRecheckOnUnauthorized<A, E>(result: AsyncResult.AsyncResult<A, E>): void {
	const recheck = useSessionRecheck();
	useEffect(() => {
		if (AsyncResult.isFailure(result) && Option.exists(Cause.findErrorOption(result.cause), firstUnauthorized)) {
			recheck();
		}
	}, [recheck, result]);
}
export interface QueryState<A, E> extends ResultState<A, E> {
	readonly denied: boolean;
	readonly refresh: () => void;
	readonly refusal: Option.Option<Exclude<E, { readonly _tag: "RpcClientError" }>>;
	readonly stale: boolean;
}
export interface QueryOptions {
	readonly keepPreviousData?: boolean;
}
interface HeldQuery<A, E> {
	readonly atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>;
	readonly data: Option.Option<A>;
	readonly dataAtom: Atom.Atom<AsyncResult.AsyncResult<A, E>>;
	readonly keepPreviousData: boolean;
	readonly registry: AtomRegistry.AtomRegistry;
	readonly result: AsyncResult.AsyncResult<A, E>;
}
export function useQuery<A, E>(atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>, options: QueryOptions = {}): QueryState<A, E> {
	return useQueryState(atom, options);
}
interface ShownQuery extends QueryOptions, Pick<FailureChoices, "failures"> {
	readonly loaded?: boolean;
}
export function useQueryState<A, E>(atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>, options: ShownQuery): QueryState<A, E> {
	const result = useAtomValue(atom);
	const registry = useContext(RegistryContext);
	const keepPreviousData = options.keepPreviousData === true;
	const nativeData = AsyncResult.value(result);
	const [held, hold] = useState<HeldQuery<A, E>>(() => ({ atom, data: nativeData, dataAtom: atom, keepPreviousData, registry, result }));
	const previous = held.registry === registry && (held.dataAtom === atom || keepPreviousData) ? held.data : Option.none<A>();
	const data = Option.orElse(nativeData, () => previous);
	const dataAtom = Option.isSome(nativeData) || Option.isNone(previous) ? atom : held.dataAtom;
	// Render state keeps abandoned React renders from changing the committed screen's retained value.
	if (held.atom !== atom || held.registry !== registry || held.result !== result || held.keepPreviousData !== keepPreviousData) {
		hold({ atom, data, dataAtom, keepPreviousData, registry, result });
	}
	useRecheckOnUnauthorized(result);
	const refresh = useAtomRefresh(atom);
	const failed = AsyncResult.cause(result);
	usePermissionFailure(failed);
	const shown = Option.isSome(data) || options.loaded === true;
	useRefreshFailures(failed, refresh, options.failures, shown);
	const denied = Option.exists(failed, (each) => Option.exists(Cause.findErrorOption(each), Predicate.isTagged("QueryReadDenied")));
	const cause = shown && !denied ? Option.none() : failed;
	return {
		...state(result, data, cause),
		denied,
		refresh,
		refusal: Option.flatMap(cause, (reason) =>
			Option.filter(
				Cause.findErrorOption(reason),
				(error): error is Exclude<E, { readonly _tag: "RpcClientError" }> => !Predicate.isTagged(error, "RpcClientError"),
			),
		),
		stale: Option.isSome(data) && (result.waiting || !AsyncResult.isSuccess(result)),
	};
}
export interface ActionState<TInput, A, E> extends ResultState<A, E> {
	readonly dispatch: (input: TInput) => void;
}
export function useAction<TInput, A, E>(atom: Atom.AtomResultFn<TInput, A, E>): ActionState<TInput, A, E>;
export function useAction<TInput, A, E, R, TRuntimeError, TSilent extends boolean = false>(
	operation: BoundOperation<TInput, A, E, R, TRuntimeError>,
	options: OperationActionOptions<TInput, A, E, R, TSilent>,
): ActionState<TInput, A, E | TRuntimeError>;
// Declared last so that a call without options reports this overload's error, which names each rejection that needs `failures`.
export function useAction<TInput, A, E, R, TRuntimeError>(
	operation: BoundOperation<TInput, A, E, R, TRuntimeError> & FailuresChecked<E>,
): ActionState<TInput, A, E | TRuntimeError>;
export function useAction<TInput, A, E, R, TRuntimeError>(
	source: Atom.AtomResultFn<TInput, A, E> | BoundOperation<TInput, A, E, R, TRuntimeError>,
	options: ActionOptions<TInput, A, E, R> & FailureChoices = {},
): ActionState<TInput, A, E | TRuntimeError> {
	return useActionState(source, options);
}
export function useActionState<TInput, A, E, R, TRuntimeError>(
	source: Atom.AtomResultFn<TInput, A, E> | BoundOperation<TInput, A, E, R, TRuntimeError>,
	options: ActionOptions<TInput, A, E, R> & FailureChoices = {},
): ActionState<TInput, A, E | TRuntimeError> {
	const atom = useActionSource(source, options);
	const result = useActionResult(atom);
	useFinishedWork(atom);
	useRecheckOnUnauthorized(result);
	return { ...state(result, AsyncResult.value(result), AsyncResult.cause(result)), dispatch: useAtomSet(atom) };
}
