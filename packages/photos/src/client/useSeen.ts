import { type RefObject, useEffect, useRef, useState } from "react";

const AHEAD = 600;

function near(element: Element) {
	const { bottom, top } = element.getBoundingClientRect();
	return bottom >= -AHEAD && top <= window.innerHeight + AHEAD;
}

// Becomes true shortly before somebody scrolls to the element, and stays so.
export function useSeen<TElement extends Element>(): readonly [RefObject<TElement | null>, boolean] {
	const ref = useRef<TElement>(null);
	const [seen, setSeen] = useState(false);
	useEffect(() => {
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
