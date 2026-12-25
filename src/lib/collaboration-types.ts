import type { CollaborationType } from "@/db/schema";
import type { AppLocale } from "@/lib/site-config";

export const COLLABORATION_TYPE_OPTIONS: CollaborationType[] = [
  "HOBBY",
  "OPEN_SOURCE",
  "PORTFOLIO",
  "PAID",
  "JOB",
  "INTERNSHIP",
  "COFOUNDER",
  "EQUITY",
];

type CollaborationCopy = {
  label: string;
  shortLabel: string;
  description: string;
  compensationHint: string;
};

const PL: Record<CollaborationType, CollaborationCopy> = {
  HOBBY: {
    label: "Hobby · bez wynagrodzenia",
    shortLabel: "Hobby",
    description: "Wspólne budowanie po godzinach dla zabawy, nauki lub własnej satysfakcji.",
    compensationHint: "Bez wynagrodzenia",
  },
  OPEN_SOURCE: {
    label: "Open source · bez wynagrodzenia",
    shortLabel: "Open source",
    description: "Otwarta współpraca przy publicznym projekcie i wspólnym kodzie.",
    compensationHint: "Bez wynagrodzenia",
  },
  PORTFOLIO: {
    label: "Portfolio / nauka · bez wynagrodzenia",
    shortLabel: "Portfolio",
    description: "Projekt nastawiony głównie na zdobycie doświadczenia i materiału do portfolio.",
    compensationHint: "Bez wynagrodzenia",
  },
  PAID: {
    label: "Płatna współpraca",
    shortLabel: "Płatne",
    description: "Zlecenie lub współpraca projektowa z wynagrodzeniem.",
    compensationHint: "Podaj stawkę, budżet lub sposób rozliczenia",
  },
  JOB: {
    label: "Praca",
    shortLabel: "Praca",
    description: "Normalna rekrutacja do stałej lub dłuższej pracy w zespole.",
    compensationHint: "Podaj widełki i formę umowy, jeśli są znane",
  },
  INTERNSHIP: {
    label: "Staż / praktyki",
    shortLabel: "Staż",
    description: "Staż lub praktyki - płatność i warunki powinny być opisane wprost.",
    compensationHint: "Napisz, czy staż jest płatny i na jakich warunkach",
  },
  COFOUNDER: {
    label: "Co-founder",
    shortLabel: "Co-founder",
    description: "Szukasz osoby, która współtworzy produkt i biznes jako partner.",
    compensationHint: "Opisz oczekiwania wobec roli i model współwłasności",
  },
  EQUITY: {
    label: "Udziały / equity",
    shortLabel: "Equity",
    description: "Współpraca oparta głównie na udziałach lub przyszłym udziale w wartości projektu.",
    compensationHint: "Opisz model udziałów; unikaj niejasnego „udziały później”",
  },
};

const EN: Record<CollaborationType, CollaborationCopy> = {
  HOBBY: { label: "Hobby · unpaid", shortLabel: "Hobby", description: "Build together in your free time for fun, learning or personal satisfaction.", compensationHint: "Unpaid" },
  OPEN_SOURCE: { label: "Open source · unpaid", shortLabel: "Open source", description: "Open collaboration on a public project and shared codebase.", compensationHint: "Unpaid" },
  PORTFOLIO: { label: "Portfolio / learning · unpaid", shortLabel: "Portfolio", description: "A project focused mainly on experience and portfolio value.", compensationHint: "Unpaid" },
  PAID: { label: "Paid collaboration", shortLabel: "Paid", description: "Contract or project collaboration with compensation.", compensationHint: "Add a rate, budget or payment model" },
  JOB: { label: "Job", shortLabel: "Job", description: "A regular recruitment process for an ongoing role in a team.", compensationHint: "Add salary range and contract type when known" },
  INTERNSHIP: { label: "Internship", shortLabel: "Internship", description: "Internship or placement - compensation and conditions should be explicit.", compensationHint: "Say whether it is paid and on what terms" },
  COFOUNDER: { label: "Co-founder", shortLabel: "Co-founder", description: "Find a partner who helps build both the product and the business.", compensationHint: "Describe ownership expectations and the role" },
  EQUITY: { label: "Equity", shortLabel: "Equity", description: "Collaboration primarily based on ownership or future project value.", compensationHint: "Describe the equity model clearly" },
};

export function collaborationTypeCopy(type: CollaborationType, locale: AppLocale = "pl") {
  return (locale === "en" ? EN : PL)[type];
}

export function collaborationTypeLabel(type: CollaborationType, locale: AppLocale = "pl") {
  return collaborationTypeCopy(type, locale).label;
}

export const FREE_COLLABORATION_TYPES: CollaborationType[] = ["HOBBY", "OPEN_SOURCE", "PORTFOLIO"];
export const PAID_COLLABORATION_TYPES: CollaborationType[] = ["PAID", "JOB", "INTERNSHIP"];
export const FOUNDER_COLLABORATION_TYPES: CollaborationType[] = ["COFOUNDER", "EQUITY"];
