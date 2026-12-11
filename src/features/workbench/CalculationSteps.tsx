import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useSceneVisibility } from '../../components/ui/useSceneVisibility';

export function CalculationSteps({ steps, diagram }: {
  steps: readonly ReactNode[];
  diagram?: (current: number) => ReactNode;
}) {
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const inputId = useId();
  const viewer = useRef<HTMLDivElement>(null);
  const visible = useSceneVisibility(viewer);
  const last = steps.length - 1;
  const current = Math.min(position, last);

  useEffect(() => {
    if (!playing || !visible || current >= last) return;
    const timer = window.setTimeout(() => {
      const next = current + 1;
      setPosition(next);
      if (next === last) setPlaying(false);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [current, last, playing, visible]);

  function seek(next: number) {
    setPlaying(false);
    setPosition(Math.max(0, Math.min(next, last)));
  }

  if (steps.length === 0) return null;
  return (
    <div ref={viewer} className="workbench-steps" role="group" aria-label="Calculation walkthrough"
      onKeyDown={(event) => {
        if (!(event.target instanceof HTMLButtonElement) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        seek(current + (event.key === 'ArrowRight' ? 1 : -1));
      }}>
      {diagram?.(current)}
      <div className="workbench-step" role="status" aria-live={playing ? 'off' : 'polite'}>
        <p className="workbench-step-index">Step {current + 1} of {steps.length}</p>
        <p key={current} className="lab-equation lab-step-entry">{steps[current]}</p>
      </div>
      {steps.length > 1 && steps.length <= 12 && <ol className="workbench-step-pills" aria-hidden="true">
        {steps.map((_, index) => <li key={index} data-active={index === current}>{index + 1}</li>)}
      </ol>}
      {steps.length > 1 && (
        <div className="workbench-step-controls">
          <button type="button" className="lab-button lab-button--quiet" disabled={current === 0}
            onClick={() => seek(current - 1)}>Previous step</button>
          <label className="workbench-step-slider" htmlFor={inputId}>
            <span>Calculation step</span>
            <input id={inputId} type="range" min={1} max={steps.length} value={current + 1}
              onChange={(event) => seek(event.currentTarget.valueAsNumber - 1)} />
          </label>
          <button type="button" className="lab-button lab-button--quiet" disabled={current === steps.length - 1}
            onClick={() => seek(current + 1)}>Next step</button>
          <button type="button" className="lab-button lab-button--quiet" aria-pressed={playing}
            onClick={() => {
              if (!playing && current === last) setPosition(0);
              setPlaying(!playing);
            }}>Auto-play steps</button>
        </div>
      )}
    </div>
  );
}
