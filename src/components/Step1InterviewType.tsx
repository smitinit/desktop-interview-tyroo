import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import ReportFetcher from "./ReportFetcher";
import { useWizardStore } from "@/store/wizardStore";

const OPTIONS = [
  {
    value: "generic_role",
    label: "Role-based",
    description:
      "Standard technical interview for a specific role and experience level.",
  },
  {
    value: "company_role",
    label: "Company & role",
    description: "Tailored to a specific company culture and job title.",
  },
  {
    value: "jd_resume",
    label: "JD + Resume",
    description:
      "Deep interview grounded in your actual job description and candidate resume.",
  },
] as const;

type FormValues = {
  interviewType: "jd_resume" | "company_role" | "generic_role";
};

export function Step1InterviewType() {
  const { data, setData, nextStep } = useWizardStore();
  const { register, handleSubmit, watch, setValue } = useForm<FormValues>({
    defaultValues: { interviewType: data.interviewType },
  });
  // eslint-disable-next-line react-hooks/incompatible-library
  const selected = watch("interviewType");

  const onSubmit = (values: FormValues) => {
    setData(values);
    nextStep();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-4">
      <div className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Choose interview type
        </h1>
        <p className="text-sm text-muted-foreground">
          Pick the interview flow that best matches the context you want the
          agent to use.
        </p>
      </div>

      <div className="pt-2">
        <ReportFetcher />
      </div>

      <div className="grid gap-3">
        {OPTIONS.map((option) => (
          <Card
            key={option.value}
            onClick={() => setValue("interviewType", option.value)}
            className={[
              "cursor-pointer border transition-all",
              selected === option.value
                ? "border-primary bg-accent/40 shadow-sm"
                : "border-border hover:bg-muted/40",
            ].join(" ")}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{option.label}</CardTitle>
              <CardDescription>{option.description}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <input
                type="radio"
                value={option.value}
                {...register("interviewType")}
                className="sr-only"
              />
            </CardContent>
          </Card>
        ))}
      </div>

      <Button type="submit" className="w-full">
        Continue
      </Button>
    </form>
  );
}
