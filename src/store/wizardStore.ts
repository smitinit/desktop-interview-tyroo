import { create } from "zustand";

export interface WizardData {
  interviewType: "jd_resume" | "company_role" | "generic_role";
  candidateName: string;
  jobDescription: string;
  resumeText: string;
  companyName: string;
  roleTitle: string;
  targetRole: string;
  experienceLevel: "junior" | "mid" | "senior" | "staff";
  customNotes: string;
  username: string;
  audioDeviceId: string;
  videoDeviceId: string;
  roomMode: "new" | "join";
  roomCode: string;
}

interface WizardStore {
  currentStep: number;
  totalSteps: number;
  data: WizardData;
  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  setData: (patch: Partial<WizardData>) => void;
  reset: () => void;
}

const defaultData: WizardData = {
  interviewType: "generic_role",
  candidateName: "",
  jobDescription: "",
  resumeText: "",
  companyName: "",
  roleTitle: "",
  targetRole: "",
  experienceLevel: "mid",
  customNotes: "",
  username: "",
  audioDeviceId: "",
  videoDeviceId: "",
  roomMode: "new",
  roomCode: "",
};

export const useWizardStore = create<WizardStore>((set) => ({
  currentStep: 0,
  totalSteps: 3,
  data: defaultData,
  setStep: (step) => set({ currentStep: step }),
  nextStep: () =>
    set((state) => ({
      currentStep: Math.min(state.currentStep + 1, state.totalSteps - 1),
    })),
  prevStep: () =>
    set((state) => ({ currentStep: Math.max(state.currentStep - 1, 0) })),
  setData: (patch) => set((state) => ({ data: { ...state.data, ...patch } })),
  reset: () => set({ currentStep: 0, totalSteps: 3, data: defaultData }),
}));
