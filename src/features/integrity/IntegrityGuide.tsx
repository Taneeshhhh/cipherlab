import './integrity.css';

export function IntegrityGuide() {
  return (
    <section className="integrity-guide" aria-labelledby="integrity-guide-title">
      <h2 className="lab-section-title" id="integrity-guide-title">What each operation protects</h2>
      <dl>
        <div><dt><a className="text-link" href="#/hashing">Hashing</a></dt>
          <dd className="lab-equation">message → digest</dd><dd>A trusted reference digest can reveal a change. Anyone can compute a fresh digest.</dd></div>
        <div><dt><a className="text-link" href="#/block-modes">Encryption</a></dt>
          <dd className="lab-equation">message + key → ciphertext</dd><dd>Confidentiality restricts who can read a message. Authenticated encryption also detects tampering.</dd></div>
        <div><dt><a className="text-link" href="#/hmac">Message authentication code</a></dt>
          <dd className="lab-equation">message + shared key → tag</dd><dd>A valid tag checks integrity and ties the message to someone who holds the shared key. Every holder can produce tags.</dd></div>
        <div><dt><a className="text-link" href="#/digital-signatures">Digital signature</a></dt>
          <dd className="lab-equation">message + private key → signature</dd><dd>The public key verifies integrity and identifies the signing key. A trusted key binding connects that key to a person or service.</dd></div>
      </dl>
      <p className="lab-note">A signature can support non-repudiation by providing evidence of signing. Its evidentiary value depends on key custody, identity verification, trusted timestamps where appropriate, and the surrounding process.</p>
    </section>
  );
}
