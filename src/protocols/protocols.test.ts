import { expect, it } from 'vitest';
import { certificateFixture, certificateSequence, checkCertificatePath, labHostname, labValidationDay, type CertificateScenario } from './certificateTrust';
import { challengeSequence, checkChallenge, type ChallengeMethod } from './challengeResponse';
import { inspectServiceRequest, kerberosSequence } from './kerberos';
import { tlsSequence } from './tls';

it.each(['mac', 'signature'] as const)('checks nonce freshness for %s proofs', (method: ChallengeMethod) => {
  expect(challengeSequence(method, 'fresh').at(-1)?.outcome).toBe('accepted');
  expect(challengeSequence(method, 'old-response').at(-1)?.summary).toContain('different challenge');
  expect(challengeSequence(method, 'used-challenge').at(-1)?.summary).toContain('already consumed');
  expect(checkChallenge({ nonce: 'N2', used: false }, { boundNonce: 'N2', credential: 'other' }, 'archive-member').accepted).toBe(false);
});

it.each([
  ['trusted', undefined],
  ['expired', 'Validity period'],
  ['mismatched', 'Hostname'],
  ['untrusted', 'Trust anchor'],
  ['revoked', 'Revocation status'],
] as const)('isolates the failure reason in the %s certificate scenario', (scenario: CertificateScenario, expected) => {
  const checks = checkCertificatePath(certificateFixture(scenario), labHostname, labValidationDay);
  expect(checks.filter(({ passed }) => !passed).map(({ title }) => title)).toEqual(expected ? [expected] : []);
  expect(certificateSequence(scenario).at(-1)?.outcome).toBe(expected ? 'rejected' : 'accepted');
});

it('checks inclusive certificate validity and service identity separately from the issuer signature', () => {
  const fixture = certificateFixture('trusted');
  expect(checkCertificatePath(fixture, 'ARCHIVE.EXAMPLE', 20).every(({ passed }) => passed)).toBe(true);
  fixture.leaf.signedBy = fixture.root.publicKey;
  const checks = checkCertificatePath(fixture, labHostname, 21).filter(({ passed }) => !passed);
  expect(checks.map(({ title }) => title)).toEqual(['Issuer links and signatures', 'Validity period']);
});

it('separates Kerberos freshness, mutual authentication and authorization', () => {
  const titles = (scenario: Parameters<typeof kerberosSequence>[0]) => kerberosSequence(scenario).map(({ title }) => title);
  expect(titles('permitted')).toEqual(['AS-REQ', 'AS-REP', 'TGS-REQ', 'TGS-REP', 'AP-REQ', 'AP-REP', 'Apply access policy']);
  expect(titles('denied')).toContain('AP-REP');
  expect(titles('expired')).not.toContain('AP-REP');
  expect(titles('repeated')).not.toContain('AP-REP');
  expect(kerberosSequence('denied').at(-1)?.fields).toContainEqual(['Authentication', 'Principal verified']);
  expect(inspectServiceRequest(110, 120, 100, 160, true).authenticated).toBe(false);
  expect(inspectServiceRequest(115, 120, 100, 160, true).authorized).toBe(true);
  expect(inspectServiceRequest(120, 120, 100, 160, false)).toMatchObject({ authenticated: true, authorized: false });
});

it('shows the TLS handshake in order and stops on an untrusted certificate', () => {
  const successful = tlsSequence('trusted');
  expect(successful.map(({ title }) => title)).toEqual([
    'ClientHello', 'ServerHello', 'Derive handshake keys', 'EncryptedExtensions', 'Certificate',
    'CertificateVerify', 'Server Finished', 'Derive application keys', 'Client Finished', 'Application data',
  ]);
  expect(successful.find(({ title }) => title === 'Derive application keys')?.fields)
    .toContainEqual(['Context', 'SHA-256 transcript through Server Finished']);
  const rejected = tlsSequence('untrusted');
  expect(rejected.at(-1)).toMatchObject({ title: 'Abort handshake', outcome: 'rejected' });
  expect(rejected.some(({ title }) => title === 'Application data' || title === 'Client Finished')).toBe(false);
});
