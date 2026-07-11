export const APP_STEPS = [
  "home",
  "input",
  "results",
  "detail",
  "checklist",
  "saved",
] as const;

export type AppStep = (typeof APP_STEPS)[number];

export type StepNavigationState = {
  readonly step: AppStep;
  readonly title: string;
  readonly canGoBack: boolean;
  readonly backStep: AppStep | undefined;
};

type StepNavigationConfig = {
  readonly title: string;
  readonly fallbackBackStep?: AppStep;
};

const STEP_NAVIGATION = {
  home: {
    title: "여름 여행 지원금",
  },
  input: {
    title: "조건 고르기",
    fallbackBackStep: "home",
  },
  results: {
    title: "추천 결과",
    fallbackBackStep: "home",
  },
  detail: {
    title: "코스 상세",
    fallbackBackStep: "results",
  },
  checklist: {
    title: "신청 전 체크리스트",
    fallbackBackStep: "detail",
  },
  saved: {
    title: "저장한 코스",
    fallbackBackStep: "results",
  },
} as const satisfies Record<AppStep, StepNavigationConfig>;

export function isAppStep(value: unknown): value is AppStep {
  switch (value) {
    case "home":
    case "input":
    case "results":
    case "detail":
    case "checklist":
    case "saved":
      return true;
    default:
      return false;
  }
}

export function resetWindowScroll(): void {
  if (typeof window === "undefined" || typeof window.scrollTo !== "function") {
    return;
  }

  window.scrollTo(0, 0);
}

export function resolveBackStep(
  currentStep: AppStep,
  history: readonly AppStep[],
): AppStep | undefined {
  if (currentStep === "home") {
    return undefined;
  }

  const previousStep = history.length > 0 ? history[history.length - 1] : undefined;
  if (previousStep !== undefined && previousStep !== currentStep) {
    return previousStep;
  }

  return STEP_NAVIGATION[currentStep].fallbackBackStep;
}

export function getStepNavigation(
  step: AppStep,
  history: readonly AppStep[],
): StepNavigationState {
  const backStep = resolveBackStep(step, history);

  return {
    step,
    title: STEP_NAVIGATION[step].title,
    canGoBack: backStep !== undefined,
    backStep,
  };
}
