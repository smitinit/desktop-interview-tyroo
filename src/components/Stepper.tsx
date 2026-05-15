import React, { useEffect } from "react";

import { useWizardStore } from "@/store/wizardStore";

interface StepperProps {
  children: React.ReactNode;
  stepLabels?: string[];
}

export function Stepper({ children, stepLabels }: StepperProps) {
  const { currentStep, setStep } = useWizardStore();
  const steps = React.Children.toArray(children);

  useEffect(() => {
    useWizardStore.setState({ totalSteps: steps.length });
  }, [steps.length]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
          {steps.map((_, index) => {
            const state =
              index < currentStep
                ? "done"
                : index === currentStep
                  ? "active"
                  : "upcoming";
            const label = stepLabels?.[index] ?? `Step ${index + 1}`;

            return (
              <React.Fragment key={label}>
                <button
                  type="button"
                  disabled={index > currentStep}
                  onClick={() => index < currentStep && setStep(index)}
                  className={[
                    "flex items-center gap-2 text-left text-sm font-medium transition-colors",
                    state === "active"
                      ? "text-foreground"
                      : "text-muted-foreground",
                    state === "done" ? "hover:text-foreground" : "",
                    state === "upcoming" ? "cursor-default opacity-50" : "",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "flex h-6 w-6 items-center justify-center rounded-full border text-xs",
                      state === "active"
                        ? "border-primary bg-primary text-primary-foreground"
                        : state === "done"
                          ? "border-border bg-muted text-foreground"
                          : "border-border bg-background text-muted-foreground",
                    ].join(" ")}
                  >
                    {state === "done" ? "✓" : index + 1}
                  </span>
                  <span className="hidden sm:inline">{label}</span>
                </button>
                {index < steps.length - 1 && (
                  <div
                    className={[
                      "h-px flex-1 transition-colors",
                      index < currentStep ? "bg-border" : "bg-border/60",
                    ].join(" ")}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </nav>

      <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-5xl items-start justify-center px-4 py-6 sm:px-6">
        <div className="w-full max-w-2xl">{steps[currentStep]}</div>
      </main>
    </div>
  );
}
