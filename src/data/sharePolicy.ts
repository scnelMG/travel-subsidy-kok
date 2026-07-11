import type { Course, Region } from "./types";

export type ShareCard = {
  readonly title: string;
  readonly description: string;
  readonly route: string;
  readonly benefitContext: string;
  readonly personaHook: string;
  readonly requiresExternalInstall: boolean;
  readonly usesOwnedWebLanding: boolean;
};

export type CourseSharePayload = {
  readonly title: string;
  readonly text: string;
  readonly route: string;
};

export function createShareCard(course: Course, region: Region): ShareCard {
  const stayLabel =
    course.duration === "one_night_two_days" ? "숙박 가능한 " : "";
  const personaHook = course.companionType.includes("solo")
    ? "혼자 이동하기 편한 코스"
    : "함께 고르기 좋은 코스";

  return {
    title: `${region.name} ${stayLabel}지원금 코스`,
    description: course.shareHook,
    route: `/saved/${encodeURIComponent(course.id)}`,
    benefitContext: stayLabel.length > 0 ? "숙박 혜택과 맞는 일정" : "이번 주말 확인하기 좋은 지원 혜택",
    personaHook,
    requiresExternalInstall: false,
    usesOwnedWebLanding: false,
  };
}

export function createSavedCourseSharePayload(card: ShareCard): CourseSharePayload {
  return {
    title: card.title,
    text: `${card.description}\n${card.benefitContext}\n${card.personaHook}`,
    route: card.route,
  };
}
