import * as HttpStatus from "effect/http/HttpStatus";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { isRequestRejection, type RequestRejection, type ServerFailure } from "#taxonomy.ts";

const answers = {
	AuthUnavailable: ["ServiceUnavailable", "Service Unavailable"],
	BadRequest: ["BadRequest", "Bad Request"],
	Conflict: ["Conflict", "Conflict"],
	Forbidden: ["Forbidden", "Forbidden"],
	InternalServerError: ["InternalServerError", "Internal Server Error"],
	NotFound: ["NotFound", "Not Found"],
	PayloadTooLarge: ["PayloadTooLarge", "Content Too Large"],
	PreconditionFailed: ["PreconditionFailed", "Precondition Failed"],
	ServiceUnavailable: ["ServiceUnavailable", "Service Unavailable"],
	TooManyRequests: ["TooManyRequests", "Too Many Requests"],
	Unauthorized: ["Unauthorized", "Unauthorized"],
	UnsupportedMediaType: ["UnsupportedMediaType", "Unsupported Media Type"],
} as const satisfies Record<(RequestRejection | ServerFailure)["_tag"], readonly [HttpStatus.Literal, string]>;

export function problemResponse(failure: RequestRejection | ServerFailure) {
	const [status, title] = answers[failure._tag];
	const base = { status: HttpStatus.fromLiteral(status), title, type: "about:blank" };
	// A server failure's message is for operators, so only a request rejection tells the caller its detail and field.
	if (!isRequestRejection(failure)) {
		return ProblemDetails.toResponse(base);
	}
	const field = "field" in failure && failure.field !== undefined ? { field: failure.field } : {};
	return ProblemDetails.toResponse({ ...base, ...field, detail: failure.message });
}
