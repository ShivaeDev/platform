import type { Effect } from "effect";
import { createContext, type ReactNode } from "react";
import type { UnexpectedFailure } from "@shivaedev/client/unexpectedFailure.ts";

export interface FailureHost {
	readonly report: (failure: UnexpectedFailure, retry?: Effect.Effect<void>) => (() => void) | undefined;
	readonly word: (failure: UnexpectedFailure) => ReactNode;
}

export const FailureHostContext = createContext<FailureHost | undefined>(undefined);
