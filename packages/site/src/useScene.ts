import { type RefObject, useEffect, useRef, useState } from "react";

export type SceneState = "playing" | "still" | "waiting";

// The server and a browser without JavaScript keep "still", the finished picture. A scene plays once, when half of it is in the window.
export function useScene(): readonly [RefObject<HTMLElement | null>, SceneState] {
	const ref = useRef<HTMLElement>(null);
	const [state, setState] = useState<SceneState>("still");
	useEffect(() => {
		const observer = new IntersectionObserver(
			(entries) => {
				const seen = entries.some((entry) => entry.isIntersecting);
				setState(seen ? "playing" : "waiting");
				if (seen) {
					observer.disconnect();
				}
			},
			{ threshold: 0.5 },
		);
		if (ref.current !== null) {
			observer.observe(ref.current);
		}
		return () => observer.disconnect();
	}, []);
	return [ref, state];
}
