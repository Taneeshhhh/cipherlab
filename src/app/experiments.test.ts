import { describe, expect, it } from 'vitest';
import { categoryHref, categoryIds, experiments, featuredExperiments } from './experiments';

describe('experiment registry', () => {
  it('keeps experiment and catalog routes unique and preserves the featured URLs', () => {
    const routes = ['#/', '#/experiments', ...categoryIds.map(categoryHref), ...experiments.map(({ href }) => href)];
    expect(new Set(routes).size).toBe(routes.length);
    expect(featuredExperiments.map(({ href }) => href)).toEqual(['#/rsa', '#/diffie-hellman', '#/hashing']);
    for (const { id, href } of experiments) {
      expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(href).toBe(`#/${id}`);
    }
  });

  it('resolves related experiments and loads only available modules', () => {
    const ids = new Set(experiments.map(({ id }) => id));
    for (const experiment of experiments) {
      expect(new Set(experiment.related).size).toBe(experiment.related.length);
      expect(experiment.related.every((id) => id !== experiment.id && ids.has(id))).toBe(true);
      expect(typeof experiment.load === 'function').toBe(experiment.status === 'available');
    }
  });
});
