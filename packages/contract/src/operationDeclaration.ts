import { type Option, Schema } from "effect";
import type { Key } from "@shivaedev/changes/keys.ts";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import type { Command, OperationShape, PayloadSchema, Query, Streaming } from "#operation.ts";
import type { CollectionReads } from "#permissionReadPolicy.ts";
import type { QueryServerReads } from "#QueryServerReads.ts";
import type { Viewer } from "#readPolicy.ts";
import { type MatchingTags, type RejectedBy, type RejectionSpecs, rejectionSet } from "#rejection.ts";
import type { WithAutomatic } from "#runProof.ts";

type Fields = Schema.Top | Schema.Struct.Fields;
export type DeclaredQuery<TName extends string, TPayload extends Fields, TSuccess extends Schema.Top, TSpecs extends RejectionSpecs, R> = Query<
	TName,
	PayloadSchema<TPayload>,
	TSuccess,
	WithAutomatic<TSpecs>,
	R
>;
export type DeclaredCommand<TName extends string, TPayload extends Fields, TSuccess extends Schema.Top, TSpecs extends RejectionSpecs> = Command<
	TName,
	PayloadSchema<TPayload>,
	TSuccess,
	WithAutomatic<TSpecs>
>;
export type DeclaredStream<TName extends string, TPayload extends Fields, TSuccess extends Schema.Top, TSpecs extends RejectionSpecs> = Streaming<
	TName,
	PayloadSchema<TPayload>,
	TSuccess,
	WithAutomatic<TSpecs>
>;

export interface Declaration<TPayload extends Schema.Top | Schema.Struct.Fields, TSuccess extends Schema.Top, TSpecs extends RejectionSpecs> {
	readonly payload?: TPayload;
	readonly rejections?: TSpecs & MatchingTags<TSpecs>;
	readonly run?: never;
	readonly success?: TSuccess;
}

export type QueryDeclaration<
	TPayload extends Schema.Top | Schema.Struct.Fields,
	TSuccess extends Schema.Top,
	TSpecs extends RejectionSpecs,
	TPolicyServices,
	TReadsServices,
> = Declaration<TPayload, TSuccess, TSpecs> &
	CollectionReads<PayloadSchema<TPayload>["Type"], NoInfer<RejectedBy<TSpecs>>, TPolicyServices> & {
		readonly reads?: (payload: PayloadSchema<TPayload>["Type"], viewer: Option.Option<Viewer>) => readonly Key[];
		readonly serverReads?: QueryServerReads<PayloadSchema<TPayload>["Type"], NoInfer<RejectedBy<TSpecs>>, TReadsServices>;
	};

export type CommandDeclaration<
	TPayload extends Schema.Top | Schema.Struct.Fields,
	TSuccess extends Schema.Top,
	TSpecs extends RejectionSpecs,
> = Declaration<TPayload, TSuccess, TSpecs> & {
	readonly invalidates: (payload: PayloadSchema<TPayload>["Type"], result: TSuccess["Type"], viewer?: Option.Option<Viewer>) => readonly Key[];
};

export type StreamDeclaration<
	TPayload extends Schema.Top | Schema.Struct.Fields,
	TSuccess extends Schema.Top,
	TSpecs extends RejectionSpecs,
> = Declaration<TPayload, TSuccess, TSpecs> & {
	readonly reads: (payload: PayloadSchema<TPayload>["Type"]) => readonly Key[];
	readonly success: TSuccess;
};

export interface Loose {
	readonly payload?: Schema.Top | Schema.Struct.Fields;
	readonly rejections?: RejectionSpecs;
	readonly success?: Schema.Top;
}

function payloadSchema(payload: Loose["payload"]): Schema.Top {
	if (payload === undefined) {
		return Schema.Void;
	}
	return Schema.isSchema(payload) ? payload : Schema.Struct(payload);
}

export function operation<TKind extends OperationShape["kind"]>(kind: TKind, name: string, declaration: Loose) {
	const { payload, success } = declaration;
	// The host answers every operation's unexpected and infrastructure failures through its boundary, so each declares both answers.
	const rejections = { ...declaration.rejections, InternalServerError, ServiceUnavailable };
	return {
		kind,
		name,
		payload: payloadSchema(payload),
		rejections,
		success: success ?? Schema.Void,
		...rejectionSet(rejections),
	};
}
