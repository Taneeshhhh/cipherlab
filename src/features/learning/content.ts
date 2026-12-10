export const learningLevels = ['Intuition', 'Mathematics', 'Research'] as const;

type LessonLevel = {
  paragraphs: readonly string[];
  terminology?: readonly { term: string; definition: string }[];
  examples?: readonly { title: string; prompt: string; inputs: Readonly<Record<string, string>> }[];
  references?: readonly { title: string; href: string }[];
};

export type LearningContent = Readonly<Record<(typeof learningLevels)[number], LessonLevel>>;
