import { Option } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { type ReactNode, useState } from "react";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { loadPhoto } from "#client/loadPhoto.ts";
import { useSeen } from "#client/useSeen.ts";
import type { PhotoRef } from "#PhotoRef.ts";

interface PhotoProps {
	readonly alt: string;
	readonly className?: string;
	readonly photo: PhotoRef;
}

// A page with many photos loads each one only when somebody comes near it. The key reads a photo afresh when another takes its place.
export function Photo({ alt, className, photo }: PhotoProps) {
	const [ref, seen] = useSeen<HTMLDivElement>();
	return (
		<div className={className} ref={ref} style={{ aspectRatio: `${photo.width} / ${photo.height}`, overflow: "hidden" }}>
			<OnceSeen seen={seen}>
				<LoadedPhoto alt={alt} id={photo.id} key={photo.id} />
			</OnceSeen>
		</div>
	);
}

function OnceSeen({ children, seen }: { readonly children: ReactNode; readonly seen: boolean }) {
	return seen && children;
}

const whole = { display: "block", height: "100%", objectFit: "cover", width: "100%" } as const;

// A photo may be private and the right to see it may end, so it is never written to the device and is forgotten when it leaves the page.
function LoadedPhoto({ alt, id }: { readonly alt: string; readonly id: string }) {
	const [picture] = useState(() => Atom.make(loadPhoto(id)).pipe(Atom.setIdleTTL(0)));
	const { cause, data, refresh: handleRetry, refusal } = useQuery(picture);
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
