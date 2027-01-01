import { Predicate, Schema } from "effect";
import {
	AuthUnavailable,
	BadRequest,
	Conflict,
	Forbidden,
	NotFound,
	PreconditionFailed,
	TooManyRequests,
	Unauthorized,
} from "@shivaedev/errors/taxonomy.ts";
import type { AuthFailure } from "#client/AuthFailure.ts";

export interface RefusedFields {
	readonly code?: string;
	readonly email?: string;
	readonly newPassword?: string;
	readonly password?: string;
}

function rejected(field: string | undefined, message: string) {
	return new BadRequest({ ...(field === undefined ? {} : { field }), message });
}

// A rule of the app refuses with a code and a sentence of its own, and that sentence is for the person whom it refuses.
const isSaid = Schema.is(Schema.Struct({ code: Schema.String, message: Schema.NonEmptyString }));

function sentence({ cause, code }: AuthFailure, { code: codeField, email, newPassword, password }: RefusedFields) {
	if (Predicate.hasProperty(cause, "code") && cause.code === "UNAUTHORIZED") {
		return new Unauthorized({ message: "You are signed out. Sign in and try again." });
	}
	switch (code) {
		case "INVALID_EMAIL_OR_PASSWORD":
			return rejected(password, "The email address or the password is incorrect.");
		case "INVALID_USERNAME_OR_PASSWORD":
			return rejected(password, "The username or the password is incorrect.");
		case "CODE_WRONG":
			return rejected(codeField, "That code is wrong. Check it in the newest email.");
		case "CODE_OVER":
			return rejected(codeField, "That code no longer works. Press “Send another code”.");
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
			if (Predicate.hasProperty(cause, "status") && cause.status === 403 && isSaid(cause)) {
				return new Forbidden({ message: cause.message });
			}
			// A page from before the app changed its ways to sign in asks at an address that is closed now, and no try of it can work.
			if (Predicate.hasProperty(cause, "status") && cause.status === 404 && !Predicate.hasProperty(cause, "code")) {
				return new NotFound({ message: "Signing in works differently here now. Reload the page, or close the app and open it again." });
			}
			return new AuthUnavailable({
				message: Predicate.hasProperty(cause, "status")
					? "That did not work. Try again in a moment."
					: "The server could not be reached. Check your connection and try again.",
			});
	}
}

export function accountRefusal(fields: RefusedFields) {
	return (failure: AuthFailure) => Object.assign(sentence(failure, fields), { cause: failure.cause, code: failure.code });
}
