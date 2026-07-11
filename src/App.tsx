import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  ChecklistScreen,
  DetailScreen,
  HomeScreen,
  InputScreen,
  ResultsScreen,
  SavedScreen,
} from "./AppScreens";
import { AppShell } from "./AppShell";
import { catalog } from "./data/catalog";
import { getApplicationFlow } from "./data/applicationFlow";
import { rankRecommendedCourses, type TravelPreference } from "./data/recommendation";
import { createSavedCourseRepository } from "./data/savedCourses";
import {
  createSavedCourseSharePayload,
  createShareCard,
} from "./data/sharePolicy";
import { getSubsidyEligibilityDisplay } from "./data/subsidyEligibility";
import type { Course } from "./data/types";
import { platformCapabilities } from "./platform/capabilities";
import {
  getStepNavigation,
  resetWindowScroll,
  resolveBackStep,
  type AppStep,
} from "./platform/navigation";
import { getSafeAreaStyle } from "./platform/safeArea";
import { openOfficialUrl } from "./platform/externalUrl";
import { shareCourse } from "./platform/share";
import { createPlatformFirstStorage } from "./platform/storage";
import "./styles/app-base.css";
import "./styles/app-shell.css";
import "./styles/app-content.css";

const DEFAULT_PREFERENCE: TravelPreference = {
  companionType: "solo",
  mobility: "public_transport",
  tasteTagIds: ["quiet-healing", "walkable"],
  stayRequired: false,
  benefitPreference: "any",
  departureAvailability: "this_weekend",
};

const SAVED_STORAGE_KEY = "travel-subsidy-kok.savedCourses.v2";
const SAFE_AREA_STYLE = getSafeAreaStyle();
const useStepTransitionEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;
const savedCourseRepository = createSavedCourseRepository({
  catalog,
  storage: createPlatformFirstStorage(),
  storageKey: SAVED_STORAGE_KEY,
});

function getRegionName(regionId: string): string {
  return catalog.regions.find(region => region.id === regionId)?.name ?? "지역";
}

function getRegion(regionId: string) {
  return catalog.regions.find(region => region.id === regionId);
}

function getCourseSubsidy(course: Course) {
  return catalog.subsidies.find(subsidy => course.subsidyIds.includes(subsidy.id));
}

function App() {
  const [step, setStep] = useState<AppStep>("home");
  const [preference, setPreference] = useState<TravelPreference>(DEFAULT_PREFERENCE);
  const [selectedCourseId, setSelectedCourseId] = useState("gangjin-solo-healing-day");
  const [savedIds, setSavedIds] = useState<readonly string[]>([]);
  const [savedActionStatus, setSavedActionStatus] = useState<string | undefined>();
  const [applicationActionStatus, setApplicationActionStatus] = useState<string | undefined>();

  const rankedCourses = useMemo(
    () => rankRecommendedCourses(catalog, preference),
    [preference],
  );
  const selectedRanked =
    rankedCourses.find(item => item.course.id === selectedCourseId) ?? rankedCourses[0];
  const selectedCourse = selectedRanked?.course;
  const selectedSubsidy = selectedCourse ? getCourseSubsidy(selectedCourse) : undefined;
  const applicationFlow = selectedSubsidy
    ? getApplicationFlow(selectedSubsidy, catalog.sourceLinks)
    : undefined;
  const eligibility = selectedSubsidy
    ? getSubsidyEligibilityDisplay(selectedSubsidy)
    : undefined;
  const savedCourses = useMemo(
    () =>
      savedIds.flatMap(courseId => {
        const course = catalog.courses.find(item => item.id === courseId);
        return course === undefined ? [] : [course];
      }),
    [savedIds],
  );

  function updatePreference(next: Partial<TravelPreference>) {
    setPreference(current => ({ ...current, ...next }));
  }

  const [history, setHistory] = useState<readonly AppStep[]>([]);
  const navigation = useMemo(() => getStepNavigation(step, history), [history, step]);

  useStepTransitionEffect(() => {
    resetWindowScroll();
  }, [step]);

  useEffect(() => {
    let isActive = true;

    void savedCourseRepository.list().then(courses => {
      if (isActive) {
        setSavedIds(courses.map(course => course.id));
      }
    });

    return () => {
      isActive = false;
    };
  }, []);

  const navigateToStep = useCallback(
    (nextStep: AppStep) => {
      if (nextStep === step) {
        return;
      }

      setHistory(current => [...current, step]);
      setStep(nextStep);
    },
    [step],
  );

  const handleBack = useCallback(() => {
    const backStep = resolveBackStep(step, history);
    if (backStep === undefined) {
      return;
    }

    setHistory(current => current.slice(0, -1));
    setStep(backStep);
  }, [history, step]);

  useEffect(
    () => platformCapabilities.back.subscribe(handleBack),
    [handleBack],
  );

  function openCourse(courseId: string, nextStep: AppStep) {
    setSelectedCourseId(courseId);
    navigateToStep(nextStep);
  }

  async function handleToggleSaved(courseId: string): Promise<void> {
    const saved = savedIds.includes(courseId);
    const nextSavedIds = saved
      ? await savedCourseRepository.remove(courseId)
      : await savedCourseRepository.save(courseId);

    setSavedIds(nextSavedIds);
    setSavedActionStatus(saved ? "저장을 해제했어요." : "저장했어요.");
  }

  async function handleRemoveSaved(courseId: string): Promise<void> {
    setSavedIds(await savedCourseRepository.remove(courseId));
    setSavedActionStatus("저장을 해제했어요.");
  }

  async function handleShareSaved(courseId: string): Promise<void> {
    const course = savedCourses.find(item => item.id === courseId);
    const region = course ? getRegion(course.regionId) : undefined;

    if (course === undefined || region === undefined) {
      setSavedActionStatus("공유할 저장 코스를 먼저 선택해 주세요.");
      return;
    }

    const result = await shareCourse(
      createSavedCourseSharePayload(createShareCard(course, region)),
    );

    if (result.kind === "shared") {
      setSavedActionStatus("저장한 코스를 공유했어요.");
      return;
    }

    if (result.kind === "copied") {
      setSavedActionStatus("공유 링크를 복사했어요.");
      return;
    }

    setSavedActionStatus("공유를 완료하지 못했어요. 링크를 직접 복사해 주세요.");
  }

  async function handleOpenOfficialUrl(): Promise<void> {
    if (applicationFlow?.officialAction.kind !== "supported") {
      setApplicationActionStatus("공식 신청 페이지는 최신 출처가 확인된 경우에만 열 수 있어요.");
      return;
    }

    const result = await openOfficialUrl(applicationFlow.officialAction.url);

    if (result.kind === "opened") {
      setApplicationActionStatus("공식 페이지를 열었어요. 신청 조건은 공식 안내에서 확인해 주세요.");
      return;
    }

    setApplicationActionStatus(result.message);
  }

  return (
    <AppShell
      navigation={navigation}
      safeAreaStyle={SAFE_AREA_STYLE}
      subsidyCount={catalog.subsidies.length}
      savedCount={savedIds.length}
      step={step}
      onBack={handleBack}
      onInput={() => navigateToStep("input")}
      onMetricResults={() => navigateToStep("results")}
      onMetricSaved={() => navigateToStep("saved")}
      onResults={() => navigateToStep("results")}
    >
      {step === "home" ? (
        <HomeScreen rankedCourses={rankedCourses} getRegionName={getRegionName} />
      ) : null}
      {step === "input" ? (
        <InputScreen preference={preference} onPreference={updatePreference} />
      ) : null}
      {step === "results" ? (
        <ResultsScreen
          rankedCourses={rankedCourses}
          getRegionName={getRegionName}
          onCourse={openCourse}
        />
      ) : null}
      {step === "detail" && selectedCourse && selectedSubsidy && eligibility ? (
        <DetailScreen
          course={selectedCourse}
          rankedCourse={selectedRanked}
          subsidy={selectedSubsidy}
          eligibility={eligibility}
          isSaved={savedIds.includes(selectedCourse.id)}
          saveStatus={savedActionStatus}
          onSave={() => {
            void handleToggleSaved(selectedCourse.id);
          }}
          onChecklist={() => navigateToStep("checklist")}
        />
      ) : null}
      {step === "checklist" && selectedSubsidy && applicationFlow ? (
        <ChecklistScreen
          subsidy={selectedSubsidy}
          flow={applicationFlow}
          actionStatus={applicationActionStatus}
          onOfficialAction={() => {
            void handleOpenOfficialUrl();
          }}
        />
      ) : null}
      {step === "saved" ? (
        <SavedScreen
          courses={savedCourses}
          getRegionName={getRegionName}
          actionStatus={savedActionStatus}
          onCourse={courseId => openCourse(courseId, "detail")}
          onRemove={courseId => {
            void handleRemoveSaved(courseId);
          }}
          onShare={courseId => {
            void handleShareSaved(courseId);
          }}
        />
      ) : null}
    </AppShell>
  );
}

export default App;
