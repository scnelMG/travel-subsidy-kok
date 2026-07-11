import type { BenefitStatus, Subsidy } from "./types";

export type SubsidyEligibilityDisplay = {
  readonly statusLabel: BenefitStatus;
  readonly canApplyInToss: boolean;
  readonly nextActionLabel: string;
  readonly reason: string;
};

export function getSubsidyEligibilityDisplay(
  subsidy: Subsidy,
): SubsidyEligibilityDisplay {
  const canApplyInToss =
    subsidy.applicationMode === "toss_apply" && subsidy.partnershipConfirmed;

  if (subsidy.statusLabel === "조건 확인 필요") {
    return {
      statusLabel: "조건 확인 필요",
      canApplyInToss,
      nextActionLabel:
        subsidy.applicationMode === "official_link"
          ? "공식 페이지에서 조건 확인"
          : "조건 확인",
      reason: subsidy.eligibilityRules.join(" "),
    };
  }

  if (subsidy.statusLabel === "마감 또는 대상 아님") {
    return {
      statusLabel: "마감 또는 대상 아님",
      canApplyInToss: false,
      nextActionLabel: "다른 혜택 보기",
      reason: "현재 추천 가능한 지원 혜택이 아닙니다.",
    };
  }

  return {
    statusLabel: subsidy.statusLabel,
    canApplyInToss,
    nextActionLabel: canApplyInToss ? "토스에서 신청" : "신청 전 조건 확인",
    reason: subsidy.eligibilityRules.join(" "),
  };
}
