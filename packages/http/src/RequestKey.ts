import { Bytes, Equal, Hash } from "effect";
import { Headers, type HttpClientRequest, UrlParams } from "effect/http";

// Two queries share a cached answer only when everything the remote sees matches: method, URL, query, headers and body.
export class RequestKey implements Equal.Equal {
	readonly request: HttpClientRequest.HttpClientRequest;
	constructor(request: HttpClientRequest.HttpClientRequest) {
		this.request = request;
	}
	[Equal.symbol](that: Equal.Equal): boolean {
		if (!(that instanceof RequestKey)) {
			return false;
		}
		const left = this.request;
		const right = that.request;
		return (
			left.method === right.method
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
