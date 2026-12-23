import { Config, DateTime, Effect, Schema } from "effect";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import {
	RemoteForbidden,
	RemoteGone,
	RemoteHttpError,
	RemoteNotFound,
	RemoteRateLimited,
	RemoteUnauthorized,
	ResponseBodyTooLarge,
} from "@shivaedev/http/errors.ts";
import {
	GitHubArtifactCompressionRatio,
	GitHubArtifactDuplicateEntry,
	GitHubArtifactExtractedTooLarge,
	GitHubArtifactExtractionError,
	GitHubArtifactPathTraversal,
	GitHubArtifactSymlink,
	GitHubArtifactTooManyEntries,
} from "#artifactErrors.ts";
import {
	GitHubAppError,
	GitHubArtifactError,
	GitHubArtifactTooLarge,
	GitHubConversationLocked,
	GitHubGraphqlError,
	GitHubPermissionDenied,
	GitHubRateLimited,
	GitHubTokenError,
	GitHubTransportError,
	GitHubWebhookSignatureError,
	PaginationLinkError,
} from "#errors.ts";

const MEBIBYTE = 1024 * 1024;

function size(bytes: number) {
	return bytes >= MEBIBYTE && bytes % MEBIBYTE === 0 ? `${bytes / MEBIBYTE} MiB` : `${bytes} bytes`;
}

function clockTime(instant: DateTime.DateTime) {
	return DateTime.formatIso(instant).slice(11, 19);
}

function on<T>(type: abstract new (...args: never[]) => T, phrase: (error: T) => string) {
	return (error: unknown) => (error instanceof type ? phrase(error) : undefined);
}

function messages(cause: unknown): string {
	return cause instanceof Error ? [cause.message, ...(cause.cause === undefined ? [] : [messages(cause.cause)])].join(", ") : String(cause);
}

const phrases = [
	on(Config.ConfigError, ({ message }) => `not configured: ${message}`),
	on(GitHubGraphqlError, ({ message }) => `GraphQL refused: ${message}`),
	on(GitHubArtifactPathTraversal, ({ path }) => `unsafe archive path: ${path}`),
	on(GitHubArtifactSymlink, ({ path }) => `archive symlink: ${path}`),
	on(GitHubArtifactDuplicateEntry, ({ path }) => `duplicate archive entry: ${path}`),
	on(GitHubArtifactCompressionRatio, ({ limit, path }) => `archive entry ${path} exceeds ${limit}:1 compression`),
	on(GitHubArtifactExtractedTooLarge, ({ limit }) => `extracted archive over ${size(limit)}`),
	on(GitHubArtifactTooManyEntries, ({ limit }) => `archive over ${limit} entries`),
	on(GitHubArtifactExtractionError, ({ reason }) => `archive extraction failed: ${reason}`),
	on(GitHubRateLimited, ({ resource, retryAt }) => `rate limited on ${resource} until ${clockTime(retryAt)}`),
	on(GitHubPermissionDenied, ({ path }) => `permission denied at ${path}`),
	on(GitHubConversationLocked, ({ path }) => `conversation locked at ${path}`),
	on(GitHubTokenError, ({ reason }) => `authentication ${reason} failed`),
	on(GitHubTransportError, ({ cause, path }) => `transport failure at ${path}: ${messages(cause)}`),
	on(GitHubAppError, ({ cause, detail, reason, status }) => {
		if (reason === "transport") {
			return `token exchange transport failed: ${messages(cause)}`;
		}
		if (reason !== "status") {
			return `token exchange ${reason} failed`;
		}
		return detail === undefined ? `token exchange refused with HTTP ${status}` : `token exchange refused with HTTP ${status}: ${detail}`;
	}),
	on(GitHubArtifactError, ({ stage, status }) => `artifact ${stage} answered HTTP ${status}`),
	on(GitHubArtifactTooLarge, ({ limit }) => `archive over ${size(limit)}`),
	on(GitHubWebhookSignatureError, () => "signature rejected"),
	on(PaginationLinkError, ({ reason, url }) => `${reason} next link on ${new URL(url).pathname}`),
	on(ResponseBodyTooLarge, ({ limit }) => `body over ${size(limit)}`),
	on(RemoteUnauthorized, () => "unauthorized"),
	on(RemoteForbidden, ({ bodyExcerpt }) => (bodyExcerpt === undefined ? "forbidden" : `forbidden: ${bodyExcerpt}`)),
	on(RemoteNotFound, () => "not found"),
	on(RemoteGone, () => "gone"),
	on(RemoteRateLimited, ({ status }) => `HTTP ${status}`),
	on(RemoteHttpError, ({ status }) => `HTTP ${status}`),
	on(Schema.SchemaError, () => "Schema mismatch"),
	on(ServiceUnavailable, ({ message }) => `unavailable: ${message}`),
];

function failureOf(error: unknown) {
	for (const phrase of phrases) {
		const described = phrase(error);
		if (described !== undefined) {
			return described;
		}
	}
	return `unexpected failure: ${String(error)}`;
}

export function answered<A, E, R>(effect: Effect.Effect<A, E, R>, failures?: unknown[]): Effect.Effect<A | string, never, R> {
	return Effect.catch(effect, (error) =>
		Effect.sync(() => {
			failures?.push(error);
			return failureOf(error);
		}),
	);
}
