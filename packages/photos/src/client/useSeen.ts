import { type RefObject, useLayoutEffect, useRef, useState } from "react";

const AHEAD = 600;

function near(element: Element) {
	const { bottom, top } = element.getBoundingClientRect();
	return bottom >= -AHEAD && top <= window.innerHeight + AHEAD;
}

// Becomes true shortly before somebody scrolls to the element, and stays so. It is known before the first paint, so a photo that moves to another place does not blink.
export function useSeen<TElement extends Element>(): readonly [RefObject<TElement | null>, boolean] {
	const ref = useRef<TElement>(null);
	const [seen, setSeen] = useState(false);
	useLayoutEffect(() => {
		const element = ref.current;
		if (element === null || near(element)) {
			setSeen(true);
			return undefined;
		}
		const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setSeen(true), {
			rootMargin: `${AHEAD}px`,
		});
		observer.observe(element);
		return () => observer.disconnect();
	}, []);
	return [ref, seen];
}
