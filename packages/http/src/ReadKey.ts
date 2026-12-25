import { Bytes, Equal, Hash, type Schema } from "effect";
import { Headers, type HttpClientRequest, UrlParams } from "effect/http";

// Two reads share a cached answer only when they want it in the same schema and everything the remote sees matches.
export class ReadKey implements Equal.Equal {
	readonly request: HttpClientRequest.HttpClientRequest;
	readonly schema: Schema.ConstraintDecoder<unknown>;
	constructor(request: HttpClientRequest.HttpClientRequest, schema: Schema.ConstraintDecoder<unknown>) {
		this.request = request;
		this.schema = schema;
	}
	[Equal.symbol](that: Equal.Equal): boolean {
		if (!(that instanceof ReadKey)) {
			return false;
		}
		const left = this.request;
		const right = that.request;
		return (
			this.schema === that.schema
			&& left.method === right.method
			&& left.url === right.url
			&& Equal.equals(left.hash, right.hash)
			&& UrlParams.Equivalence(left.urlParams, right.urlParams)
			&& Headers.Equivalence(left.headers, right.headers)
			&& sameBody(left.body, right.body)
		);
	}
	[Hash.symbol](): number {
		return Hash.string(`${this.request.method} ${this.request.url}`);
	}
}

function sameBody(left: HttpClientRequest.HttpClientRequest["body"], right: HttpClientRequest.HttpClientRequest["body"]): boolean {
	if (left._tag === "Uint8Array" && right._tag === "Uint8Array") {
		return left.contentType === right.contentType && Bytes.Equivalence(left.body, right.body);
	}
	return left._tag === "Empty" && right._tag === "Empty";
}
