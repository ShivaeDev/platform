import { Effect, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { checkStatus } from "#checkStatus.ts";
import { isRemoteStatusError } from "#errors.ts";
import type { ClientEngine } from "#test/http-client/engine.ts";
import { failureOf } from "#test/http-client/failureOf.ts";

const ExplainedError = Schema.Struct({ error: Schema.String });

function outcomeOf<E, R>(answer: Effect.Effect<unknown, E, R>) {
	return answer.pipe(
		Effect.as("answered"),
		Effect.catch((error) => Effect.succeed(failureOf(error) ?? "unexpected failure")),
	);
}

export function statusVerbs({ client, rawClient, remote }: ClientEngine, story: { tell: (line: string) => void }) {
	return {
		answerOutcome: () => {
			story.tell("the client POSTs /answer and checks its status");
			return outcomeOf(client().execute(HttpClientRequest.post(`${remote.url}/answer`)));
		},
		checkResponse: (mode: "response" | "client") => {
			story.tell(`the client POSTs /answer?token=private and checks the ${mode} status`);
			const request = HttpClientRequest.post(`${remote.url}/answer?token=private`);
			return mode === "response" ? rawClient().execute(request).pipe(Effect.flatMap(checkStatus)) : client().execute(request);
		},
		checkResponseAfterReadingText: () => {
			story.tell("the client POSTs /answer, reads the answer as text and then checks its status");
			return rawClient()
				.execute(HttpClientRequest.post(`${remote.url}/answer`))
				.pipe(
					Effect.tap((response) => response.text),
					Effect.flatMap(checkStatus),
					Effect.as("passed"),
					Effect.catchTag("RemoteHttpError", (error) => Effect.succeed(`HTTP ${error.status}, ${error.bodyExcerpt ?? "no excerpt"}`)),
				);
		},
		errorBodyOfAnswer: (excerptBytes?: number) => {
			story.tell(
				`the client POSTs /answer and checks its status with an {"error": string} error schema${excerptBytes === undefined ? "" : ` and a ${excerptBytes}-byte excerpt`}`,
			);
			return rawClient()
				.execute(HttpClientRequest.post(`${remote.url}/answer`))
				.pipe(
					Effect.flatMap((response) => checkStatus(response, { errorSchema: ExplainedError, excerptBytes })),
					Effect.as("no failure"),
					Effect.catchIf(isRemoteStatusError, (error) => Effect.succeed(error.errorBody ?? "no error body")),
				);
		},
		labelledFailureOfAnswer: (label: string) => {
			story.tell(`the client POSTs /answer and checks its status, labelling a failure ${label}`);
			return rawClient()
				.execute(HttpClientRequest.post(`${remote.url}/answer`))
				.pipe(
					Effect.flatMap((response) => checkStatus(response, { url: `${remote.url}${label}` })),
					Effect.as("no failure"),
					Effect.catchIf(isRemoteStatusError, ({ message, url }) => Effect.succeed({ message, path: new URL(url).pathname })),
				);
		},
		remoteUrl: () => Effect.succeed(remote.url),
	};
}
