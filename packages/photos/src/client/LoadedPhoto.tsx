import { Option } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { loadPhoto } from "#client/loadPhoto.ts";

const whole = { display: "block", height: "100%", objectFit: "cover", width: "100%" } as const;

// All places that show a photo share one load. A photo may be private and the right to see it may end, so it is never written to the device and is forgotten when the last of them leaves the page.
const pictureOf = Atom.family((id: string) => Atom.make(loadPhoto(id)).pipe(Atom.setIdleTTL(0)));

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
