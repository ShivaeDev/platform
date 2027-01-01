import { DateTime, Option } from "effect";
import { useId } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { PersonalTokens } from "@shivaedev/identity/generated/PersonalTokens.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { CopiedText } from "#client/CopiedText.tsx";
import { ProgramRow } from "#client/ProgramRow.tsx";
import { pageLook } from "#client/pageLook.ts";

interface PersonalToken {
	readonly createdAt: DateTime.Utc;
	readonly id: string;
	readonly name: string;
	readonly usedAt: DateTime.Utc | null;
}

export function PersonalTokensPanel() {
	const list = useQuery(useClient(PersonalTokens).list.query());
	return (
		<div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "minmax(0, 1fr)" }}>
			<p style={{ ...pageLook.muted, margin: 0 }}>
				A program that cannot sign in takes a personal token instead. It can do what a connected program can, until you remove it or change your
				password.
			</p>
			<NewToken />
			<QueryView
				content={(tokens) => (
					<ul style={pageLook.list}>
						{tokens.map((token) => (
							<TokenRow key={token.id} token={token} />
						))}
					</ul>
				)}
				query={list}
			/>
		</div>
	);
}

function NewToken() {
	const id = useId();
	const create = useCreate(useClient(PersonalTokens).create, { initialValues: { name: "" } });
	const name = useField(create.form, "name");
	return (
		<>
			<form method="post" noValidate onSubmit={create.save} style={{ display: "grid", gap: "0.25rem" }}>
				<label htmlFor={id} style={{ fontWeight: 500 }}>
					Name of the program
				</label>
				<div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
					<input
						aria-describedby={name.error === undefined ? undefined : `${id}-error`}
						aria-invalid={name.error !== undefined}
						autoComplete="off"
						id={id}
						onChange={(event) => name.onChange(event.target.value)}
						style={pageLook.input}
						value={name.value}
					/>
					<button disabled={create.saving} style={pageLook.button} type="submit">
						Create token
					</button>
				</div>
				<NameError error={name.error} id={`${id}-error`} />
			</form>
			<CreatedToken created={create.created} />
		</>
	);
}

function NameError({ error, id }: { readonly error: string | undefined; readonly id: string }) {
	if (error === undefined) {
		return null;
	}
	return (
		<p id={id} role="alert" style={{ margin: 0 }}>
			{error}
		</p>
	);
}

function CreatedToken({ created }: { readonly created: Option.Option<{ readonly name: string; readonly value: string }> }) {
	if (Option.isNone(created)) {
		return null;
	}
	const { name, value } = created.value;
	return (
		<div style={{ display: "grid", gap: "0.5rem" }}>
			<p role="status" style={{ margin: 0 }}>
				The token for {name}. Copy it now, because it is not shown again.
			</p>
			<CopiedText key={value} text={value} />
		</div>
	);
}

function TokenRow({ token: { createdAt, id, name, usedAt } }: { readonly token: PersonalToken }) {
	const revoke = useAction(useClient(PersonalTokens).revoke);
	return (
		<ProgramRow
			action="Remove"
			detail={`Created ${day(createdAt)} · ${usedAt === null ? "Never used" : `Last used ${day(usedAt)}`}`}
			disabled={revoke.pending}
			name={name}
			onAction={() => revoke.dispatch({ id })}
		/>
	);
}

function day(at: DateTime.Utc) {
	return DateTime.formatLocal(at, { dateStyle: "medium" });
}
