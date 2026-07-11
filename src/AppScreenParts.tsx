import type { RankedCourse, TravelPreference } from "./data/recommendation";
import type { PaymentMethod } from "./data/types";

type OptionValue =
  | PaymentMethod
  | TravelPreference["companionType"]
  | TravelPreference["mobility"]
  | "any";

export function ScoreList({ item }: { readonly item: RankedCourse }) {
  return (
    <div className="score-list" aria-label="추천 점수 설명">
      {item.scoreBreakdown.filter(part => part.score > 0).slice(0, 4).map(part => (
        <span key={part.key}>{part.label} {part.score}/{part.maxScore}</span>
      ))}
    </div>
  );
}

export function OptionGrid<T extends OptionValue>({
  options,
  selected,
  onSelect,
}: {
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly selected: T;
  readonly onSelect: (value: T) => void;
}) {
  return (
    <div className="option-grid">
      {options.map(option => (
        <button
          aria-pressed={selected === option.value}
          className="option-button"
          key={option.value}
          type="button"
          onClick={() => onSelect(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
