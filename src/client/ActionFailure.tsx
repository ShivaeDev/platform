import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { ResultState } from "@shivaedev/react/client/resultState.ts";

export function ActionFailure({ action, message }: { readonly action: ResultState<unknown, unknown>; readonly message: string }) {
	if (action.pending || Option.isNone(AsyncResult.error(action.result))) {
		return null;
	}
	return <p role="alert">{message}</p>;
}
