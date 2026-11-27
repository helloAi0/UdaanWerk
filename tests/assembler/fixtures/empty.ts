import type { JSONResume } from "@/lib/assembler/types";

// Simulate the data shape returned by assembler for an empty user
export const EMPTY_MASTER_DATA = {};
export const EMPTY_CREDENTIALS: never[] = [];
export const EMPTY_ACHIEVEMENTS: never[] = [];
export const EMPTY_SOURCES: never[] = [];

export const EXPECTED_EMPTY: Partial<JSONResume> = {
  work: [],
  education: [],
  certificates: [],
  projects: [],
  awards: [],
};
