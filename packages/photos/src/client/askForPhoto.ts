import { Effect } from "effect";
import { hostFetch } from "@shivaedev/contract/adapters/hostFetch.ts";
import { Forbidden, NotFound, ServiceUnavailable, TooManyRequests, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { PHOTOS_PATH } from "#photosPath.ts";
import { unreadablePhoto } from "#unreadablePhoto.ts";

function refusal(status: number) {
	switch (status) {
		case 400:
			return unreadablePhoto;
		case 401:
			return new Unauthorized({ message: "You are signed out. Sign in and try again." });
		case 403:
			return new Forbidden({ message: "Create an account to add photos." });
		case 404:
			return new NotFound({ message: "This photo is not there." });
		case 429:
			return new TooManyRequests({ message: "You added a lot of photos. Try again later." });
		default:
			return new ServiceUnavailable({ message: "The server could not do this. Try again in a moment." });
	}
}

export const unreached = new ServiceUnavailable({ message: "Could not reach the server. Check your connection and try again." });

export const askForPhoto = Effect.fn("Photos.askForPhoto")(function* (path: string, init?: { readonly body: Blob; readonly method: "PUT" }) {
	const answer = yield* hostFetch(`${PHOTOS_PATH}${path}`, init).pipe(Effect.catchTag("UnknownError", () => unreached));
	if (answer.ok) {
		return answer;
	}
	return yield* refusal(answer.status);
});
