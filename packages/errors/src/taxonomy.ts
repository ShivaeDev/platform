import { Predicate, Schema } from "effect";

const described = { message: Schema.String };
const perField = { field: Schema.optionalKey(Schema.String), message: Schema.String };
export class NotFound extends Schema.TaggedError<NotFound>()("NotFound", described) {}
export class Unauthorized extends Schema.TaggedError<Unauthorized>()("Unauthorized", described) {}
export class Forbidden extends Schema.TaggedError<Forbidden>()("Forbidden", described) {}
export class BadRequest extends Schema.TaggedError<BadRequest>()("BadRequest", perField) {}
export class Conflict extends Schema.TaggedError<Conflict>()("Conflict", perField) {}
export class PreconditionFailed extends Schema.TaggedError<PreconditionFailed>()("PreconditionFailed", described) {}
export class TooManyRequests extends Schema.TaggedError<TooManyRequests>()("TooManyRequests", {
	...described,
	key: Schema.optionalKey(Schema.String),
	retryAt: Schema.optionalKey(Schema.Number.check(Schema.isLessThan(1_000_000_000_000))),
}) {
	get isTransient(): true {
		return true;
	}
}
export class PayloadTooLarge extends Schema.TaggedError<PayloadTooLarge>()("PayloadTooLarge", described) {}
export class UnsupportedMediaType extends Schema.TaggedError<UnsupportedMediaType>()("UnsupportedMediaType", described) {}
export class AuthUnavailable extends Schema.TaggedError<AuthUnavailable>()("AuthUnavailable", described) {
	get isTransient(): true {
		return true;
	}
}
export class InternalServerError extends Schema.TaggedError<InternalServerError>()("InternalServerError", described) {}
export class ServiceUnavailable extends Schema.TaggedError<ServiceUnavailable>()("ServiceUnavailable", described) {
	get isTransient(): true {
		return true;
	}
}

export function isNotFound(value: unknown): value is NotFound {
	return value instanceof NotFound;
}
export function isUnauthorized(value: unknown): value is Unauthorized {
	return value instanceof Unauthorized;
}
export function isForbidden(value: unknown): value is Forbidden {
	return value instanceof Forbidden;
}
export function isBadRequest(value: unknown): value is BadRequest {
	return value instanceof BadRequest;
}
export function isConflict(value: unknown): value is Conflict {
	return value instanceof Conflict;
}
export function isPreconditionFailed(value: unknown): value is PreconditionFailed {
	return value instanceof PreconditionFailed;
}
export function isTooManyRequests(value: unknown): value is TooManyRequests {
	return value instanceof TooManyRequests;
}
export function isPayloadTooLarge(value: unknown): value is PayloadTooLarge {
	return value instanceof PayloadTooLarge;
}
export function isUnsupportedMediaType(value: unknown): value is UnsupportedMediaType {
	return value instanceof UnsupportedMediaType;
}
export function isAuthUnavailable(value: unknown): value is AuthUnavailable {
	return value instanceof AuthUnavailable;
}
export function isInternalServerError(value: unknown): value is InternalServerError {
	return value instanceof InternalServerError;
}
export function isServiceUnavailable(value: unknown): value is ServiceUnavailable {
	return value instanceof ServiceUnavailable;
}

// A request rejection answers what the person asked for, so its message is for them; a server failure says the service could not answer.
export type RequestRejection =
	NotFound | Unauthorized | Forbidden | BadRequest | Conflict | PreconditionFailed | TooManyRequests | PayloadTooLarge | UnsupportedMediaType;
export type ServerFailure = AuthUnavailable | InternalServerError | ServiceUnavailable;

export function isRequestRejection(value: unknown): value is RequestRejection {
	return (
		isNotFound(value)
		|| isUnauthorized(value)
		|| isForbidden(value)
		|| isBadRequest(value)
		|| isConflict(value)
		|| isPreconditionFailed(value)
		|| isTooManyRequests(value)
		|| isPayloadTooLarge(value)
		|| isUnsupportedMediaType(value)
	);
}
export function isServerFailure(value: unknown): value is ServerFailure {
	return isAuthUnavailable(value) || isInternalServerError(value) || isServiceUnavailable(value);
}

// A transient failure says the same request may succeed later without anyone changing it, so a client may ask again on its own.
// Its class says so for every place it appears, so an application marks its own class the same way.
export interface TransientFailure {
	readonly isTransient: true;
}
export function isTransientFailure(value: unknown): value is TransientFailure {
	return Predicate.hasProperty(value, "isTransient") && value.isTransient === true;
}
