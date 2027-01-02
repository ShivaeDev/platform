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
import { duplicateFunction } from "#rules/duplicateFunction.ts";
import { effectPolicy } from "#rules/effect/policy.ts";
import { ascii } from "#rules/files/ascii.ts";
import { distinctCase } from "#rules/files/distinctCase.ts";
import { folderNames } from "#rules/files/folderNames.ts";
import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { otherNames } from "#rules/files/otherNames.ts";
import { adminPaths } from "#rules/imports/adminPaths.ts";
import { importsAliased } from "#rules/imports/aliased.ts";
import { importCycles } from "#rules/imports/cycles.ts";
import { effectNames } from "#rules/imports/effectNames.ts";
import { importFences } from "#rules/imports/fences.ts";
import { importsManifest } from "#rules/imports/manifest.ts";
import { noTestCode } from "#rules/imports/noTestCode.ts";
import { importsRuntime } from "#rules/imports/runtime.ts";
import { manifestsApplication } from "#rules/manifestsApplication.ts";
import { manifestsDependencyPins } from "#rules/manifestsDependencyPins.ts";
import { manifestsExportsShape } from "#rules/manifestsExportsShape.ts";
import { manifestsNoTestKits } from "#rules/manifestsNoTestKits.ts";
import { manifestsReplacedPackages } from "#rules/manifestsReplacedPackages.ts";
import { manifestsSorted } from "#rules/manifestsSorted.ts";
import { manifestsValid } from "#rules/manifestsValid.ts";
import { maxDepth } from "#rules/maxDepth.ts";
import { maxLines } from "#rules/maxLines.ts";
import { noBarrel } from "#rules/noBarrel.ts";
import { jsxConditionals } from "#rules/react/jsxConditionals.ts";
import { lostChange } from "#rules/screens/lostChange.ts";
import { adapterOnlyFakes } from "#rules/stories/adapterOnlyFakes.ts";
import { authSql } from "#rules/stories/authSql.ts";
import { checksSomething } from "#rules/stories/checksSomething.ts";
import { clockInQueries } from "#rules/stories/clockInQueries.ts";
import { domainOutcomes } from "#rules/stories/domainOutcomes.ts";
import { storyEngine } from "#rules/stories/engine.ts";
import { globalRetries } from "#rules/stories/globalRetries.ts";
import { groupedOutcomes } from "#rules/stories/groupedOutcomes.ts";
import { namedValues } from "#rules/stories/namedValues.ts";
import { openRoutes } from "#rules/stories/openRoutes.ts";
import { queueSql } from "#rules/stories/queueSql.ts";
import { rawServers } from "#rules/stories/rawServers.ts";
import { rawSql } from "#rules/stories/rawSql.ts";
import { specHelpers } from "#rules/stories/specHelpers.ts";
import { storySpecs } from "#rules/stories/specs.ts";
import { waitOnEvents } from "#rules/stories/waitOnEvents.ts";
import { whoseSql } from "#rules/stories/whoseSql.ts";
import { biomeOverrides } from "#rules/suppressions/biomeOverrides.ts";
import { hiddenCasts } from "#rules/suppressions/hiddenCasts.ts";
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
	duplicateFunction,
	jsxConditionals,
	lostChange,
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
	hiddenCasts,
	biomeOverrides,
	biome,
	importCycles,
	importFences,
	importsRuntime,
	importsManifest,
	importsAliased,
	effectNames,
	adminPaths,
	noTestCode,
	manifestsValid,
	manifestsSorted,
	manifestsExportsShape,
	manifestsNoTestKits,
	manifestsApplication,
	manifestsReplacedPackages,
	namedAfterExport,
	folderNames,
	distinctCase,
	otherNames,
	testsFollow,
	testsColocated,
	storySpecs,
	checksSomething,
	adapterOnlyFakes,
	globalRetries,
	rawServers,
	storyEngine,
	queueSql,
	authSql,
	whoseSql,
	rawSql,
	openRoutes,
	clockInQueries,
	specHelpers,
	namedValues,
	domainOutcomes,
	groupedOutcomes,
	waitOnEvents,
] as const;
