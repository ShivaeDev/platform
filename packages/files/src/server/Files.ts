import { Context, type Effect } from "effect";
import type { ApiClientError } from "@shivaedev/http/apiClient.ts";
import type { FileNotFound } from "#FileNotFound.ts";

export class Files extends Context.Service<
	Files,
	{
		readonly get: (name: string) => Effect.Effect<Uint8Array, ApiClientError | FileNotFound>;
		readonly put: (name: string, bytes: Uint8Array) => Effect.Effect<void, ApiClientError>;
	}
>()("@shivaedev/files/Files") {}
