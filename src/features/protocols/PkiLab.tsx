import { FigureCaption } from '../../components/ui/FigureCaption';
import { certificateFixture, certificateSequence, type CertificateScenario } from '../../protocols/certificateTrust';
import { ProtocolLab, type ProtocolLesson } from './ProtocolLab';

const lesson: ProtocolLesson<CertificateScenario> = {
  title: 'Public key infrastructure', category: 'identity',
  deck: 'Follow a certificate from a signing request to the trust decision at the other end of a connection.',
  actors: [
    { name: 'Root certificate authority', short: 'Root CA' }, { name: 'Intermediate certificate authority', short: 'Issuing CA' },
    { name: 'Archive service', short: 'Service' }, { name: 'Verifier', short: 'Verifier' },
  ],
  initial: 'trusted',
  scenarios: {
    trusted: 'Trusted certificate', expired: 'Expired certificate', mismatched: 'Hostname mismatch',
    untrusted: 'Untrusted root', revoked: 'Revoked certificate',
  },
  build: certificateSequence,
  afterControls: (scenario) => {
    const { root, issuing, leaf, trustedRoots } = certificateFixture(scenario);
    return (
      <figure className="certificate-exhibit">
        <FigureCaption number={1}>Certificate hierarchy</FigureCaption>
        <ol>
          <li><strong>{root.subject}</strong><span>{trustedRoots.length ? 'Verifier trust store' : 'Absent from verifier trust store'}</span></li>
          <li><strong>{issuing.subject}</strong><span>Intermediate · signed by root</span></li>
          <li><strong>{leaf.subject}</strong><span>End entity · DNS SAN {leaf.dnsNames[0]}</span></li>
        </ol>
      </figure>
    );
  },
  notes: {
    Intuition: { paragraphs: ['A certificate is a signed binding between a public key and an identity. A verifier follows issuer relationships to a trust anchor it already accepts. Checking the hostname connects that binding to the service the verifier intended to reach.'] },
    Mathematics: { paragraphs: ['The verifier checks each child certificate signature using the issuer public key. It also checks certificate constraints and validity, then applies service identity and revocation policy. The model compares exact DNS Subject Alternative Names.'] },
    Research: {
      paragraphs: ['Real RFC 5280 path validation includes additional name constraints, policies, extensions and key usages. Trust anchors come from outside the presented chain. CRLs and OCSP can supply revocation information, with behavior for unavailable or stale evidence set by client policy. The experiment uses a fixed clock, a three-level hierarchy and symbolic signatures.'],
      references: [
        { title: 'RFC 5280 · X.509 path validation and CRLs', href: 'https://www.rfc-editor.org/rfc/rfc5280.html#section-6' },
        { title: 'RFC 9525 · Service identity and DNS names', href: 'https://www.rfc-editor.org/rfc/rfc9525.html#section-6' },
        { title: 'RFC 2986 · PKCS #10 signing requests', href: 'https://www.rfc-editor.org/rfc/rfc2986.html#section-4' },
        { title: 'RFC 6960 · OCSP', href: 'https://www.rfc-editor.org/rfc/rfc6960.html' },
      ],
    },
  },
};

export default function PkiLab() {
  return <ProtocolLab lesson={lesson} />;
}
