import { useForm } from "react-hook-form";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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
  const { register, handleSubmit, watch, setValue } = useForm<FormValues>({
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

  const onSubmit = (values: FormValues) => {
    setData(values);
    nextStep();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-4">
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
            {...register("candidateName")}
          />
        </CardContent>
      </Card>

      {interviewType === "jd_resume" && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="jobDescription">Job description</Label>
            <Textarea
              id="jobDescription"
              rows={8}
              placeholder="Paste the role description here"
              {...register("jobDescription")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="resumeText">Resume</Label>
            <Textarea
              id="resumeText"
              rows={8}
              placeholder="Paste the candidate resume here"
              {...register("resumeText")}
            />
          </div>
        </div>
      )}

      {interviewType === "company_role" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="companyName">Company name</Label>
            <Input
              id="companyName"
              placeholder="Acme Inc."
              {...register("companyName")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="roleTitle">Role title</Label>
            <Input
              id="roleTitle"
              placeholder="Senior Backend Engineer"
              {...register("roleTitle")}
            />
          </div>
        </div>
      )}

      {interviewType === "generic_role" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="targetRole">Target role</Label>
            <Input
              id="targetRole"
              placeholder="Frontend Engineer"
              {...register("targetRole")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="experienceLevel">Experience level</Label>
            <Select
              // eslint-disable-next-line react-hooks/incompatible-library
              value={watch("experienceLevel")}
              onValueChange={(value) =>
                setValue(
                  "experienceLevel",
                  value as FormValues["experienceLevel"],
                )
              }
            >
              <SelectTrigger id="experienceLevel" className="w-full">
                <SelectValue placeholder="Choose level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="junior">Junior</SelectItem>
                <SelectItem value="mid">Mid</SelectItem>
                <SelectItem value="senior">Senior</SelectItem>
                <SelectItem value="staff">Staff</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="customNotes">Custom notes</Label>
        <Textarea
          id="customNotes"
          rows={4}
          placeholder="Anything else the interviewer should know"
          {...register("customNotes")}
        />
      </div>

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
