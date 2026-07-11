import catalogData from "./catalog.json";
import type { TravelCatalog } from "./types";

export const catalog = catalogData as TravelCatalog;

export const activeSubsidies = catalog.subsidies.filter(
  subsidy => subsidy.statusLabel !== "마감 또는 대상 아님",
);

export const recommendedCourses = catalog.courses.filter(course =>
  course.subsidyIds.some(subsidyId =>
    activeSubsidies.some(subsidy => subsidy.id === subsidyId),
  ),
);
