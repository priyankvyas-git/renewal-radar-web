"use client";

import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";

const STEPS = ["Service details", "Reminders"];

/** Shows how far along adding a service is. */
export function AddServiceSteps({ current }: { current: 1 | 2 }) {
  return (
    <Stepper activeStep={current - 1} aria-label="Steps to add a service" sx={{ maxWidth: 440, marginBottom: 3, marginLeft: -1 }}>
      {STEPS.map((label, index) => (
        <Step key={label} aria-current={index === current - 1 ? "step" : undefined}>
          <StepLabel>{label}</StepLabel>
        </Step>
      ))}
    </Stepper>
  );
}
