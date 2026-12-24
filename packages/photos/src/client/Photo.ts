import { createElement, type ReactNode } from "react";
import { LoadedPhoto } from "#client/LoadedPhoto.tsx";
import { useSeen } from "#client/useSeen.ts";
import type { PhotoRef } from "#PhotoRef.ts";

interface PhotoProps {
	readonly alt: string;
	readonly className?: string;
	readonly photo: PhotoRef;
}

// A page with many photos loads each one only when somebody comes near it. The key reads a photo afresh when another takes its place.
export function Photo({ alt, className, photo: { height, id, width } }: PhotoProps): ReactNode {
	const [ref, seen] = useSeen<HTMLDivElement>();
	return createElement(
		"div",
		{ className, ref, style: { aspectRatio: `${width} / ${height}`, overflow: "hidden" } },
		seen && createElement(LoadedPhoto, { alt, id, key: id }),
	);
}
