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
	retryAt: Schema.optionalKey(Schema.Number),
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
const requestRejections = [
	NotFound,
	Unauthorized,
	Forbidden,
	BadRequest,
	Conflict,
	PreconditionFailed,
	TooManyRequests,
	PayloadTooLarge,
	UnsupportedMediaType,
] as const;
const serverFailures = [AuthUnavailable, InternalServerError, ServiceUnavailable] as const;
export type RequestRejection = InstanceType<(typeof requestRejections)[number]>;
export type ServerFailure = InstanceType<(typeof serverFailures)[number]>;

// Schema.is would also accept an application's own class that has the same tag.
export function isRequestRejection(value: unknown): value is RequestRejection {
	return requestRejections.some((rejection) => value instanceof rejection);
}
export function isServerFailure(value: unknown): value is ServerFailure {
	return serverFailures.some((failure) => value instanceof failure);
}

// A transient failure says the same request may succeed later without anyone changing it, so a client may ask again on its own.
// Its class says so for every place it appears, so an application marks its own class the same way.
export interface TransientFailure {
	readonly isTransient: true;
}
export function isTransientFailure(value: unknown): value is TransientFailure {
	return Predicate.hasProperty(value, "isTransient") && value.isTransient === true;
}
