import { useState } from 'react';
import type { SignatureScheme } from '../../crypto/authentication';
import { LearningNotes } from '../learning/LearningNotes';
import { AuthenticationWorkbench } from './AuthenticationWorkbench';
import { IntegrityGuide } from './IntegrityGuide';

export default function SignaturesLab() {
  const [method, setMethod] = useState<SignatureScheme>('RSA-PSS');
  return (
    <article className="site-width lab-page signature-lab">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/integrity">Integrity and authenticity</a>
        <h1>Digital signatures</h1>
        <p className="lab-deck">Sign with a private key. Verify with the corresponding public key. Then edit the received message and run the same check again.</p>
      </header>
      <div className="lab-actions integrity-schemes" role="group" aria-label="Signature algorithm">
        {(['RSA-PSS', 'ECDSA'] as const).map((scheme) => <button key={scheme} type="button" aria-pressed={method === scheme}
          className={`lab-button ${method === scheme ? '' : 'lab-button--quiet'}`} onClick={() => setMethod(scheme)}>{scheme}</button>)}
      </div>
      <AuthenticationWorkbench key={method} method={method} />
      <LearningNotes content={{
        Intuition: { paragraphs: ['A signature binds a message to a private signing key. Anyone with the corresponding public key can test whether those exact bytes verify.'] },
        Mathematics: { paragraphs: [
          'RSA-PSS encodes the SHA-256 digest with a random salt and mask generation before the RSA operation. This experiment uses a 32-byte salt, so repeated signatures on the same message may differ.',
          'ECDSA uses P-256 and a per-signature scalar to produce two integers (r, s). Web Crypto returns the two fixed-width integers concatenated. Both schemes receive the UTF-8 message bytes and hash internally.',
        ] },
        Research: {
          paragraphs: ['Keep signing keys private and protect their use. A public-key fingerprint helps identify a key. A trusted certificate or another authenticated binding is needed to connect the key to a sender. Verification alone cannot establish intent, time, or whether a key was compromised.'],
          references: [
            { title: 'RFC 8017 · RSASSA-PSS', href: 'https://www.rfc-editor.org/rfc/rfc8017.html#section-8.1' },
            { title: 'NIST FIPS 186-5 · Digital Signature Standard', href: 'https://csrc.nist.gov/pubs/fips/186-5/final' },
          ],
        },
      }} />
      <IntegrityGuide />
    </article>
  );
}
