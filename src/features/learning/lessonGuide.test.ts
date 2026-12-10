import { expect, it } from 'vitest';
import { experiments } from '../../app/experiments';
import { glossary, lessonGuides, researchContext } from './lessonGuide';
import { learningStages, matchesSearch } from './learningPathData';

it('has beginner guidance, worked math, research, vocabulary and a check for every available lab', () => {
  const available = new Set(experiments.filter(({ status }) => status === 'available').map(({ id }) => id));
  expect(Object.keys(lessonGuides).sort()).toEqual([...available].sort());
  for (const id of available) {
    const guide = lessonGuides[id];
    for (const text of [guide.analogy, guide.action, guide.formula, guide.worked, guide.pseudocode, guide.caution, guide.question, guide.answer, researchContext[id]]) {
      expect(text.trim().length, id).toBeGreaterThan(0);
    }
    expect(guide.terms.length, id).toBeGreaterThan(0);
    expect(guide.terms.every((term) => Object.hasOwn(glossary, term)), id).toBe(true);
    expect(guide.prerequisites.every((prerequisite) => prerequisite !== id && available.has(prerequisite)), id).toBe(true);
  }
  expect(learningStages).toHaveLength(10);
  expect(learningStages.every(({ lab }) => available.has(lab))).toBe(true);
});

it('matches catalogue and glossary queries across case, accents, dashes and multiple words', () => {
  expect(matchesSearch('rsa pss', 'Sign with RSA-PSS')).toBe(true);
  expect(matchesSearch('vigenere affine', 'Affine and Vigenère ciphers')).toBe(true);
  expect(matchesSearch('SHA‑256', 'SHA-256')).toBe(true);
  expect(matchesSearch('trusted key', 'Key that the verifier already trusts')).toBe(false);
});
