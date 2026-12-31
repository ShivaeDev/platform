import { Option } from "effect";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { pictureOf } from "#client/pictureOf.ts";

const whole = { display: "block", height: "100%", objectFit: "cover", width: "100%" } as const;

export function LoadedPhoto({ alt, id }: { readonly alt: string; readonly id: string }) {
	const { cause, data, refresh: handleRetry, refusal } = useQuery(pictureOf(id));
	if (Option.isSome(data)) {
		return <img alt={alt} src={data.value} style={whole} />;
	}
	if (Option.exists(refusal, ({ _tag }) => _tag === "NotFound")) {
		return <div aria-label={`${alt}: this photo is not there`} role="img" style={whole} />;
	}
	if (Option.isSome(cause)) {
		const words = "Could not load this photo. Try again.";
		return (
			<button aria-label={words} onClick={handleRetry} style={whole} title={words} type="button">
				↻
			</button>
		);
	}
	return <div aria-busy style={whole} />;
}
