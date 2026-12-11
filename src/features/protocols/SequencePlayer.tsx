import { useEffect, useId, useRef, useState } from 'react';
import { useSceneVisibility } from '../../components/ui/useSceneVisibility';
import type { Actor, SequenceStep } from '../../protocols/sequence';

function MessageLane({ step, count, active }: { step: SequenceStep; count: number; active: boolean }) {
  const x = (index: number) => (index + 0.5) * 100 / count;
  const start = x(step.from);
  const end = x(step.to);
  const direction = Math.sign(end - start);
  return (
    <svg className="sequence-lane" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => <line key={index} x1={x(index)} x2={x(index)} y1="0" y2="12" className="sequence-lifeline" />)}
      {direction === 0
        ? <ellipse cx={start} cy="6" rx="1.1" ry="2.2" className="sequence-endpoint" />
        : <g className={active ? 'sequence-signal sequence-signal--active' : 'sequence-signal'} data-direction={direction}>
          <line x1={start} y1="6" x2={end} y2="6" className="sequence-arrow" pathLength="100" />
          <path d={`M ${end - direction * 2} 2 L ${end} 6 L ${end - direction * 2} 10`} className="sequence-arrow" />
        </g>}
    </svg>
  );
}

export function SequencePlayer({ actors, steps }: { actors: readonly Actor[]; steps: readonly SequenceStep[] }) {
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const last = steps.length - 1;
  const current = steps[position];
  const titleId = useId();
  const pickerId = useId();
  const player = useRef<HTMLElement>(null);
  const visible = useSceneVisibility(player);

  useEffect(() => {
    if (!playing || !visible || position >= last) return;
    const timer = window.setTimeout(() => {
      const next = position + 1;
      setPosition(next);
      if (next === last) setPlaying(false);
    }, 2450 / speed);
    return () => window.clearTimeout(timer);
  }, [last, playing, position, speed, visible]);

  function go(next: number) {
    setPlaying(false);
    setPosition(next);
  }

  return (
    <section ref={player} className="sequence-player" aria-labelledby={titleId}>
      <div className="sequence-toolbar">
        <h2 className="lab-section-title" id={titleId}>Message sequence</h2>
        <div className="lab-actions" aria-label="Sequence playback" role="group">
          <button type="button" className="lab-button" onClick={() => {
            if (!playing && position === last) setPosition(0);
            setPlaying(!playing);
          }}>{playing ? 'Pause' : 'Play'}</button>
          <button type="button" className="lab-button lab-button--quiet" disabled={position === 0} onClick={() => go(position - 1)}>Previous step</button>
          <button type="button" className="lab-button lab-button--quiet" disabled={position === last} onClick={() => go(position + 1)}>Next step</button>
          <button type="button" className="lab-button lab-button--quiet" onClick={() => go(0)}>Reset</button>
          <label className="lab-field sequence-speed">Speed<select value={speed} onChange={(event) => setSpeed(Number(event.currentTarget.value))}>
            <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
          </select></label>
        </div>
      </div>
      <div className="lab-field sequence-picker">
        <label htmlFor={pickerId}>Inspect a step</label>
        <select id={pickerId} value={position} onChange={(event) => go(Number(event.currentTarget.value))}>
          {steps.map((step, index) => <option key={step.title} value={index}>{index + 1}. {step.title}</option>)}
        </select>
      </div>
      <div className="sequence-layout">
        <div className="sequence-diagram">
          <div className="sequence-columns" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${actors.length}, minmax(0, 1fr))` }}>
            {actors.map((actor) => <span key={actor.name}>{actor.short}</span>)}
          </div>
          <ol aria-label="Protocol steps">
            {steps.map((step, index) => <li key={step.title}>
              <button type="button" className="sequence-row" aria-current={index === position ? 'step' : undefined} onClick={() => go(index)}>
                <span><span className="sequence-ordinal" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{step.title}</span>
                <MessageLane key={String(index === position)} step={step} count={actors.length} active={index === position} />
              </button>
            </li>)}
          </ol>
        </div>
        <div className="sequence-inspector">
          <p className="sequence-progress" role="status" aria-live={playing ? 'off' : 'polite'}>Step {position + 1} of {steps.length} · {current.title}</p>
          <div className="sequence-detail lab-step-entry" key={position}>
            <h3>{current.title}</h3>
            <p className="lab-equation">{current.from === current.to
              ? `${actors[current.from].name} · local operation`
              : `${actors[current.from].name} → ${actors[current.to].name}`}</p>
            <p>{current.summary}</p>
            <dl>
              {current.fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
            {current.outcome && <p className="sequence-outcome" data-outcome={current.outcome}>
              {current.outcome === 'accepted' ? 'Accepted' : 'Rejected'}
            </p>}
          </div>
        </div>
      </div>
    </section>
  );
}
