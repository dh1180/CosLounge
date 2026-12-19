// The age is self-reported in onboarding. Missing data must not count as adult.
export function canApplyToTeam(
  ageLimit: string | undefined,
  ageGroup: string | undefined,
  onboardingCompleted?: boolean
): boolean {
  return ageLimit !== "adult_only" ||
    (onboardingCompleted !== false && ageGroup === "adult");
}
