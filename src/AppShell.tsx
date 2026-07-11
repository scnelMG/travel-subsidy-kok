import { Button, Top, TopNavigation, TopNavigationBackButton } from "@toss/tds-mobile";

import type { AppStep, StepNavigationState } from "./platform/navigation";
import type { SafeAreaStyle } from "./platform/safeArea";

type AppShellProps = {
  readonly children: React.ReactNode;
  readonly navigation: StepNavigationState;
  readonly safeAreaStyle: SafeAreaStyle;
  readonly subsidyCount: number;
  readonly savedCount: number;
  readonly step: AppStep;
  readonly onBack: () => void;
  readonly onMetricResults: () => void;
  readonly onMetricSaved: () => void;
  readonly onInput: () => void;
  readonly onResults: () => void;
};

export function AppShell({
  children,
  navigation,
  safeAreaStyle,
  subsidyCount,
  savedCount,
  step,
  onBack,
  onMetricResults,
  onMetricSaved,
  onInput,
  onResults,
}: AppShellProps) {
  return (
    <main className="app" style={safeAreaStyle}>
      <TopNavigation
        className="app-navigation"
        background="blur"
        content={<span className="app-navigation-title">{navigation.title}</span>}
        leading={
          navigation.canGoBack ? (
            <TopNavigationBackButton aria-label="이전 화면" onClick={onBack} />
          ) : null
        }
        withSafeAreaTop={false}
      />

      <section className="app-intro" aria-label="여름 휴가 지원금 여행 코스 추천">
        <Top
          title={
            <Top.TitleParagraph size={22}>
              여름 휴가 지원금 여행 코스 추천
            </Top.TitleParagraph>
          }
          subtitleBottom={
            <Top.SubtitleParagraph size={17}>
              조건을 고르면 신청 가능한 지원금과 여행 코스를 공식 출처 기준으로 추천해요.
            </Top.SubtitleParagraph>
          }
        />
      </section>

      <section className="summary-panel" aria-label="추천 준비 현황">
        <button className="metric-cell" type="button" onClick={onMetricResults}>
          <strong>{subsidyCount}개 혜택</strong>
          <span>공식 출처로 확인해요</span>
        </button>
        <button className="metric-cell" type="button" onClick={onMetricSaved}>
          <strong>{savedCount}개 저장</strong>
          <span>저장한 코스를 봐요</span>
        </button>
      </section>

      {children}

      <section className="notice">
        <strong>안내</strong>
        <p>
          지원금별 대상과 지급 조건은 지역·기관 공식 안내에서 확인해요.
          공식 신청 페이지로 이동하기 전에 체크리스트로 준비 상태를 점검해요.
        </p>
      </section>

      <div className="cta-bar">
        {step === "home" ? (
          <Button className="app-cta" display="block" onClick={onInput}>내 여행 조건 고르기</Button>
        ) : null}
        {step === "input" ? (
          <Button className="app-cta" display="block" onClick={onResults}>추천 결과 보기</Button>
        ) : null}
        {step !== "home" && step !== "input" ? (
          <Button className="app-cta" display="block" onClick={onInput}>조건 다시 고르기</Button>
        ) : null}
      </div>
    </main>
  );
}
