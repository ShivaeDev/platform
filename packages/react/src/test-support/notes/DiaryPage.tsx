import { Link } from "@tanstack/react-router";
import { Profiler, useId, useRef, useState } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { ActingFor } from "#client/ActingFor.ts";
import { useCreate } from "#client/create.ts";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import { Diary, Me } from "#test/notes/Diary.ts";
import { TextField } from "#test/notes/TextField.tsx";

const REFUSED = "You are not their coach.";

function Entries({ label }: { readonly label: string }) {
	const entries = useQuery(useClient(Diary).entries.query());
	return (
		<section aria-label={label}>
			<QueryView content={(all) => all.map(({ title }) => title).join(", ")} failure={() => REFUSED} query={entries} />
		</section>
	);
}

function NewEntry() {
	const create = useCreate(useClient(Diary).write, { failures: { NotYourClient: () => ({ message: REFUSED }) }, initialValues: { title: "" } });
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				create.save();
			}}
		>
			<TextField label="New entry" {...useField(create.form, "title")} />
			<button type="submit">Write it down</button>
		</form>
	);
}

function SignedInAs() {
	const name = useQuery(useClient(Me).name.query());
	return (
		<section aria-label="Signed in as">
			<QueryView content={(id) => id} query={name} />
		</section>
	);
}

export function DiaryPage() {
	return (
		<main>
			<h1>Your diary</h1>
			<Entries label="Diary" />
			<NewEntry />
		</main>
	);
}

function Partner({ of }: { readonly of: string }) {
	if (of !== "bob") {
		return null;
	}
	return (
		<ActingFor subject="dora">
			<Entries label="Dora's diary" />
		</ActingFor>
	);
}

interface ClientPageProps {
	readonly opened: string;
	readonly shown: AppParts["shown"];
}

// A coach has a client's diary open beside their own, and in bob's also that of dora, who trains with him. Picking another client keeps the page.
export function ClientPage({ opened, shown }: ClientPageProps) {
	const [name, pick] = useState(opened);
	const diaryRef = useRef<HTMLDivElement>(null);
	function handleRender() {
		shown.set(name, [...(shown.get(name) ?? []), diaryRef.current?.textContent ?? ""]);
	}
	const other = name === "bob" ? "dora" : "bob";
	return (
		<main>
			<h1>{name}</h1>
			<button onClick={() => pick(other)} type="button">
				Look at {other}
			</button>
			<Link to="/diary">Your diary</Link>
			<Entries label="Beside your own" />
			<ActingFor subject={name}>
				<Profiler id={useId()} onRender={handleRender}>
					<div ref={diaryRef}>
						<Entries label="Diary" />
					</div>
				</Profiler>
				<NewEntry />
				<SignedInAs />
				<Partner of={name} />
			</ActingFor>
		</main>
	);
}
