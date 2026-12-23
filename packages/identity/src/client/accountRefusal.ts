import { Predicate } from "effect";
import { AuthUnavailable, BadRequest, PreconditionFailed, TooManyRequests, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import type { AuthFailure } from "#client/AuthFailure.ts";

const LINK_IS_SPENT = "This link has expired or was already used. Ask for a new one.";

// Words a refused account command the way a contract command does, so a form shows it on its field or above the form without handling a code.
export function accountRefusal({ cause, code }: AuthFailure) {
	if (Predicate.hasProperty(cause, "code") && cause.code === "UNAUTHORIZED") {
		return new Unauthorized({ message: "You are signed out. Sign in and try again." });
	}
	switch (code) {
		case "INVALID_PASSWORD":
			return new BadRequest({ field: "currentPassword", message: "The password is incorrect." });
		case "PASSWORD_TOO_SHORT":
			return new BadRequest({ field: "newPassword", message: "Choose a longer password." });
		case "PASSWORD_TOO_LONG":
			return new BadRequest({ field: "newPassword", message: "Choose a shorter password." });
		case "VALIDATION_ERROR":
			return new BadRequest({ field: "email", message: "Enter an email address." });
		case "INVALID_TOKEN":
			return new PreconditionFailed({ message: LINK_IS_SPENT });
		case "CREDENTIAL_ACCOUNT_NOT_FOUND":
			return new PreconditionFailed({ message: "This account has no password to change." });
		case "RATE_LIMITED":
			return new TooManyRequests({ message: "Too many attempts. Wait a moment and try again." });
		default:
			return new AuthUnavailable({ message: "The account could not be reached." });
	}
}
