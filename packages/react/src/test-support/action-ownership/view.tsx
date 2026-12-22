import { RegistryProvider } from "@effect/atom-react";
import { CatchBoundary, type ErrorComponentProps } from "@tanstack/react-router";
import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useState } from "react";
import { type ActionState, useAction } from "#client/resultState.ts";
import { Alert } from "#test/Alert.tsx";
import type { CommandName, Mode, OwnershipClient } from "#test/action-ownership/client.ts";
import { causeWords } from "#test/outcomeWords.ts";
import { StrictScreen } from "#test/StrictScreen.tsx";

export interface ControlProps {
	readonly client: OwnershipClient;
	readonly input: string;
	readonly name: CommandName;
}

function Control({ action, input, name }: ControlProps & { readonly action: ActionState<string, string, string> }) {
	return (
		<>
			<button disabled={action.pending} onClick={() => action.dispatch(input)} type="button">
				{name}
			</button>
			<Alert message={Option.getOrUndefined(AsyncResult.error(action.result))} />
			<output>{Option.getOrElse(action.data, () => "")}</output>
			<p data-cause="">{causeWords(action.cause)}</p>
		</>
	);
}

function NativeControl(props: ControlProps) {
	return <Control {...props} action={useAction(props.client.commands[props.name].atom)} />;
}

function RuntimeControl(props: ControlProps) {
	const [feedback, present] = useState("");
	const action = useAction(
		{ run: props.client.commands[props.name].run, runtime: props.client.runtime },
		{
			onFailure: (error) => present(`${props.name}: ${error}`),
			onSuccess: (value) => present(`${props.name}: ${value}`),
		},
	);
	return (
		<>
			<Control {...props} action={action} />
			<p role="status">{feedback}</p>
		</>
	);
}

function InlineRunControl(props: ControlProps) {
	const action = useAction({ run: (input: string) => props.client.commands[props.name].run(input), runtime: props.client.runtime });
	return <Control {...props} action={action} />;
}

function Crash({ error }: ErrorComponentProps) {
	const message = error instanceof Error ? error.message : "an unknown failure";
	return <p data-crash="">{message}</p>;
}

const views = { "inline run": InlineRunControl, native: NativeControl, runtime: RuntimeControl };

export function OwnershipView({ mode, strict, ...props }: ControlProps & { readonly mode: Mode; readonly strict: boolean }) {
	const View = views[mode];
	return (
		<StrictScreen strict={strict}>
			<RegistryProvider>
				<CatchBoundary errorComponent={Crash} getResetKey={() => "control"}>
					<View {...props} />
				</CatchBoundary>
			</RegistryProvider>
		</StrictScreen>
	);
}
