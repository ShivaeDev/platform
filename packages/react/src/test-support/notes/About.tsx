import { Link, Outlet } from "@tanstack/react-router";

export function About() {
	return (
		<main>
			<h1>About us</h1>
			<Link to="/">Home</Link>
			<Link to="/about/figures">Our figures</Link>
			<Outlet />
		</main>
	);
}
