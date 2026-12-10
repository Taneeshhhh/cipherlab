import type { MessageField, SequenceStep } from './sequence';

export type CertificateScenario = 'trusted' | 'expired' | 'mismatched' | 'untrusted' | 'revoked';

type Certificate = {
  subject: string;
  issuer: string;
  publicKey: string;
  signedBy: string;
  role: 'ca' | 'server';
  notBefore: number;
  notAfter: number;
  dnsNames: string[];
  revoked: boolean;
};

export const labValidationDay = 10;
export const labHostname = 'archive.example';

export function certificateFixture(scenario: CertificateScenario) {
  const root = { subject: 'Archive Root CA', publicKey: 'Root public key' };
  const issuing: Certificate = {
    subject: 'Archive Issuing CA', issuer: root.subject, publicKey: 'Issuing CA public key', signedBy: root.publicKey,
    role: 'ca', notBefore: 1, notAfter: 30, dnsNames: [], revoked: false,
  };
  const leaf: Certificate = {
    subject: 'Archive service', issuer: issuing.subject, publicKey: 'Archive service public key', signedBy: issuing.publicKey,
    role: 'server', notBefore: 1, notAfter: scenario === 'expired' ? 8 : 20,
    dnsNames: [scenario === 'mismatched' ? 'catalog.example' : labHostname],
    revoked: scenario === 'revoked',
  };
  return { root, issuing, leaf, trustedRoots: scenario === 'untrusted' ? [] : [root.publicKey] };
}

// Symbolic signer labels stand in for signature verification. Hostnames are exact
// DNS SAN matches in this lesson, and revocation comes from a local fixture.
export function checkCertificatePath(fixture: ReturnType<typeof certificateFixture>, hostname: string, day: number) {
  const { root, issuing, leaf, trustedRoots } = fixture;
  const check = (title: string, passed: boolean, detail: string) => ({ title, passed, detail });
  return [
    check('Trust anchor', trustedRoots.includes(root.publicKey), root.subject),
    check('Issuer links and signatures', issuing.issuer === root.subject && issuing.signedBy === root.publicKey
      && leaf.issuer === issuing.subject && leaf.signedBy === issuing.publicKey, 'Verify each certificate using its issuer’s public key.'),
    check('Certificate roles', issuing.role === 'ca' && leaf.role === 'server', 'The intermediate may issue certificates. The leaf is for server authentication.'),
    check('Validity period', [issuing, leaf].every((certificate) => day >= certificate.notBefore && day <= certificate.notAfter),
      `Day ${day}. Leaf valid from day ${leaf.notBefore} through day ${leaf.notAfter}.`),
    check('Hostname', leaf.dnsNames.some((name) => name.toLowerCase() === hostname.toLowerCase()), `${hostname} against DNS SAN ${leaf.dnsNames.join(', ')}`),
    check('Revocation status', !issuing.revoked && !leaf.revoked, leaf.revoked || issuing.revoked ? 'A certificate was revoked.' : 'The local fixture reports no revocation.'),
  ];
}

export function certificateSequence(scenario: CertificateScenario): SequenceStep[] {
  const fixture = certificateFixture(scenario);
  const { root, issuing, leaf } = fixture;
  const checks = checkCertificatePath(fixture, labHostname, labValidationDay);
  const accepted = checks.every(({ passed }) => passed);
  return [
    {
      title: 'Issue intermediate CA', from: 0, to: 1,
      summary: 'The root signs the intermediate’s certificate. The verifier treats a root as a trust anchor through local policy.',
      fields: [['Issuer', root.subject], ['Subject', issuing.subject], ['Certified key', issuing.publicKey], ['CA permission', 'May sign certificates']],
    },
    {
      title: 'Request certificate (CSR)', from: 2, to: 1,
      summary: 'The service signs a PKCS #10 request with its private key. The request signature shows possession. The issuer separately verifies control of the requested identity.',
      fields: [['Request', 'Subject, public key and requested DNS identity'], ['Public key', leaf.publicKey], ['DNS name', leaf.dnsNames.join(', ')], ['CSR signer', 'Archive service private key']],
    },
    {
      title: 'Issue end-entity certificate', from: 1, to: 2,
      summary: 'The intermediate signs the new certificate and binds the service name to its public key.',
      fields: [['Issuer', leaf.issuer], ['Subject', leaf.subject], ['DNS SAN', leaf.dnsNames.join(', ')], ['Signature', 'Made with the issuing CA private key']],
    },
    {
      title: 'Present chain', from: 2, to: 3,
      summary: 'The service presents its leaf and intermediate certificates. The verifier looks up a trust anchor locally.',
      fields: [['Presented chain', 'Archive service → Archive Issuing CA'], ['Local roots', fixture.trustedRoots.length ? root.subject : 'Archive Root CA is absent']],
    },
    {
      title: 'Evaluate certificate path', from: 3, to: 3,
      summary: accepted ? 'All model checks pass. The public key is trusted for the requested service in this scenario.'
        : `The verifier rejects the certificate. Failed checks include ${checks.filter(({ passed }) => !passed).map(({ title }) => title.toLowerCase()).join(', ')}.`,
      fields: checks.map(({ title, passed, detail }): MessageField => [title, `${passed ? 'Pass' : 'Fail'} · ${detail}`]),
      outcome: accepted ? 'accepted' : 'rejected',
    },
  ];
}
