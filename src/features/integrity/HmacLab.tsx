import { LearningNotes } from '../learning/LearningNotes';
import { AuthenticationWorkbench } from './AuthenticationWorkbench';
import { IntegrityGuide } from './IntegrityGuide';

export default function HmacLab() {
  return (
    <article className="site-width lab-page">
      <header className="lab-hero">
        <a className="lab-link" href="#/experiments/integrity">Integrity and authenticity</a>
        <h1>HMAC</h1>
        <p className="lab-deck">Give two stations one shared key. Send a message with its tag, then change the received message and see what verification catches.</p>
      </header>
      <AuthenticationWorkbench method="HMAC" />
      <LearningNotes content={{
        Intuition: { paragraphs: ['A message authentication code is a seal that only holders of the shared secret can create and verify. The message itself stays readable.'] },
        Mathematics: { paragraphs: ['After normalising the key to the hash block size, HMAC computes H((K₀ ⊕ opad) ‖ H((K₀ ⊕ ipad) ‖ m)). The browser uses SHA-256 for both hashes and produces a 32-byte tag. Text is encoded as UTF-8.'] },
        Research: {
          paragraphs: ['Either holder can create tags, so a valid tag cannot distinguish between them. A replayed message with its valid tag still verifies. Protocols must include freshness information and distribute the shared key securely.'],
          references: [{ title: 'RFC 4231 · HMAC-SHA test vectors', href: 'https://www.rfc-editor.org/rfc/rfc4231.html' }],
        },
      }} />
      <IntegrityGuide />
    </article>
  );
}
