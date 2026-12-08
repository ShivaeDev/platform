import { biome } from "#rules/biome.ts";
import { maxPerFile } from "#rules/comments/maxPerFile.ts";
import { noBanner } from "#rules/comments/noBanner.ts";
import { noEnvironmentPragma } from "#rules/comments/noEnvironmentPragma.ts";
import { noJsdoc } from "#rules/comments/noJsdoc.ts";
import { noLineReference } from "#rules/comments/noLineReference.ts";
import { noPrReference } from "#rules/comments/noPrReference.ts";
import { noTodo } from "#rules/comments/noTodo.ts";
import { agentLinks } from "#rules/docs/agentLinks.ts";
import { docsReferences } from "#rules/docs/references.ts";
import { repositoryPaths } from "#rules/docs/repositoryPaths.ts";
import { docsUnversionedInstalls } from "#rules/docs/unversionedInstalls.ts";
import { effectPolicy } from "#rules/effect/policy.ts";
import { rpcHandlers } from "#rules/effect/rpcHandlers.ts";
import { toolHandlers } from "#rules/effect/toolHandlers.ts";
import { ascii } from "#rules/files/ascii.ts";
import { distinctCase } from "#rules/files/distinctCase.ts";
import { folderNames } from "#rules/files/folderNames.ts";
import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { otherNames } from "#rules/files/otherNames.ts";
import { adminPaths } from "#rules/imports/adminPaths.ts";
import { importsAliased } from "#rules/imports/aliased.ts";
import { importCycles } from "#rules/imports/cycles.ts";
import { importFences } from "#rules/imports/fences.ts";
import { importsManifest } from "#rules/imports/manifest.ts";
import { noTestCode } from "#rules/imports/noTestCode.ts";
import { importsResolvable } from "#rules/imports/resolvable.ts";
import { importsRuntime } from "#rules/imports/runtime.ts";
import { manifestsApplication } from "#rules/manifestsApplication.ts";
import { manifestsDependencyPins } from "#rules/manifestsDependencyPins.ts";
import { manifestsExportsShape } from "#rules/manifestsExportsShape.ts";
import { manifestsNoTestKits } from "#rules/manifestsNoTestKits.ts";
import { manifestsSorted } from "#rules/manifestsSorted.ts";
import { manifestsSourceFirst } from "#rules/manifestsSourceFirst.ts";
import { manifestsValid } from "#rules/manifestsValid.ts";
import { maxDepth } from "#rules/maxDepth.ts";
import { maxLines } from "#rules/maxLines.ts";
import { noBarrel } from "#rules/noBarrel.ts";
import { oldOperationForm } from "#rules/oldOperationForm.ts";
import { jsxConditionals } from "#rules/react/jsxConditionals.ts";
import { nestedComponents } from "#rules/react/nestedComponents.ts";
import { adapterOnlyFakes } from "#rules/stories/adapterOnlyFakes.ts";
import { authSql } from "#rules/stories/authSql.ts";
import { databaseUrl } from "#rules/stories/databaseUrl.ts";
import { domainOutcomes } from "#rules/stories/domainOutcomes.ts";
import { storyEngine } from "#rules/stories/engine.ts";
import { globalRetries } from "#rules/stories/globalRetries.ts";
import { groupedOutcomes } from "#rules/stories/groupedOutcomes.ts";
import { httpStatus } from "#rules/stories/httpStatus.ts";
import { importedChangeKeys } from "#rules/stories/importedChangeKeys.ts";
import { namedValues } from "#rules/stories/namedValues.ts";
import { nodeEnv } from "#rules/stories/nodeEnv.ts";
import { noExpect } from "#rules/stories/noExpect.ts";
import { noLimitImports } from "#rules/stories/noLimitImports.ts";
import { positiveRefusals } from "#rules/stories/positiveRefusals.ts";
import { publicUrl } from "#rules/stories/publicUrl.ts";
import { queueReadouts } from "#rules/stories/queueReadouts.ts";
import { queueSql } from "#rules/stories/queueSql.ts";
import { rawServers } from "#rules/stories/rawServers.ts";
import { storySetup } from "#rules/stories/setup.ts";
import { specHelpers } from "#rules/stories/specHelpers.ts";
import { storySpecs } from "#rules/stories/specs.ts";
import { waitOnEvents } from "#rules/stories/waitOnEvents.ts";
import { biomeOverrides } from "#rules/suppressions/biomeOverrides.ts";
import { noDoubleCast } from "#rules/suppressions/noDoubleCast.ts";
import { noIgnoreDeprecations } from "#rules/suppressions/noIgnoreDeprecations.ts";
import { noInline } from "#rules/suppressions/noInline.ts";
import { testsColocated } from "#rules/test-names/colocated.ts";
import { testsFollow } from "#rules/test-names/follow.ts";
import { unusedCode } from "#rules/unusedCode.ts";

export const builtInRules = [
	...effectPolicy,
	agentLinks,
	repositoryPaths,
	ascii,
	manifestsDependencyPins,
	unusedCode,
	jsxConditionals,
	nestedComponents,
	maxLines,
	maxDepth,
	noBarrel,
	noJsdoc,
	noLineReference,
	noPrReference,
	noBanner,
	noTodo,
	noEnvironmentPragma,
	maxPerFile,
	docsReferences,
	docsUnversionedInstalls,
	noInline,
	noDoubleCast,
	noIgnoreDeprecations,
	biomeOverrides,
	biome,
	importCycles,
	importFences,
	importsRuntime,
	importsResolvable,
	importsManifest,
	importsAliased,
	adminPaths,
	noTestCode,
	manifestsValid,
	manifestsSorted,
	manifestsSourceFirst,
	manifestsExportsShape,
	manifestsNoTestKits,
	manifestsApplication,
	namedAfterExport,
	folderNames,
	distinctCase,
	otherNames,
	testsFollow,
	testsColocated,
	storySetup,
	storySpecs,
	adapterOnlyFakes,
	globalRetries,
	databaseUrl,
	rawServers,
	storyEngine,
	queueSql,
	queueReadouts,
	importedChangeKeys,
	authSql,
	noExpect,
	specHelpers,
	httpStatus,
	nodeEnv,
	publicUrl,
	toolHandlers,
	rpcHandlers,
	namedValues,
	noLimitImports,
	domainOutcomes,
	positiveRefusals,
	groupedOutcomes,
	waitOnEvents,
	oldOperationForm,
] as const;
