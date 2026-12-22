import { type ComponentType, createContext, createElement, type ReactNode } from "react";
import { FailureMessage } from "#client/FailureMessage.ts";
import type { FailureLayout } from "#client/QueryView.ts";

function Loading(): ReactNode {
	return createElement("p", { role: "status" }, "Loading…");
}

export interface QueryLook {
	readonly failure: ComponentType<FailureLayout>;
	readonly loading: ComponentType;
}

export const defaultQueryLook: QueryLook = { failure: FailureMessage, loading: Loading };

// What stands where a query has nothing to show yet, for every `QueryView` of the app.
export const QueryLookContext = createContext(defaultQueryLook);
