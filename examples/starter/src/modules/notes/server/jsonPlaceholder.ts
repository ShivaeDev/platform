import { Effect, Layer, Option, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { makeApiClient } from "@shivaedev/http/apiClient.ts";
import { Note } from "#modules/notes/model.ts";
import { NoteSource } from "#modules/notes/server/Source.ts";

const Post = Schema.Struct({ title: Note.fields.title });

export const jsonPlaceholderNotes = Layer.effect(NoteSource)(
	Effect.gen(function* () {
		const posts = yield* makeApiClient({ bodyLimit: 64 * 1024, schema: Post, source: "jsonplaceholder", timeout: "10 seconds" });
		return {
			title: (id) =>
				posts.read(`https://jsonplaceholder.typicode.com/posts/${id}`).pipe(
					Effect.mapError((cause) => Object.assign(new ServiceUnavailable({ message: "Could not read the source note" }), { cause })),
					Effect.flatMap(
						Option.match({
							onNone: () => Effect.fail(new NotFound({ message: "Source note not found" })),
							onSome: (post) => Effect.succeed(post.title),
						}),
					),
				),
		};
	}),
).pipe(Layer.provide(FetchHttpClient.layer));
