import { Effect } from "effect";
import { HttpClient } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";

const REFUSALS: ReadonlySet<number> = new Set([
	HttpStatus.fromLiteral("Unauthorized"),
	HttpStatus.fromLiteral("PaymentRequired"),
	HttpStatus.fromLiteral("Forbidden"),
]);

export interface OwnKey {
	readonly service: string;
	readonly setting: string;
}

// The text is the same for every call, so the Errors page counts one error instead of listing each address.
export function reportRefusedKey<E, R>(client: HttpClient.HttpClient.With<E, R>, { service, setting }: OwnKey): HttpClient.HttpClient.With<E, R> {
	return HttpClient.tap(client, ({ status }) =>
		REFUSALS.has(status)
			? Effect.logError(`${service} refuses our key. Renew it or pay for it at ${service}, then set ${setting}.`, { status })
			: Effect.void,
	);
}
