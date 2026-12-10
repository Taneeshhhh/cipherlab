import { tlsSequence, type TlsScenario } from '../../protocols/tls';
import { ProtocolLab, type ProtocolLesson } from './ProtocolLab';

const lesson: ProtocolLesson<TlsScenario> = {
  title: 'TLS 1.3 handshake', category: 'communication',
  deck: 'Trace how two peers establish traffic keys and how the client ties the handshake to the server identity.',
  actors: [{ name: 'Client', short: 'Client' }, { name: 'Server', short: 'Server' }],
  scenarios: { trusted: 'Trusted server certificate', untrusted: 'Untrusted server certificate' },
  initial: 'trusted',
  build: tlsSequence,
  notes: {
    Intuition: { paragraphs: ['ECDHE gives the peers shared material. The certificate identifies a signing key, and CertificateVerify proves the server controls it for this exchange. Finished confirms the handshake transcript and possession of the negotiated secrets. AES-GCM protects records.'] },
    Mathematics: { paragraphs: [
      'HKDF-Extract advances from early secret to handshake secret with the ECDHE input, then to master secret. HKDF-Expand-Label and transcript hashes derive context-specific secrets for each direction and stage.',
      'Handshake traffic secrets bind the Hello transcript. Application traffic secrets bind the transcript through Server Finished. Separate labels derive keys and IVs and a Finished key from each handshake traffic secret.',
    ] },
    Research: {
      paragraphs: ['The model follows a full server-authenticated TLS 1.3 handshake with fresh P-256 ECDHE, no PSK or 0-RTT, and no client certificate. It shows conceptual messages, key dependencies and one certificate rejection. It generates no TLS packets, traffic keys, or ciphertext.'],
      references: [
        { title: 'RFC 8446 · Protocol overview and handshake messages', href: 'https://www.rfc-editor.org/rfc/rfc8446.html#section-2' },
        { title: 'RFC 8446 · Key schedule', href: 'https://www.rfc-editor.org/rfc/rfc8446.html#section-7.1' },
        { title: 'RFC 5869 · HKDF', href: 'https://www.rfc-editor.org/rfc/rfc5869.html' },
      ],
    },
  },
};

export default function TlsLab() {
  return <ProtocolLab lesson={lesson} />;
}
