import { Fragment } from 'react';
import { bytesToHex } from '../../crypto/hashing';

export function HexOutput({ label, bytes, fallback = '—' }: {
  label: string;
  bytes?: Uint8Array;
  fallback?: string;
}) {
  const words = bytes && bytesToHex(bytes).match(/.{1,8}/g);
  return (
    <output className="workbench-result aes-output" aria-label={label}>
      {words ? words.map((word, index) => (
        <Fragment key={index}>{word}{index < words.length - 1 && <wbr />}</Fragment>
      )) : fallback}
    </output>
  );
}
