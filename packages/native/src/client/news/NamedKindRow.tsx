import { Option } from "effect";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { KindRow } from "#client/news/KindRow.tsx";

export function NamedKindRow({ kind }: { readonly kind: string }) {
	const news = useQuery(useClient(Phones).news.query());
	const named = Option.getOrUndefined(news.data)?.find((listed) => listed.kind === kind);
	if (named === undefined) {
		return null;
	}
	return <KindRow news={named} />;
}
