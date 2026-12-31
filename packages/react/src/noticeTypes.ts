import type { Duration, Effect } from "effect";
import type { ReactNode } from "react";
import type { AtomServices } from "@shivaedev/client/AtomServices.ts";

export interface NoticeDescriptor<R = never> {
	readonly about?: string | undefined;
	readonly action?:
		| {
				readonly label: ReactNode;
				readonly run: Effect.Effect<unknown, unknown, AtomServices<R>>;
		  }
		| undefined;
	readonly expiresIn?: Duration.Input | undefined;
	readonly message: ReactNode;
}

export interface NoticeFeedback<TInput, A, R = never> {
	readonly onSuccess?: (value: A, input: TInput) => NoticeDescriptor<R> | undefined;
}
