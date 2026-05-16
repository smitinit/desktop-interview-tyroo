import { create } from "zustand";
import { useWizardStore } from "./wizardStore";

type RoleFormValues = {
  email_address: string;
  phone_number?: string;
  preferred_language?: string;
  job_role_position: string;
  domain_industry: string;
  years_of_experience: string;
  target_company?: string;
  interview_type: string;
  difficulty_level: string;
  focus_areas: string[];
  resume_text?: string;
  job_description_text?: string;
};

interface RoleFormStore {
  values: RoleFormValues;
  setValues: (patch: Partial<RoleFormValues>) => void;
  reset: () => void;
  commitToWizard: () => void;
}

const defaultValues: RoleFormValues = {
  email_address: "",
  phone_number: "",
  preferred_language: "English",
  job_role_position: "",
  domain_industry: "",
  years_of_experience: "mid",
  target_company: "",
  interview_type: "technical",
  difficulty_level: "medium",
  focus_areas: [],
  resume_text: "",
  job_description_text: "",
};

export const useRoleFormStore = create<RoleFormStore>((set, get) => ({
  values: defaultValues,
  setValues: (patch) => set({ values: { ...get().values, ...patch } }),
  reset: () => set({ values: defaultValues }),
  commitToWizard: () => {
    const v = get().values;
    useWizardStore.getState().setData({
      jobDescription: v.job_description_text ?? "",
      resumeText: v.resume_text ?? "",
      companyName: v.target_company ?? "",
      roleTitle: v.job_role_position,
      targetRole: v.job_role_position,
      experienceLevel:
        v.years_of_experience === "junior"
          ? "junior"
          : v.years_of_experience === "mid"
            ? "mid"
            : v.years_of_experience === "senior"
              ? "senior"
              : "staff",
      customNotes: `Interview type: ${v.interview_type}; difficulty: ${v.difficulty_level}; focus: ${v.focus_areas.join(", ")}`,
    });
  },
}));

export default useRoleFormStore;
