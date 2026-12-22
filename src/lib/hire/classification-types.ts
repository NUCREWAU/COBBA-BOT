export type ClassificationIndustry = { id: string; name: string };
export type ClassificationTitle = { industryId: string; name: string };
export type ClassificationRegion = { name: string; state: string };

export type HireClassifications = {
  industries: ClassificationIndustry[];
  titles: ClassificationTitle[];
  rosters: string[];
  regions: ClassificationRegion[];
};

export function titlesForIndustry(lists: HireClassifications, industryName: string) {
  const industry = lists.industries.find((row) => row.name === industryName);
  if (!industry) return [];
  return lists.titles.filter((row) => row.industryId === industry.id).map((row) => row.name);
}

export function withCurrentOption(options: string[], current?: string | null) {
  const value = current?.trim();
  if (!value || options.includes(value)) return options;
  return [value, ...options];
}
