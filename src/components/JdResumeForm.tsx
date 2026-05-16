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
import { Textarea } from "@/components/ui/textarea";
import { useWizardStore } from "@/store/wizardStore";
import useJdResumeFormStore from "@/store/jdResumeFormStore";

type FormValues = {
  pasteJobDescription: string;
  job_role_title?: string;
  company_name?: string;
  experience_level: string;
  focus_areas: string[];
  interview_style: string;
  resume_text?: string;
  jd_uploaded_text?: string;
};

export default function JdResumeForm(): React.JSX.Element {
  const { nextStep } = useWizardStore();
  const { setValues, commitToWizard } = useJdResumeFormStore();
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      pasteJobDescription: "",
      experience_level: "mid_level",
      focus_areas: ["technical", "behavioral"],
      interview_style: "balanced",
      resume_text: "",
      jd_uploaded_text: "",
    },
  });

  const [activeTab, setActiveTab] = useState<"paste_jd" | "upload_jd">(
    "paste_jd",
  );
  const [parsingResume, setParsingResume] = useState(false);
  const [parsingJD, setParsingJD] = useState(false);
  const [experienceLevel, setExperienceLevel] = useState("mid_level");
  const [interviewStyle, setInterviewStyle] = useState("balanced");
  const [jdSourceError, setJdSourceError] = useState("");
  const [focusAreas, setFocusAreas] = useState<string[]>([
    "technical",
    "behavioral",
  ]);

  const toggleFocusArea = (item: string) => {
    const next = focusAreas.includes(item)
      ? focusAreas.filter((x) => x !== item)
      : [...focusAreas, item];
    setFocusAreas(next);
    setValue("focus_areas", next, { shouldDirty: true });
  };

  const onSubmit = (values: FormValues) => {
    const pasted = (values.pasteJobDescription ?? "").trim();
    const uploaded = (values.jd_uploaded_text ?? "").trim();

    if (activeTab === "paste_jd" && !pasted) {
      setJdSourceError("Please paste the job description to continue.");
      return;
    }

    if (activeTab === "upload_jd" && !uploaded) {
      setJdSourceError("Please upload a JD PDF to continue.");
      return;
    }

    setJdSourceError("");
    // Save into JD form store then commit shared wizard fields
    setValues(values as Partial<FormValues>);
    commitToWizard(activeTab);
    nextStep();
  };

  const handleResumeFile = async (file?: File) => {
    if (!file) return;
    setParsingResume(true);
    try {
      const text = await extractTextFromPDF(file);
      setValue("resume_text", text);
    } catch (err) {
      console.error("Failed to parse resume PDF", err);
      setValue("resume_text", "");
    } finally {
      setParsingResume(false);
    }
  };

  const handleJDFile = async (file?: File) => {
    if (!file) return;
    setParsingJD(true);
    try {
      const text = await extractTextFromPDF(file);
      setValue("jd_uploaded_text", text);
      setJdSourceError("");
    } catch (err) {
      console.error("Failed to parse JD PDF", err);
      setValue("jd_uploaded_text", "");
    } finally {
      setParsingJD(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold tracking-tight">
          JD + Resume Details
        </h2>
        <p className="text-sm text-muted-foreground">
          Add job context and tune interview settings before joining.
        </p>
      </div>

      <Card className="border-border">
        <CardHeader>
          <CardTitle>Job Description</CardTitle>
          <CardDescription>
            Paste text or upload a JD PDF to extract context.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={activeTab === "paste_jd" ? "default" : "outline"}
              onClick={() => {
                setActiveTab("paste_jd");
                setJdSourceError("");
              }}
            >
              Paste JD
            </Button>
            <Button
              type="button"
              variant={activeTab === "upload_jd" ? "default" : "outline"}
              onClick={() => {
                setActiveTab("upload_jd");
                setJdSourceError("");
              }}
            >
              Upload JD
            </Button>
          </div>

          {activeTab === "paste_jd" && (
            <div className="space-y-2">
              <Label htmlFor="pasteJobDescription">Paste Job Description</Label>
              <Textarea
                id="pasteJobDescription"
                rows={9}
                placeholder="Paste the complete job description here..."
                aria-invalid={Boolean(errors.pasteJobDescription)}
                {...register("pasteJobDescription", {
                  required: "Job description is required",
                  minLength: {
                    value: 50,
                    message: "Add at least 50 characters",
                  },
                })}
                onChange={() => setJdSourceError("")}
              />
              {errors.pasteJobDescription && (
                <p className="text-sm text-destructive">
                  {errors.pasteJobDescription.message}
                </p>
              )}
            </div>
          )}

          {activeTab === "upload_jd" && (
            <div className="space-y-2">
              <Label htmlFor="jd_file">Upload JD (PDF)</Label>
              <Input
                id="jd_file"
                type="file"
                accept="application/pdf"
                onChange={(e) => handleJDFile(e.target.files?.[0])}
              />
              {parsingJD && (
                <div className="text-sm text-muted-foreground">
                  Parsing JD...
                </div>
              )}
            </div>
          )}

          {jdSourceError && (
            <p className="text-sm text-destructive">{jdSourceError}</p>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="job_role_title">
                Job Role / Title (optional)
              </Label>
              <Input
                id="job_role_title"
                placeholder="e.g. Senior Frontend Engineer"
                {...register("job_role_title")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company_name">Company Name (optional)</Label>
              <Input
                id="company_name"
                placeholder="e.g. Acme Inc"
                {...register("company_name")}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader>
          <CardTitle>Interview Configuration</CardTitle>
          <CardDescription>
            Choose level, focus areas, and style.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Experience level</Label>
              <Select
                value={experienceLevel}
                onValueChange={(value) => {
                  setExperienceLevel(value);
                  setValue("experience_level", value, { shouldDirty: true });
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="entry_level">Entry Level</SelectItem>
                  <SelectItem value="mid_level">Mid Level</SelectItem>
                  <SelectItem value="senior">Senior</SelectItem>
                  <SelectItem value="lead_staff">Lead / Staff</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Interview style</Label>
              <Select
                value={interviewStyle}
                onValueChange={(value) => {
                  setInterviewStyle(value);
                  setValue("interview_style", value, { shouldDirty: true });
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select style" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="conversational">Conversational</SelectItem>
                  <SelectItem value="balanced">Balanced</SelectItem>
                  <SelectItem value="challenging">Challenging</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Focus areas</Label>
            <div className="flex flex-wrap gap-2">
              {[
                "technical",
                "behavioral",
                "system_design",
                "problem_solving",
                "culture_fit",
                "leadership",
              ].map((f) => {
                const active = focusAreas.includes(f);
                return (
                  <Button
                    key={f}
                    type="button"
                    variant={active ? "default" : "outline"}
                    size="sm"
                    className="rounded-full"
                    onClick={() => toggleFocusArea(f)}
                  >
                    {f.replaceAll("_", " ")}
                  </Button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader>
          <CardTitle>Resume</CardTitle>
          <CardDescription>
            Upload candidate resume PDF for context extraction.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="resume_file">Upload resume (PDF)</Label>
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
