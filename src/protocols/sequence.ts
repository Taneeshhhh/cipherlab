export type MessageField = readonly [label: string, value: string];
export type SequenceStep = {
  readonly title: string;
  readonly from: number;
  readonly to: number;
  readonly summary: string;
  readonly fields: readonly MessageField[];
  readonly outcome?: 'accepted' | 'rejected';
};
export type Actor = { readonly name: string; readonly short: string };
