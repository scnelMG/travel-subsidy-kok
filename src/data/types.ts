export type PaymentMethod =
  | "cash"
  | "local_voucher"
  | "coupon"
  | "point"
  | "onsite_discount";

export type ApplicationMode =
  | "toss_apply"
  | "toss_prepare"
  | "official_link"
  | "info_only";

export type BenefitStatus =
  | "신청접수중"
  | "준비중"
  | "조건 확인 필요"
  | "마감 또는 대상 아님";

export type Region = {
  id: string;
  name: string;
  province: string;
  subsidyIds: string[];
  sourceLinks: string[];
};

export type Place = {
  id: string;
  name: string;
  regionId: string;
  category: "nature" | "food" | "stay" | "culture" | "activity" | "transport";
  source: "official" | "tourapi_seed" | "manual_curation";
  sourceLinks: string[];
};

export type Subsidy = {
  id: string;
  name: string;
  type: "travel_rebate" | "lodging_coupon" | "resident_pass" | "transport_discount" | "travel_point" | "welfare_card";
  benefitAmountText: string;
  paymentMethod: PaymentMethod;
  eligibilityRules: string[];
  applicationTiming: string;
  proofRequired: boolean;
  officialUrl: string;
  lastCheckedAt: string;
  statusLabel: BenefitStatus;
  sourceOwner: string;
  staleBehavior: "downgrade_after_7_days" | "exclude_after_14_days" | "info_only_allowed";
  applicationMode: ApplicationMode;
  partnershipConfirmed: boolean;
};

export type Course = {
  id: string;
  title: string;
  regionId: string;
  duration: "half_day" | "one_day" | "one_night_two_days";
  companionType: Array<"solo" | "friends" | "couple" | "family">;
  mobility: Array<"walkable" | "public_transport" | "car_recommended">;
  seasonTags: string[];
  tasteTagIds: string[];
  placeIds: string[];
  subsidyIds: string[];
  sourceLinks: string[];
  shareHook: string;
};

export type TasteTag = {
  id: string;
  label: string;
  scoringHint: string;
};

export type SocialCuration = {
  sourceUrl: string;
  creatorHandle: string;
  observedTags: string[];
  vibeTags: string[];
  copyrightNote: string;
  usedAs: "inspiration_only" | "manual_tag_seed";
};

export type TravelCatalog = {
  generatedAt: string;
  regions: Region[];
  places: Place[];
  subsidies: Subsidy[];
  courses: Course[];
  tasteTags: TasteTag[];
  socialCuration: SocialCuration[];
  sourceLinks: Array<{
    id: string;
    label: string;
    url: string;
    lastCheckedAt: string;
  }>;
};
