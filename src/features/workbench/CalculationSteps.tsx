import { useId, useState, type ReactNode } from 'react';

export function CalculationSteps({ steps }: { steps: readonly ReactNode[] }) {
  const [position, setPosition] = useState(0);
  const inputId = useId();

  if (steps.length === 0) return null;
  const current = Math.min(position, steps.length - 1);
  return (
    <div className="workbench-steps">
      <div className="workbench-step" role="status">
        <p className="workbench-step-index">Step {current + 1} of {steps.length}</p>
        <p className="lab-equation">{steps[current]}</p>
      </div>
      {steps.length > 1 && (
        <div className="workbench-step-controls">
          <button type="button" className="lab-button lab-button--quiet" disabled={current === 0}
            onClick={() => setPosition(current - 1)}>Previous step</button>
          <label className="workbench-step-slider" htmlFor={inputId}>
            <span>Calculation step</span>
            <input id={inputId} type="range" min={1} max={steps.length} value={current + 1}
              onChange={(event) => setPosition(event.currentTarget.valueAsNumber - 1)} />
          </label>
          <button type="button" className="lab-button lab-button--quiet" disabled={current === steps.length - 1}
            onClick={() => setPosition(current + 1)}>Next step</button>
        </div>
      )}
    </div>
  );
}
