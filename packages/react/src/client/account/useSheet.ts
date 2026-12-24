import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { useState } from "react";

export function useSheet(name: string) {
	const { hash } = useRouter<AnyRouter>().state.location;
	return useState(hash === name);
}
