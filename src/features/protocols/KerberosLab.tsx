import { kerberosSequence, type KerberosScenario } from '../../protocols/kerberos';
import { ProtocolLab, type ProtocolLesson } from './ProtocolLab';

const lesson: ProtocolLesson<KerberosScenario> = {
  title: 'Kerberos', category: 'identity',
  deck: 'Follow a client through the ticket-granting exchange, mutual authentication and a separate access decision.',
  actors: [
    { name: 'Client', short: 'Client' }, { name: 'Authentication Server', short: 'AS' },
    { name: 'Ticket Granting Server', short: 'TGS' }, { name: 'Application server', short: 'App server' },
  ],
  scenarios: {
    permitted: 'Authenticated and permitted', denied: 'Authenticated but denied', expired: 'Expired service ticket',
    repeated: 'Already-seen authenticator',
  },
  initial: 'permitted',
  build: kerberosSequence,
  notes: {
    Intuition: { paragraphs: ['The Key Distribution Center (KDC) performs the Authentication Server and Ticket Granting Server roles. A ticket-granting ticket lets the client ask the KDC for service tickets without reusing its long-term key at each service.'] },
    Mathematics: { paragraphs: ['Each ticket carries identity and a session key protected for its intended server. The client learns the same key separately and uses it to protect a fresh authenticator. The service checks ticket lifetime, clock skew and previously seen authenticators. A valid ticket establishes identity. The service’s policy determines permissions.'] },
    Research: {
      paragraphs: ['This scenario models one realm, encrypted-timestamp pre-authentication, a client that supplies no TGS authenticator subkey, and requested mutual authentication. The clock and cache entry are illustrative. A real service also tracks prior authenticators or uses a suitable application-level replay defense.'],
      references: [
        { title: 'RFC 4120 · Kerberos exchanges', href: 'https://www.rfc-editor.org/rfc/rfc4120.html#section-3' },
        { title: 'RFC 4120 · Encrypted timestamp pre-authentication', href: 'https://www.rfc-editor.org/rfc/rfc4120.html#section-5.2.7.2' },
      ],
    },
  },
};

export default function KerberosLab() {
  return <ProtocolLab lesson={lesson} />;
}
