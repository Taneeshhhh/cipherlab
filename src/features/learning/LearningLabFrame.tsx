import type { ReactNode } from 'react';
import { experiments, modeLabels, type Experiment } from '../../app/experiments';
import { LearningContext, LearningStart } from './LearningNotes';
import { lessonGuides } from './lessonGuide';

export default function LearningLabFrame({ experiment, children }: { experiment: Experiment; children: ReactNode }) {
  const prerequisites = (lessonGuides[experiment.id]?.prerequisites ?? []).flatMap((id) => {
    const entry = experiments.find((item) => item.id === id && item.status === 'available');
    return entry ? [{ title: entry.title, href: entry.href }] : [];
  });
  return <LearningContext.Provider value={{ id: experiment.id, format: modeLabels[experiment.mode], prerequisites }}>
    <LearningStart />
    {children}
  </LearningContext.Provider>;
}
