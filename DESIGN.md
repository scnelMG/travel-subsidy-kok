# 지원금여행콕 Design System

## 1. Atmosphere & Identity

지원금여행콕은 조용한 신청 준비 도구처럼 느껴져야 한다. 핵심 정체성은 "확정 지급"을 말하지 않는 신뢰감이다. 화면은 카드형 여행 추천 앱처럼 가볍게 시작하지만, 신청 전환 순간에는 공식 출처와 체크리스트가 먼저 보이는 차분한 정보 구조를 유지한다.

## 2. Color

### Palette

| Role | Token | Light | Dark | Usage |
| --- | --- | --- | --- | --- |
| Surface/primary | --surface-primary | #F7F8FA | #101215 | App background |
| Surface/card | --surface-card | #FFFFFF | #181B20 | Cards and panels |
| Surface/soft | --surface-soft | #F2F4F6 | #22262D | Pills and muted panels |
| Text/primary | --text-primary | #191F28 | #F2F4F6 | Headlines and primary body |
| Text/secondary | --text-secondary | #6B7684 | #C1C8D1 | Secondary text |
| Text/tertiary | --text-tertiary | #8B95A1 | #8B95A1 | Metadata |
| Border/default | --border-default | #E5E8EB | #303640 | Card borders |
| Accent/primary | --accent-primary | #0064FF | #4D91FF | Primary CTA and focus |
| Accent/soft | --accent-soft | #EEF6FF | #102B4C | Informational notice |
| Status/warning | --status-warning | #FF8A00 | #FFB35C | Condition check states |
| Status/success | --status-success | #00A661 | #4BD18F | Completed checklist |

### Rules

- Accent blue is only for primary actions, focus, and informational emphasis.
- Warning orange is reserved for `조건 확인 필요`, never decorative.
- No purple-blue gradient or reward-style money palette.

## 3. Typography

### Scale

| Level | Size | Weight | Line Height | Tracking | Usage |
| --- | --- | --- | --- | --- | --- |
| Title | 22px | 700 | 1.35 | 0 | App title |
| Section | 19px | 700 | 1.35 | 0 | Section headings |
| Card title | 17px | 700 | 1.4 | 0 | Course and subsidy cards |
| Body | 15px | 400 | 1.55 | 0 | Main descriptions |
| Body/sm | 13px | 400 | 1.5 | 0 | Metadata |
| Label | 12px | 600 | 1.4 | 0 | Pills and field labels |

### Font Stack

- Primary: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif
- Mono: none in MVP

### Rules

- Korean text must keep natural phrase wrapping; avoid narrow containers for section headings.
- Body text never below 13px in this mobile surface.

## 4. Spacing & Layout

### Base Unit

All spacing derives from a base of 4px.

| Token | Value | Usage |
| --- | --- | --- |
| --space-1 | 4px | Tight text groups |
| --space-2 | 8px | Card internal gaps |
| --space-3 | 12px | List gaps |
| --space-4 | 16px | Card padding |
| --space-5 | 20px | Section bottom |
| --space-6 | 24px | Page side padding |
| --space-8 | 32px | Major screen breaks |

### Grid

- Max app width: 480px.
- Mobile-first single column.
- Two-column grids only for compact metric or option controls.

### Rules

- Fixed bottom CTA reserves at least 96px bottom padding.
- Cards use 8px radius unless the TDS button component owns a different shape.

## 5. Components

### Metric Panel

- Structure: two equal stat cells inside one grid section.
- Variants: default, selected.
- Spacing: --space-4 padding, --space-2 gap.
- States: selected cell uses Accent/soft and Accent/primary border.
- Accessibility: section has an aria-label.

### Option Button

- Structure: native button with title and optional subtext.
- Variants: default, selected.
- States: hover/focus/active/selected.
- Accessibility: uses `aria-pressed` for selected state.

### Result Card

- Structure: pill row, title, score/reasons, CTA row.
- Variants: subsidy, course, saved/share.
- States: default, selected, empty.
- Accessibility: buttons have explicit labels and visible focus.

### Checklist Panel

- Structure: ordered task rows with status marker.
- Variants: official link, toss prepare, info only.
- States: unchecked, checked, disabled.
- Accessibility: checklist is readable without color reliance.

## 6. Motion & Interaction

### Timing

| Type | Duration | Easing | Usage |
| --- | --- | --- | --- |
| Micro | 100ms | ease-out | Button active feedback |
| Standard | 180ms | ease-in-out | Screen panel transitions |

### Rules

- Only animate transform and opacity.
- Respect reduced motion by keeping all transitions non-essential.
- Motion must signal selection, navigation, or CTA feedback.

## 7. Depth & Surface

### Strategy

Mixed: mostly border and tonal-shift, with no heavy shadows.

| Type | Value | Usage |
| --- | --- | --- |
| Card border | 1px solid var(--border-default) | Cards |
| Soft panel | var(--surface-soft) | Pills and muted panels |
| Notice | var(--accent-soft) | Policy and source notes |

The surface should feel like a Toss utility screen, not a marketing landing page.
