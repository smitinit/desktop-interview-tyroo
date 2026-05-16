import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { extractTextFromPDF } from "@/lib/pdfUtils";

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
import { useWizardStore } from "@/store/wizardStore";
import useRoleFormStore from "@/store/roleFormStore";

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

const ROLE_FOCUS_AREAS = [
  "Data Structures",
  "Algorithms",
  "System Design",
  "Leadership",
  "Communication",
  "Problem Solving",
  "Teamwork",
  "Product Thinking",
  "SQL / Databases",
  "APIs",
  "Behavioural (STAR)",
  "Negotiation",
  "Conflict Resolution",
  "Time Management",
] as const;

export default function RoleBaseForm(): React.JSX.Element {
  const { nextStep } = useWizardStore();
  const { setValues, commitToWizard } = useRoleFormStore();
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RoleFormValues>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      preferred_language: "English",
      interview_type: "technical",
      difficulty_level: "medium",
      focus_areas: [],
    },
  });

  const [parsingResume, setParsingResume] = useState(false);
  const [parsingJD, setParsingJD] = useState(false);
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [interviewType, setInterviewType] = useState("technical");
  const [difficultyLevel, setDifficultyLevel] = useState("medium");
  const [preferredLanguage, setPreferredLanguage] = useState("English");

  const onSubmit = (values: RoleFormValues) => {
    setValues(values as Partial<RoleFormValues>);
    commitToWizard();
    nextStep();
  };

  const toggleFocusArea = (item: string) => {
    const next = focusAreas.includes(item)
      ? focusAreas.filter((x) => x !== item)
      : [...focusAreas, item];
    setFocusAreas(next);
    setValue("focus_areas", next, { shouldDirty: true });
  };

  const handleResumeFile = async (file?: File) => {
    if (!file) return;
    setParsingResume(true);
    try {
      const text = await extractTextFromPDF(file);
      setValue("resume_text", text, { shouldDirty: true });
    } catch (err) {
      setValue("resume_text", "", { shouldDirty: true });
      console.error("Failed to parse resume PDF", err);
    } finally {
      setParsingResume(false);
    }
  };

  const handleJDFile = async (file?: File) => {
    if (!file) return;
    setParsingJD(true);
    try {
      const text = await extractTextFromPDF(file);
      setValue("job_description_text", text, { shouldDirty: true });
    } catch (err) {
      setValue("job_description_text", "", { shouldDirty: true });
      console.error("Failed to parse job description PDF", err);
    } finally {
      setParsingJD(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold tracking-tight">
          Role-Based Details
        </h2>
        <p className="text-sm text-muted-foreground">
          Fill candidate details, role context, preferences, and supporting
          files.
        </p>
      </div>

      <Card className="border-border">
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Basic contact details.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="email_address">Email</Label>
            <Input
              id="email_address"
              type="email"
              placeholder="jane@example.com"
              aria-invalid={Boolean(errors.email_address)}
              {...register("email_address", {
                required: "Email is required",
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Enter a valid email",
                },
              })}
            />
            {errors.email_address && (
              <p className="text-sm text-destructive">
                {errors.email_address.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone_number">Phone</Label>
            <Input
              id="phone_number"
              placeholder="+1 555 0134"
              {...register("phone_number")}
            />
          </div>
          <div className="space-y-2">
            <Label>Preferred language</Label>
            <Select
              value={preferredLanguage}
              onValueChange={(value) => {
                setPreferredLanguage(value);
                setValue("preferred_language", value, { shouldDirty: true });
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="English">English</SelectItem>
                <SelectItem value="Spanish">Spanish</SelectItem>
                <SelectItem value="Hindi">Hindi</SelectItem>
                <SelectItem value="French">French</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader>
          <CardTitle>Professional Information</CardTitle>
          <CardDescription>
            Role and domain context for the interview.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="job_role_position">Job role / position</Label>
            <Input
              id="job_role_position"
              placeholder="Frontend Engineer"
              aria-invalid={Boolean(errors.job_role_position)}
              {...register("job_role_position", {
                required: "Job role is required",
                validate: (v) => v.trim().length > 0 || "Job role is required",
              })}
            />
            {errors.job_role_position && (
              <p className="text-sm text-destructive">
                {errors.job_role_position.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="domain_industry">Domain / Industry</Label>
            <Input
              id="domain_industry"
              placeholder="SaaS, Fintech, Healthtech"
              aria-invalid={Boolean(errors.domain_industry)}
              {...register("domain_industry", {
                required: "Domain/Industry is required",
                validate: (v) =>
                  v.trim().length > 0 || "Domain/Industry is required",
              })}
            />
            {errors.domain_industry && (
              <p className="text-sm text-destructive">
                {errors.domain_industry.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Years of experience</Label>
            <Select
              defaultValue="mid"
              onValueChange={(value) =>
                setValue("years_of_experience", value, { shouldDirty: true })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="junior">0-2 (Junior)</SelectItem>
                <SelectItem value="mid">3-5 (Mid)</SelectItem>
                <SelectItem value="senior">6-9 (Senior)</SelectItem>
                <SelectItem value="staff">10+ (Staff)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="target_company">Target company</Label>
            <Input
              id="target_company"
              placeholder="Optional"
              {...register("target_company")}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader>
          <CardTitle>Interview Preferences</CardTitle>
          <CardDescription>
            Configure how the interviewer should adapt.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Interview type</Label>
              <Select
                value={interviewType}
                onValueChange={(value) => {
                  setInterviewType(value);
                  setValue("interview_type", value, { shouldDirty: true });
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="technical">Technical</SelectItem>
                  <SelectItem value="behavioral">Behavioral</SelectItem>
                  <SelectItem value="mixed">Mixed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select
                value={difficultyLevel}
                onValueChange={(value) => {
                  setDifficultyLevel(value);
                  setValue("difficulty_level", value, { shouldDirty: true });
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Focus areas</Label>
            <div className="flex flex-wrap gap-2">
              {ROLE_FOCUS_AREAS.map((item) => {
                const active = focusAreas.includes(item);
                return (
                  <Button
                    key={item}
                    type="button"
                    variant={active ? "default" : "outline"}
                    size="sm"
                    className="rounded-full"
                    onClick={() => toggleFocusArea(item)}
                  >
                    {item}
                  </Button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>
            Upload resume and job description PDFs. Text is extracted
            automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="resume_file">Resume / CV (PDF)</Label>
            <Input
              id="resume_file"
              type="file"
              accept="application/pdf"
              onChange={(e) => handleResumeFile(e.target.files?.[0])}
            />
            {parsingResume && (
              <div className="text-sm text-muted-foreground">
                Parsing resume...
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="jd_file">Job Description (PDF)</Label>
            <Input
              id="jd_file"
              type="file"
              accept="application/pdf"
              onChange={(e) => handleJDFile(e.target.files?.[0])}
            />
            {parsingJD && (
              <div className="text-sm text-muted-foreground">
                Parsing job description...
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" className="flex-1">
          Continue
        </Button>
      </div>
    </form>
  );
}
