import { createRootRoute, createRoute, createRouter, Link, Outlet, RouterProvider, useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { browserHistory } from "#client/browserHistory.ts";
import { useBack } from "#client/useBack.ts";

interface SheetProps {
	readonly label: string;
	readonly onClose: () => void;
	readonly open: boolean;
}

function Sheet({ label, onClose, open }: SheetProps) {
	useEffect(() => {
		function handleKey(event: KeyboardEvent) {
			if (open && event.key === "Escape") {
				onClose();
			}
		}
		document.addEventListener("keydown", handleKey);
		return () => document.removeEventListener("keydown", handleKey);
	}, [onClose, open]);
	if (!open) {
		return null;
	}
	return (
		<div aria-label={label} role="dialog">
			<button onClick={onClose} type="button">
				Close
			</button>
		</div>
	);
}

function Today() {
	return (
		<>
			<h1>Today</h1>
			<Link to="/food">Food</Link>
			<Link to="/recipe">Recipe</Link>
		</>
	);
}

function Recipe() {
	const navigate = useNavigate();
	const handleBack = useBack(() => void navigate({ to: "/food" }));
	return (
		<>
			<h1>Recipe</h1>
			<button onClick={handleBack} type="button">
				Back
			</button>
		</>
	);
}

function Food() {
	const { history } = useRouter();
	const [adding, setAdding] = useState(false);
	const { item } = useSearch({ strict: false });
	return (
		<>
			<h1>Food</h1>
			<button onClick={() => setAdding(true)} type="button">
				Add
			</button>
			<Link search={{ item: "soup" }} to="/food">
				Soup
			</Link>
			<Sheet label="Add food" onClose={() => setAdding(false)} open={adding} />
			<Sheet label="Soup" onClose={() => history.back()} open={item !== undefined} />
		</>
	);
}

const root = createRootRoute({ component: Outlet });
const routeTree = root.addChildren([
	createRoute({ component: Today, getParentRoute: () => root, path: "/" }),
	createRoute({ component: Recipe, getParentRoute: () => root, path: "/recipe" }),
	createRoute({
		component: Food,
		getParentRoute: () => root,
		path: "/food",
		validateSearch: ({ item }): { item?: string } => (typeof item === "string" ? { item } : {}),
	}),
]);

// Adding food is a sheet on the page. The sheet of one food has its own address, and closes by going back.
export function Screens() {
	const [router] = useState(() => createRouter({ history: browserHistory(), routeTree }));
	return <RouterProvider router={router} />;
}
