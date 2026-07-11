import type { ApplicationFlow } from "./data/applicationFlow";
import type { BenefitPreference, RankedCourse, TravelPreference } from "./data/recommendation";
import type { SubsidyEligibilityDisplay } from "./data/subsidyEligibility";
import type { Course, Subsidy } from "./data/types";
import { OptionGrid, ScoreList } from "./AppScreenParts";

type Step = "home" | "input" | "results" | "detail" | "checklist" | "saved";

type CourseCardProps = {
  readonly item: RankedCourse;
  readonly regionName: string;
  readonly onDetail?: () => void;
  readonly onChecklist?: () => void;
};

type InputScreenProps = {
  readonly preference: TravelPreference;
  readonly onPreference: (next: Partial<TravelPreference>) => void;
};

type DetailScreenProps = {
  readonly course: Course;
  readonly rankedCourse: RankedCourse;
  readonly subsidy: Subsidy;
  readonly eligibility: SubsidyEligibilityDisplay;
  readonly isSaved: boolean;
  readonly saveStatus?: string;
  readonly onSave: () => void;
  readonly onChecklist: () => void;
};

type ChecklistScreenProps = {
  readonly subsidy: Subsidy;
  readonly flow: ApplicationFlow;
  readonly actionStatus?: string;
  readonly onOfficialAction: () => void;
};

type SavedScreenProps = {
  readonly courses: readonly Course[];
  readonly getRegionName: (regionId: string) => string;
  readonly actionStatus?: string;
  readonly onCourse: (courseId: string) => void;
  readonly onRemove: (courseId: string) => void;
  readonly onShare: (courseId: string) => void;
};

const COMPANION_OPTIONS: readonly {
  readonly value: TravelPreference["companionType"];
  readonly label: string;
}[] = [
  { value: "solo", label: "혼여행" },
  { value: "friends", label: "친구" },
  { value: "couple", label: "커플" },
  { value: "family", label: "가족" },
];

const MOBILITY_OPTIONS: readonly {
  readonly value: TravelPreference["mobility"];
  readonly label: string;
}[] = [
  { value: "public_transport", label: "대중교통" },
  { value: "walkable", label: "도보" },
  { value: "car_recommended", label: "자가용" },
];

const BENEFIT_OPTIONS: readonly {
  readonly value: BenefitPreference;
  readonly label: string;
}[] = [
  { value: "any", label: "상관없음" },
  { value: "coupon", label: "쿠폰" },
  { value: "local_voucher", label: "지역상품권" },
  { value: "cash", label: "환급" },
];

const APPLICATION_MODE_LABELS = {
  toss_apply: "공식 신청 확인",
  toss_prepare: "준비 정보 확인",
  official_link: "공식 페이지 이동",
  info_only: "안내 확인",
} as const satisfies Record<ApplicationFlow["mode"], string>;

export function HomeScreen({
  rankedCourses,
  getRegionName,
}: {
  readonly rankedCourses: readonly RankedCourse[];
  readonly getRegionName: (regionId: string) => string;
}) {
  return (
    <section className="section">
      <div className="section-heading">
        <h2>먼저 4가지만 고르면 추천해요</h2>
        <p>이번 주말 확인할 수 있는 지원금 여행 코스를 취향과 이동 방식에 맞춰 보여줘요.</p>
      </div>
      <div className="revisit-strip">저장한 코스와 최근 추천은 이어서 확인해요.</div>
      <div className="list">
        {rankedCourses.slice(0, 2).map(item => (
          <CourseCard
            item={item}
            key={item.course.id}
            regionName={getRegionName(item.course.regionId)}
          />
        ))}
      </div>
    </section>
  );
}

export function InputScreen({ preference, onPreference }: InputScreenProps) {
  return (
    <section className="section">
      <div className="section-heading">
        <h2>내 여행 조건</h2>
        <p>동행, 이동수단, 혜택 방식, 숙박 여부를 가볍게 고르면 추천 이유가 더 분명해져요.</p>
      </div>
      <OptionGrid
        options={COMPANION_OPTIONS}
        selected={preference.companionType}
        onSelect={value => onPreference({ companionType: value })}
      />
      <OptionGrid
        options={MOBILITY_OPTIONS}
        selected={preference.mobility}
        onSelect={value => onPreference({ mobility: value })}
      />
      <OptionGrid
        options={BENEFIT_OPTIONS}
        selected={preference.benefitPreference ?? "any"}
        onSelect={value => onPreference({ benefitPreference: value })}
      />
      <button
        aria-pressed={preference.stayRequired}
        className="wide-option"
        type="button"
        onClick={() => onPreference({ stayRequired: !preference.stayRequired })}
      >
        숙박 쿠폰 가능한 1박 2일 우선 보기
      </button>
    </section>
  );
}

export function ResultsScreen({
  rankedCourses,
  getRegionName,
  onCourse,
}: {
  readonly rankedCourses: readonly RankedCourse[];
  readonly getRegionName: (regionId: string) => string;
  readonly onCourse: (courseId: string, nextStep: Step) => void;
}) {
  return (
    <section className="section">
      <div className="section-heading">
        <h2>추천 코스</h2>
        <p>지원금, 취향, 이동 편의, 출발 가능성을 나눠 계산했어요.</p>
      </div>
      <div className="list">
        {rankedCourses.slice(0, 4).map(item => (
          <CourseCard
            item={item}
            key={item.course.id}
            regionName={getRegionName(item.course.regionId)}
            onDetail={() => onCourse(item.course.id, "detail")}
            onChecklist={() => onCourse(item.course.id, "checklist")}
          />
        ))}
      </div>
    </section>
  );
}

export function DetailScreen({
  course,
  rankedCourse,
  subsidy,
  eligibility,
  isSaved,
  saveStatus,
  onSave,
  onChecklist,
}: DetailScreenProps) {
  return (
    <section className="section">
      <div className="section-heading">
        <h2>{course.title}</h2>
        <p>{course.shareHook}</p>
      </div>
      <article className="card">
        <div className="card-topline">
          <span className="pill">{eligibility.statusLabel}</span>
          <span>{subsidy.paymentMethod}</span>
        </div>
        <h3>{subsidy.name}</h3>
        <p>{eligibility.reason}</p>
        <ScoreList item={rankedCourse} />
        <small>마지막 확인: {subsidy.lastCheckedAt}</small>
      </article>
      {saveStatus ? <p className="action-status" aria-live="polite">{saveStatus}</p> : null}
      <div className="button-row sticky-actions">
        <button type="button" onClick={onSave}>{isSaved ? "저장 해제" : "코스 저장"}</button>
        <button type="button" onClick={onChecklist}>신청 전 체크하기</button>
      </div>
    </section>
  );
}

export function ChecklistScreen({
  subsidy,
  flow,
  actionStatus,
  onOfficialAction,
}: ChecklistScreenProps) {
  return (
    <section className="section">
      <div className="section-heading">
        <h2>신청 체크리스트</h2>
        <p>공식 페이지로 이동하기 전에 대상 조건, 준비물, 신청 시점을 먼저 확인해요.</p>
      </div>
      <article className="card">
        <div className="card-topline">
          <span className="pill">{APPLICATION_MODE_LABELS[flow.mode]}</span>
          <span>
            {flow.officialAction.kind === "supported" ? "공식 페이지에서 신청해요" : "공식 확인 필요"}
          </span>
        </div>
        <h3>{subsidy.name}</h3>
        <ul className="check-list">
          {flow.checklistItems.map(item => <li key={item}>{item}</li>)}
          <li>신청 시점: {subsidy.applicationTiming}</li>
          <li>{subsidy.proofRequired ? "증빙 서류를 준비해요" : "별도 증빙은 공식 안내에서 다시 확인해요"}</li>
        </ul>
        <p className="source-link">{flow.sourceSummary}</p>
        <p className="source-link">{flow.officialLinkLabel}: {flow.officialUrl}</p>
        {flow.officialAction.kind === "supported" ? (
          <button className="primary-inline" type="button" onClick={onOfficialAction}>
            {flow.officialAction.label}
          </button>
        ) : (
          <p className="action-status" aria-live="polite">{flow.officialAction.message}</p>
        )}
        {actionStatus ? <p className="action-status" aria-live="polite">{actionStatus}</p> : null}
      </article>
    </section>
  );
}

export function SavedScreen({
  courses,
  getRegionName,
  actionStatus,
  onCourse,
  onRemove,
  onShare,
}: SavedScreenProps) {
  return (
    <section className="section">
      <div className="section-heading">
        <h2>저장함과 공유 카드</h2>
        <p>이번 주말 신청 가능한 여행지나 숙박 가능한 코스를 다시 열 수 있어요.</p>
      </div>
      {actionStatus ? <p className="action-status" aria-live="polite">{actionStatus}</p> : null}
      {courses.length === 0 ? (
      <article className="card">
        <div className="card-topline">
          <span className="pill">공유 준비</span>
          <span>0개 저장</span>
        </div>
        <h3>저장한 코스가 아직 없어요</h3>
        <p>추천 결과에서 코스를 저장하면 이 화면에서 다시 열어볼 수 있어요.</p>
        <small>/saved</small>
      </article>
      ) : (
        <div className="list">
          {courses.map(course => (
            <SavedCourseCard
              course={course}
              key={course.id}
              regionName={getRegionName(course.regionId)}
              onDetail={() => onCourse(course.id)}
              onRemove={() => onRemove(course.id)}
              onShare={() => onShare(course.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function CourseCard({ item, regionName, onDetail, onChecklist }: CourseCardProps) {
  return (
    <article className="card">
      <div className="card-topline">
        <span className="pill">{regionName}</span>
        <span>{item.score}점</span>
      </div>
      <h3>{item.course.title}</h3>
      <p>{item.reasons.slice(0, 3).join(" · ")}</p>
      <ScoreList item={item} />
      {onDetail && onChecklist ? (
        <div className="button-row">
          <button type="button" onClick={onDetail}>코스 상세 보기</button>
          <button type="button" onClick={onChecklist}>신청 전 체크하기</button>
        </div>
      ) : null}
    </article>
  );
}

function SavedCourseCard({
  course,
  regionName,
  onDetail,
  onRemove,
  onShare,
}: {
  readonly course: Course;
  readonly regionName: string;
  readonly onDetail: () => void;
  readonly onRemove: () => void;
  readonly onShare: () => void;
}) {
  return (
    <article className="card saved-course-card">
      <div className="card-topline">
        <span className="pill">{regionName}</span>
        <span>저장됨</span>
      </div>
      <h3>{course.title}</h3>
      <p>{course.shareHook}</p>
      <div className="button-row">
        <button type="button" onClick={onDetail}>다시 보기</button>
        <button type="button" onClick={onShare}>공유하기</button>
        <button type="button" onClick={onRemove}>저장 해제</button>
      </div>
    </article>
  );
}
