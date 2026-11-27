// JSON Resume schema types (strict subset of https://jsonresume.org/schema/)
// Used by ProfileAssembler and agent pipeline.

export interface JSONResumeBasics {
  name: string;
  label: string;
  email: string;
  phone: string;
  url: string;
  summary: string;
  location: {
    address: string;
    postalCode: string;
    city: string;
    countryCode: string;
    region: string;
  };
  profiles: Array<{
    network: string;
    username: string;
    url: string;
  }>;
}

export interface JSONResumeWork {
  name: string;
  position: string;
  url: string;
  startDate: string;
  endDate: string;
  summary: string;
  highlights: string[];
}

export interface JSONResumeVolunteer {
  organization: string;
  position: string;
  url: string;
  startDate: string;
  endDate: string;
  summary: string;
  highlights: string[];
}

export interface JSONResumeEducation {
  institution: string;
  url: string;
  area: string;
  studyType: string;
  startDate: string;
  endDate: string;
  score: string;
  courses: string[];
}

export interface JSONResumeAward {
  title: string;
  date: string;
  awarder: string;
  summary: string;
}

export interface JSONResumeCertificate {
  name: string;
  date: string;
  issuer: string;
  url: string;
}

export interface JSONResumePublication {
  name: string;
  publisher: string;
  releaseDate: string;
  url: string;
  summary: string;
}

export interface JSONResumeSkill {
  name: string;
  level: string;
  keywords: string[];
}

export interface JSONResumeProject {
  name: string;
  description: string;
  highlights: string[];
  keywords: string[];
  startDate: string;
  endDate: string;
  url: string;
  roles: string[];
  entity: string;
  type: string;
}

export interface JSONResume {
  basics: Partial<JSONResumeBasics>;
  work: JSONResumeWork[];
  volunteer: JSONResumeVolunteer[];
  education: JSONResumeEducation[];
  awards: JSONResumeAward[];
  certificates: JSONResumeCertificate[];
  publications: JSONResumePublication[];
  skills: JSONResumeSkill[];
  languages: Array<{ language: string; fluency: string }>;
  interests: Array<{ name: string; keywords: string[] }>;
  references: Array<{ name: string; reference: string }>;
  projects: JSONResumeProject[];
  meta: {
    canonical: string;
    version: string;
    lastModified: string;
    udaanwerk: {
      assembledAt: string;
      schemaVersion: number;
    };
  };
}
