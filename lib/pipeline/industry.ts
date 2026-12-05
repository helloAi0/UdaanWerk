import industryKb from "@/lib/knowledge/industry.v1.json";
import {
  IndustryContextInputSchema,
  IndustryContextOutputSchema,
  type IndustryContextOutput,
  type RegionMode,
  type RoleFamily,
} from "./schemas";

export function getIndustryContext(
  roleFamily: RoleFamily,
  regionMode: RegionMode
): IndustryContextOutput {
  const input = IndustryContextInputSchema.parse({ roleFamily, regionMode });
  const roleData = industryKb.roleFamilies[input.roleFamily];
  const regionData = industryKb.regionRules[input.regionMode];

  return IndustryContextOutputSchema.parse({
    version: industryKb.version,
    quarter: industryKb.quarter,
    currentTerminology: roleData.currentTerminology,
    outdatedTerms: roleData.outdatedTerms,
    expectedSignals: roleData.expectedSignals,
    clicheBlocklist: industryKb.clicheBlocklist,
    regionRules: regionData,
  });
}
