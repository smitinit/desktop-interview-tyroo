import { create } from "zustand";
import { useWizardStore } from "./wizardStore";

type JdFormValues = {
  pasteJobDescription: string;
  job_role_title?: string;
  company_name?: string;
  experience_level: string;
  focus_areas: string[];
  interview_style: string;
  resume_text?: string;
  jd_uploaded_text?: string;
};

interface JdFormStore {
  values: JdFormValues;
  setValues: (patch: Partial<JdFormValues>) => void;
  reset: () => void;
  commitToWizard: (activeTab: "paste_jd" | "upload_jd") => void;
}

const defaultValues: JdFormValues = {
  pasteJobDescription: "",
  job_role_title: "",
  company_name: "",
  experience_level: "mid_level",
  focus_areas: ["technical", "behavioral"],
  interview_style: "balanced",
  resume_text: "",
  jd_uploaded_text: "",
};

export const useJdResumeFormStore = create<JdFormStore>((set, get) => ({
  values: defaultValues,
  setValues: (patch) => set({ values: { ...get().values, ...patch } }),
  reset: () => set({ values: defaultValues }),
  commitToWizard: (activeTab) => {
    const v = get().values;
    useWizardStore.getState().setData({
      jobDescription:
        activeTab === "paste_jd"
          ? v.pasteJobDescription
          : (v.jd_uploaded_text ?? ""),
      resumeText: v.resume_text ?? "",
      roleTitle: v.job_role_title ?? "",
      companyName: v.company_name ?? "",
      experienceLevel:
        v.experience_level === "entry_level"
          ? "junior"
          : v.experience_level === "mid_level"
            ? "mid"
            : v.experience_level === "senior"
              ? "senior"
              : "staff",
      customNotes: `style:${v.interview_style}; focus:${(v.focus_areas || []).join(",")}`,
    });
  },
}));

export default useJdResumeFormStore;
