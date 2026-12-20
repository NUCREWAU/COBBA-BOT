export const RELATIONSHIPS = [
  "Direct supervisor / Manager",
  "Leading hand",
  "Colleague",
  "Client",
  "Other",
] as const;

export const REHIRE_OPTIONS = ["Yes", "No", "Maybe"] as const;
export const LEAVE_OPTIONS = ["Yes", "No"] as const;
export const SCALE_OPTIONS = ["1", "2", "3", "4", "5"] as const;

export type ReferenceAnswers = {
  fullName: string;
  position: string;
  company: string;
  contactNumber: string;
  email: string;
  relationship: string;
  employedDates: string;
  responsibilities: string;
  technicalSkills: string;
  problemSolving: string;
  teamwork: string;
  behaviour: string;
  safety: string;
  adjustments: string;
  rehire: string;
  comments: string;
  reliability: string;
  fitness: string;
  procedures: string;
  attitude: string;
  quality: string;
  anythingElse: string;
  leftOnGoodTerms: string;
  leaveReason: string;
  confirmed: string;
};

export const REFERENCE_SECTIONS: { title: string; rows: { key: keyof ReferenceAnswers; label: string }[] }[] = [
  {
    title: "REFERENCE DETAILS",
    rows: [
      { key: "fullName", label: "Your full name" },
      { key: "position", label: "Your position" },
      { key: "company", label: "Company" },
      { key: "contactNumber", label: "Contact number" },
      { key: "email", label: "Email" },
      { key: "relationship", label: "Your relationship to the candidate" },
    ],
  },
  {
    title: "REFERENCE QUESTIONS",
    rows: [
      { key: "employedDates", label: "Can you please confirm the dates they were employed?" },
      { key: "responsibilities", label: "What were the applicant's job responsibilities when they were working with you in this role?" },
      { key: "technicalSkills", label: "How would you describe the applicant's technical skills?" },
      { key: "problemSolving", label: "How would you rate the applicant's problem-solving skills?" },
      { key: "teamwork", label: "Was the applicant able to work as part of a team and take direction from their supervisor?" },
      { key: "behaviour", label: "Was the applicant's behaviour during their working hours appropriate and professional?" },
      { key: "safety", label: "How was the applicant's approach to health and safety?" },
      { key: "adjustments", label: "Were there any adjustments that needed to be made to assist the worker in their physical capacity to perform the role?" },
      { key: "rehire", label: "Would you rehire this applicant in the future?" },
      { key: "comments", label: "Any comments?" },
    ],
  },
  {
    title: "SITE READINESS AND CONDUCT",
    rows: [
      { key: "reliability", label: "Reliability and attendance" },
      { key: "fitness", label: "Fitness for duty, drug and alcohol compliance" },
      { key: "procedures", label: "Following site procedures and permits" },
      { key: "attitude", label: "Attitude and communication" },
      { key: "quality", label: "Quality of work" },
      { key: "anythingElse", label: "Anything else we should know about this candidate?" },
      { key: "leftOnGoodTerms", label: "Did the candidate leave on good terms?" },
      { key: "leaveReason", label: "If no, please give a reason (optional)" },
    ],
  },
  {
    title: "DECLARATION",
    rows: [{ key: "confirmed", label: "I confirm the information I have provided is true and accurate to the best of my knowledge." }],
  },
];

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function normaliseReferenceAnswers(raw: Record<string, unknown> | null | undefined): ReferenceAnswers {
  const source = raw ?? {};
  const started = text(source.started);
  const ended = text(source.ended);
  const legacyDates = [started, ended].filter(Boolean).join(" to ");
  return {
    fullName: text(source.fullName) || text(source.signature),
    position: text(source.position),
    company: text(source.company),
    contactNumber: text(source.contactNumber),
    email: text(source.email),
    relationship: text(source.relationship),
    employedDates: text(source.employedDates) || legacyDates,
    responsibilities: text(source.responsibilities) || text(source.duties),
    technicalSkills: text(source.technicalSkills) || text(source.performance),
    problemSolving: text(source.problemSolving),
    teamwork: text(source.teamwork),
    behaviour: text(source.behaviour),
    safety: text(source.safety),
    adjustments: text(source.adjustments),
    rehire: text(source.rehire) || text(source.reemploy),
    comments: text(source.comments),
    reliability: text(source.reliability),
    fitness: text(source.fitness),
    procedures: text(source.procedures),
    attitude: text(source.attitude),
    quality: text(source.quality),
    anythingElse: text(source.anythingElse),
    leftOnGoodTerms: text(source.leftOnGoodTerms),
    leaveReason: text(source.leaveReason),
    confirmed: text(source.confirmed) || (text(source.signature) ? "I confirm" : ""),
  };
}

export function splitRefereeName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] || "Referee";
  const surname = parts.slice(1).join(" ") || first;
  return { first: first.slice(0, 80), surname: surname.slice(0, 80) };
}
