import type { Course, PaymentMethod, Subsidy, TravelCatalog } from "./types";

export type BenefitPreference = PaymentMethod | "any";
export type DepartureAvailability = "this_weekend" | "later";

export type TravelPreference = {
  readonly companionType: Course["companionType"][number];
  readonly mobility: Course["mobility"][number];
  readonly tasteTagIds: readonly string[];
  readonly stayRequired: boolean;
  readonly benefitPreference?: BenefitPreference;
  readonly departureAvailability?: DepartureAvailability;
};

export type ScoreBreakdown = {
  readonly key: "subsidy" | "taste" | "mobility" | "summer" | "companion" | "share" | "stay";
  readonly label: string;
  readonly score: number;
  readonly maxScore: number;
  readonly reason: string;
};

export type RankedCourse = {
  readonly course: Course;
  readonly score: number;
  readonly reasons: readonly string[];
  readonly scoreBreakdown: readonly ScoreBreakdown[];
  readonly availableSubsidies: readonly Subsidy[];
};

type ScorePart = {
  readonly key: ScoreBreakdown["key"];
  readonly label: string;
  readonly score: number;
  readonly maxScore: number;
  readonly reason?: string;
};

const MAX_SCORE = {
  subsidy: 35,
  taste: 25,
  mobility: 15,
  summer: 10,
  companion: 10,
  share: 5,
  stay: 8,
} as const;

function isAvailableSubsidy(subsidy: Subsidy | undefined): subsidy is Subsidy {
  return subsidy !== undefined && subsidy.statusLabel !== "마감 또는 대상 아님";
}

function scoreSubsidyFit(
  subsidies: readonly Subsidy[],
  preference: TravelPreference,
): ScorePart {
  const preferredBenefit =
    preference.benefitPreference !== undefined &&
    preference.benefitPreference !== "any" &&
    subsidies.some(subsidy => subsidy.paymentMethod === preference.benefitPreference);

  if (subsidies.some(subsidy => subsidy.statusLabel === "신청접수중")) {
    return {
      key: "subsidy",
      label: "지원금 적합도",
      score: preferredBenefit ? MAX_SCORE.subsidy : 32,
      maxScore: MAX_SCORE.subsidy,
      reason: preferredBenefit
        ? "선호한 혜택 방식과 신청 가능한 지원이 함께 맞아요"
        : "신청 가능한 지역 지원 혜택이 연결되어 있어요",
    };
  }

  if (subsidies.some(subsidy => subsidy.statusLabel === "준비중")) {
    return {
      key: "subsidy",
      label: "지원금 적합도",
      score: 24,
      maxScore: MAX_SCORE.subsidy,
      reason: "곧 확인할 수 있는 지원 혜택 후보예요",
    };
  }

  return {
    key: "subsidy",
    label: "지원금 적합도",
    score: 18,
    maxScore: MAX_SCORE.subsidy,
    reason: "조건 확인이 필요한 지역 지원 혜택이에요",
  };
}

function scoreTasteFit(course: Course, preference: TravelPreference): ScorePart {
  const matchCount = preference.tasteTagIds.filter(tagId =>
    course.tasteTagIds.includes(tagId),
  ).length;

  return {
    key: "taste",
    label: "취향 일치",
    score: Math.min(MAX_SCORE.taste, matchCount * 13),
    maxScore: MAX_SCORE.taste,
    reason:
      matchCount > 0
        ? `선택한 취향 태그가 ${matchCount}개 맞아요`
        : "선택한 취향과 직접 맞는 태그는 적어요",
  };
}

function scoreMobilityFit(course: Course, preference: TravelPreference): ScorePart {
  const matched = course.mobility.includes(preference.mobility);

  return {
    key: "mobility",
    label: "이동 편의",
    score: matched ? MAX_SCORE.mobility : 0,
    maxScore: MAX_SCORE.mobility,
    reason: matched
      ? preference.mobility === "public_transport"
        ? "대중교통으로 이동하기 편한 동선이에요"
        : "선택한 이동 방식과 맞아요"
      : "선택한 이동 방식과는 거리가 있어요",
  };
}

function scoreSummerFit(course: Course, preference: TravelPreference): ScorePart {
  const summerCourse = course.seasonTags.includes("summer");
  const thisWeekend = preference.departureAvailability === "this_weekend";

  return {
    key: "summer",
    label: "출발 가능성",
    score: summerCourse && thisWeekend ? MAX_SCORE.summer : summerCourse ? 8 : 0,
    maxScore: MAX_SCORE.summer,
    reason:
      summerCourse && thisWeekend
        ? "이번 주말에 바로 떠올리기 좋은 여름 코스예요"
        : summerCourse
          ? "여름 여행 태그가 있는 코스예요"
          : "여름 우선 코스는 아니에요",
  };
}

function scoreCompanionFit(course: Course, preference: TravelPreference): ScorePart {
  if (
    preference.companionType === "solo" &&
    course.companionType.includes("solo")
  ) {
    return {
      key: "companion",
      label: "동행 맞춤",
      score: MAX_SCORE.companion,
      maxScore: MAX_SCORE.companion,
      reason: "혼자 이동하기 편한 코스예요",
    };
  }

  if (course.companionType.includes(preference.companionType)) {
    return {
      key: "companion",
      label: "동행 맞춤",
      score: 8,
      maxScore: MAX_SCORE.companion,
      reason: "동행 유형과 잘 맞는 코스예요",
    };
  }

  return {
    key: "companion",
    label: "동행 맞춤",
    score: 0,
    maxScore: MAX_SCORE.companion,
    reason: "선택한 동행 유형과는 덜 맞아요",
  };
}

function scoreStayFit(course: Course, preference: TravelPreference): ScorePart {
  if (!preference.stayRequired) {
    return {
      key: "stay",
      label: "숙박 선호",
      score: 0,
      maxScore: MAX_SCORE.stay,
      reason: "숙박 우선 조건을 선택하지 않았어요",
    };
  }

  if (course.duration !== "one_night_two_days") {
    return {
      key: "stay",
      label: "숙박 선호",
      score: -12,
      maxScore: MAX_SCORE.stay,
      reason: "숙박 선호와는 일정이 맞지 않아요",
    };
  }

  return {
    key: "stay",
    label: "숙박 선호",
    score: MAX_SCORE.stay,
    maxScore: MAX_SCORE.stay,
    reason: "숙박 일정과 맞는 1박 2일 코스예요",
  };
}

function scoreShareHook(course: Course): ScorePart {
  return {
    key: "share",
    label: "공유 매력",
    score: course.shareHook.length > 0 ? MAX_SCORE.share : 0,
    maxScore: MAX_SCORE.share,
    reason:
      course.shareHook.length > 0
        ? "저장하고 공유하기 좋은 설명이 있어요"
        : "공유 문구가 아직 부족해요",
  };
}

function toBreakdown(part: ScorePart): ScoreBreakdown {
  return {
    key: part.key,
    label: part.label,
    score: part.score,
    maxScore: part.maxScore,
    reason: part.reason ?? part.label,
  };
}

function scoreCourse(
  course: Course,
  subsidiesById: ReadonlyMap<string, Subsidy>,
  preference: TravelPreference,
): RankedCourse | undefined {
  const availableSubsidies = course.subsidyIds
    .map(subsidyId => subsidiesById.get(subsidyId))
    .filter(isAvailableSubsidy);

  if (availableSubsidies.length === 0) {
    return undefined;
  }

  const parts = [
    scoreSubsidyFit(availableSubsidies, preference),
    scoreTasteFit(course, preference),
    scoreMobilityFit(course, preference),
    scoreSummerFit(course, preference),
    scoreCompanionFit(course, preference),
    scoreStayFit(course, preference),
    scoreShareHook(course),
  ];
  const scoreBreakdown = parts.map(toBreakdown);

  return {
    course,
    score: scoreBreakdown.reduce((sum, part) => sum + part.score, 0),
    reasons: scoreBreakdown
      .filter(part => part.score > 0)
      .map(part => part.reason),
    scoreBreakdown,
    availableSubsidies,
  };
}

export function rankRecommendedCourses(
  catalog: TravelCatalog,
  preference: TravelPreference,
): readonly RankedCourse[] {
  const subsidiesById = new Map(
    catalog.subsidies.map(subsidy => [subsidy.id, subsidy]),
  );

  return catalog.courses
    .map(course => scoreCourse(course, subsidiesById, preference))
    .filter((item): item is RankedCourse => item !== undefined)
    .sort((left, right) => right.score - left.score);
}
