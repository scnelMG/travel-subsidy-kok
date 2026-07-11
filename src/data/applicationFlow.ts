import type { ApplicationMode, Subsidy, TravelCatalog } from "./types";
import {
  resolveOfficialUrlAction,
  type OfficialUrlAction,
} from "../platform/externalUrl.ts";

export type ApplicationFlow = {
  readonly mode: ApplicationMode;
  readonly canApplyInToss: boolean;
  readonly requiresChecklist: boolean;
  readonly primaryActionLabel: string;
  readonly checklistItems: readonly string[];
  readonly officialUrl: string;
  readonly officialAction: OfficialUrlAction;
  readonly officialLinkLabel: string;
  readonly sourceSummary: string;
};

function assertNever(value: never): never {
  throw new Error(`Unhandled application mode: ${String(value)}`);
}

export function getApplicationFlow(
  subsidy: Subsidy,
  sourceLinks: TravelCatalog["sourceLinks"] = [],
): ApplicationFlow {
  const canApplyInToss = false;
  const sourceSummary = `${subsidy.sourceOwner} · 마지막 확인 ${subsidy.lastCheckedAt}`;
  const officialLinkLabel = "공식 신청 페이지";
  const officialAction = resolveOfficialUrlAction({
    officialUrl: subsidy.officialUrl,
    sourceLinks,
    statusLabel: subsidy.statusLabel,
  });
  const getPrimaryActionLabel = (fallbackLabel: string): string =>
    officialAction.kind === "supported"
      ? officialAction.label
      : sourceLinks.length > 0
        ? officialAction.label
        : fallbackLabel;

  switch (subsidy.applicationMode) {
    case "toss_apply":
      return {
        mode: subsidy.applicationMode,
        canApplyInToss,
        requiresChecklist: !canApplyInToss,
        primaryActionLabel: getPrimaryActionLabel("신청 전 준비 확인"),
        checklistItems: subsidy.eligibilityRules,
        officialUrl: subsidy.officialUrl,
        officialAction,
        officialLinkLabel,
        sourceSummary,
      };
    case "toss_prepare":
      return {
        mode: subsidy.applicationMode,
        canApplyInToss: false,
        requiresChecklist: true,
        primaryActionLabel: getPrimaryActionLabel("토스에서 준비 정보 확인"),
        checklistItems: subsidy.eligibilityRules,
        officialUrl: subsidy.officialUrl,
        officialAction,
        officialLinkLabel,
        sourceSummary,
      };
    case "official_link":
      return {
        mode: subsidy.applicationMode,
        canApplyInToss: false,
        requiresChecklist: true,
        primaryActionLabel: getPrimaryActionLabel("체크리스트 완료 후 공식 페이지 열기"),
        checklistItems: subsidy.eligibilityRules,
        officialUrl: subsidy.officialUrl,
        officialAction,
        officialLinkLabel,
        sourceSummary,
      };
    case "info_only":
      return {
        mode: subsidy.applicationMode,
        canApplyInToss: false,
        requiresChecklist: false,
        primaryActionLabel: getPrimaryActionLabel("조건 정보 보기"),
        checklistItems: subsidy.eligibilityRules,
        officialUrl: subsidy.officialUrl,
        officialAction,
        officialLinkLabel,
        sourceSummary,
      };
    default:
      return assertNever(subsidy.applicationMode);
  }
}
