import { Predicate } from "effect";
import { AuthUnavailable, BadRequest, Conflict, Forbidden, PreconditionFailed, TooManyRequests, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import type { AuthFailure } from "#client/AuthFailure.ts";

export interface RefusedFields {
	readonly email?: string;
	readonly newPassword?: string;
	readonly password?: string;
}

function rejected(field: string | undefined, message: string) {
	return new BadRequest({ ...(field === undefined ? {} : { field }), message });
}

function sentence({ cause, code }: AuthFailure, { email, newPassword, password }: RefusedFields) {
	if (Predicate.hasProperty(cause, "code") && cause.code === "UNAUTHORIZED") {
		return new Unauthorized({ message: "You are signed out. Sign in and try again." });
	}
	switch (code) {
		case "INVALID_EMAIL_OR_PASSWORD":
			return rejected(password, "The email address or the password is incorrect.");
		case "INVALID_USERNAME_OR_PASSWORD":
			return rejected(password, "The username or the password is incorrect.");
		case "INVALID_PASSWORD":
			return rejected(password, "The password is incorrect.");
		case "PASSWORD_TOO_SHORT":
			return rejected(newPassword, "Choose a longer password.");
		case "PASSWORD_TOO_LONG":
			return rejected(newPassword, "Choose a shorter password.");
		case "INVALID_EMAIL":
		case "VALIDATION_ERROR":
			return rejected(email, "Enter an email address.");
		case "USER_ALREADY_EXISTS":
		case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
			return new Conflict({
				...(email === undefined ? {} : { field: email }),
				message: "An account with this email address already exists. Sign in instead.",
			});
		case "EMAIL_NOT_VERIFIED":
			return new PreconditionFailed({ message: "Confirm your email address first. Use the link in the email that we sent you." });
		case "EMAIL_ALREADY_VERIFIED":
			return new PreconditionFailed({ message: "This email address is already confirmed." });
		case "INVALID_TOKEN":
		case "TOKEN_EXPIRED":
			return new PreconditionFailed({ message: "This link has expired or was already used. Ask for a new one." });
		case "INVALID_USER":
			return new PreconditionFailed({ message: "This link is for another account. Sign out of this one, then open the link again." });
		case "CREDENTIAL_ACCOUNT_NOT_FOUND":
			return new PreconditionFailed({ message: "This account has no password to change." });
		case "SIGN_IN_REFUSED":
			return new Forbidden({ message: "This account may not sign in here." });
		case "SIGN_IN_TO_CONFIRM":
			return new PreconditionFailed({ message: "Sign in to confirm your email address." });
		case "RATE_LIMITED":
			return new TooManyRequests({ message: "Too many attempts. Wait a moment and try again." });
		default:
			return new AuthUnavailable({
				message: Predicate.hasProperty(cause, "status")
					? "That did not work. Try again in a moment."
					: "The server could not be reached. Check your connection and try again.",
			});
	}
}

// A form shows the sentence by itself; an application with words of its own chooses them by the code.
export function accountRefusal(fields: RefusedFields) {
	return (failure: AuthFailure) => Object.assign(sentence(failure, fields), { cause: failure.cause, code: failure.code });
}
