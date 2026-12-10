import type { ReactNode } from 'react';

export function FigureCaption({ number, children }: { number: number; children: ReactNode }) {
  return <figcaption><span className="figure-number">Fig. {number}</span>{children}</figcaption>;
}
