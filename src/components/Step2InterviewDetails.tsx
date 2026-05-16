import { useForm } from "react-hook-form";
import RoleBaseForm from "./RoleBaseForm";
import JdResumeForm from "./JdResumeForm";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useWizardStore } from "@/store/wizardStore";

type FormValues = {
  candidateName: string;
  jobDescription: string;
  resumeText: string;
  companyName: string;
  roleTitle: string;
  targetRole: string;
  experienceLevel: "junior" | "mid" | "senior" | "staff";
  customNotes: string;
};

export function Step2InterviewDetails() {
  const { data, setData, nextStep, prevStep } = useWizardStore();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      candidateName: data.candidateName,
      jobDescription: data.jobDescription,
      resumeText: data.resumeText,
      companyName: data.companyName,
      roleTitle: data.roleTitle,
      targetRole: data.targetRole,
      experienceLevel: data.experienceLevel,
      customNotes: data.customNotes,
    },
  });
  const interviewType = data.interviewType;

  // If role-based flow, use the dedicated RoleBaseForm which manages its
  // own submission and advances the wizard. For JD+Resume flow use its form.
  if (interviewType === "generic_role") {
    return <RoleBaseForm />;
  }

  if (interviewType === "jd_resume") {
    return <JdResumeForm />;
  }

  const requiredMessage = "This field is required";

  const onSubmit = (values: FormValues) => {
    setData(values);
    nextStep();
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-5 pt-4"
      noValidate
    >
      <div className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Add interview context
        </h1>
        <p className="text-sm text-muted-foreground">
          Provide the details the interviewer should use to adapt the questions.
        </p>
      </div>

      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Candidate</CardTitle>
          <CardDescription>
            This field is used in the room metadata and report generation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="candidateName">Candidate name</Label>
          <Input
            id="candidateName"
            placeholder="Jane Doe"
            aria-invalid={Boolean(errors.candidateName)}
            {...register("candidateName", {
              required: requiredMessage,
              validate: (value) => value.trim().length > 0 || requiredMessage,
            })}
          />
          {errors.candidateName && (
            <p className="text-sm text-destructive">
              {errors.candidateName.message}
            </p>
          )}
        </CardContent>
      </Card>

      {/* company-based flow removed for now */}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={prevStep}
        >
          Back
        </Button>
        <Button type="submit" className="flex-1">
          Continue
        </Button>
      </div>
    </form>
  );
}
