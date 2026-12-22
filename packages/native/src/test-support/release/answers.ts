import { Deferred, Effect } from "effect";
import { appleAnswer } from "#test/release/appleAnswer.ts";
import { googleLogin, playAnswer, type StoreAnswer, type StoreRequest } from "#test/release/playAnswers.ts";
import { nameOf, toolAnswer } from "#test/release/toolAnswers.ts";
import type { ToolCall, World } from "#test/release/World.ts";

// Keeps a call waiting for ever when the story says that it gets no answer, and tells the story that it was made.
const unlessSilent = Effect.fn("ReleaseStory.unlessSilent")(function* (world: World, name: string) {
	if (world.silent === name) {
		yield* Deferred.succeed(world.reached, name);
		yield* Effect.never;
	}
});

export const answerTool = Effect.fn("ReleaseStory.answerTool")(function* (world: World, call: ToolCall) {
	world.calls.push(call);
	yield* unlessSilent(world, nameOf(call));
	return yield* toolAnswer(world, call);
});

function answerOf(world: World, request: StoreRequest): StoreAnswer {
	switch (request.url.hostname) {
		case "androidpublisher.googleapis.com":
			return playAnswer(world, request);
		case "api.appstoreconnect.apple.com":
			return appleAnswer(world, request);
		case "oauth2.googleapis.com":
			return googleLogin(request);
		case new URL(world.app.origin).hostname:
			return typeof world.feed === "number" ? { body: { message: "Not found" }, status: world.feed } : { body: world.feed, status: 200 };
		default:
			return { body: { message: `The story knows no ${request.url.hostname}` }, status: 599 };
	}
}

export const answerStore = Effect.fn("ReleaseStory.answerStore")(function* (world: World, request: StoreRequest) {
	const action = `${request.method} ${/[^/:]+$/u.exec(request.url.pathname)?.[0] ?? ""}`;
	world.requests.push(action);
	const broken = world.broken.get(action);
	const answer: StoreAnswer =
		typeof broken === "number"
			? { body: { error: { code: broken, message: "The service is currently unavailable." } }, status: broken }
			: answerOf(world, request);
	yield* unlessSilent(world, action);
	return answer;
});
