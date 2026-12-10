import { useId, useState, type ReactNode } from 'react';
import type { Actor, SequenceStep } from '../../protocols/sequence';
import { LearningNotes } from '../learning/LearningNotes';
import type { LearningContent } from '../learning/content';
import { SequencePlayer } from './SequencePlayer';
import '../labs.css';
import './protocols.css';

export function ScenarioControl<T extends string>({ label = 'Scenario', values, value, change }: {
  label?: string; values: Readonly<Record<T, string>>; value: T; change: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="lab-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => change(event.currentTarget.value as T)}>
        {(Object.keys(values) as T[]).map((key) => <option key={key} value={key}>{values[key]}</option>)}
      </select>
    </div>
  );
}

export type ProtocolLesson<T extends string> = {
  title: string;
  category: 'identity' | 'communication';
  deck: string;
  actors: readonly Actor[];
  scenarios: Readonly<Record<T, string>>;
  initial: T;
  build: (scenario: T) => readonly SequenceStep[];
  notes: LearningContent;
  afterControls?: (scenario: T) => ReactNode;
};

export function ProtocolLab<T extends string>({ lesson }: { lesson: ProtocolLesson<T> }) {
  const [scenario, setScenario] = useState(lesson.initial);
  return (
    <ProtocolPage title={lesson.title} category={lesson.category} deck={lesson.deck} notes={lesson.notes}
      controls={<ScenarioControl values={lesson.scenarios} value={scenario} change={setScenario} />}
      exhibit={lesson.afterControls?.(scenario)}>
      <SequencePlayer key={scenario} actors={lesson.actors} steps={lesson.build(scenario)} />
    </ProtocolPage>
  );
}

export function ProtocolPage({ title, category, deck, notes, controls, exhibit, children }: {
  title: string; category: ProtocolLesson<string>['category']; deck: string; notes: LearningContent;
  controls: ReactNode; exhibit?: ReactNode; children: ReactNode;
}) {
  return (
    <article className="site-width lab-page protocol-page">
      <header className="lab-hero">
        <a className="lab-link" href={`#/experiments/${category}`}>{category === 'identity' ? 'Identity and trust' : 'Secure communication'}</a>
        <h1>{title}</h1>
        <p className="lab-deck">{deck}</p>
      </header>
      <div className="protocol-controls">
        {controls}
        <p className="lab-note">Local simulation · fictional identities and symbolic credentials</p>
      </div>
      {exhibit}
      {children}
      <LearningNotes content={notes} />
    </article>
  );
}
