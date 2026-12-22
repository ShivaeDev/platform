import { Link } from "@tanstack/react-router";

export function Welcome() {
	return (
		<main>
			<h1>Notes for everybody</h1>
			<p>Write it down before you forget it.</p>
			<Link to="/about">About us</Link>
		</main>
	);
}
