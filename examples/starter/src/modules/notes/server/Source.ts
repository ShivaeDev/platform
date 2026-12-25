import { Context, type Effect } from "effect";
import type { NotFound } from "@shivaedev/errors/taxonomy.ts";
import type { ApiClientError } from "@shivaedev/http/apiClient.ts";

export class NoteSource extends Context.Service<
	NoteSource,
	{
		readonly title: (id: number) => Effect.Effect<string, ApiClientError | NotFound>;
	}
>()("app/NoteSource") {}
