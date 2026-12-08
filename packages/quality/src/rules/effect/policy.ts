import { adapterBridges } from "#rules/effect/adapterBridges.ts";
import { adapterImports } from "#rules/effect/adapterImports.ts";
import { effectBoundary } from "#rules/effect/boundary.ts";
import { contextCapture } from "#rules/effect/contextCapture.ts";
import { failureHonesty } from "#rules/effect/failureHonesty.ts";
import { hostCors } from "#rules/effect/hostCors.ts";
import { inlinePlatformProvide } from "#rules/effect/inlinePlatformProvide.ts";
import { processStarts } from "#rules/effect/processStarts.ts";
import { rpcBoundary } from "#rules/effect/rpcBoundary.ts";
import { serviceDefinitionAssembly } from "#rules/effect/serviceDefinitionAssembly.ts";
import { serviceFolders } from "#rules/effect/serviceFolders.ts";
import { serviceIds } from "#rules/effect/serviceIds.ts";
import { serviceModel } from "#rules/effect/serviceModel.ts";
import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { sharedErrorClasses } from "#rules/effect/sharedErrorClasses.ts";
import { unsafeCalls } from "#rules/effect/unsafeCalls.ts";

export const effectPolicy = [
	adapterBridges,
	adapterImports,
	effectBoundary,
	contextCapture,
	failureHonesty,
	hostCors,
	inlinePlatformProvide,
	processStarts,
	rpcBoundary,
	serviceDefinitionAssembly,
	serviceFolders,
	serviceIds,
	serviceModel,
	serviceParameters,
	sharedErrorClasses,
	unsafeCalls,
] as const;
