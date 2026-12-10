import { certificateFixture, checkCertificatePath, labHostname, labValidationDay } from './certificateTrust';
import type { SequenceStep } from './sequence';

export type TlsScenario = 'trusted' | 'untrusted';

export function tlsSequence(scenario: TlsScenario): SequenceStep[] {
  const certificate = certificateFixture(scenario);
  const checks = checkCertificatePath(certificate, labHostname, labValidationDay);
  const accepted = checks.every(({ passed }) => passed);
  const exchange: SequenceStep[] = [
    {
      title: 'ClientHello', from: 0, to: 1,
      summary: 'The client offers a version, cipher suite, signature schemes, groups, and an ephemeral public key share.',
      fields: [['Version', 'TLS 1.3 via supported_versions'], ['Cipher suite offer', 'TLS_AES_128_GCM_SHA256'],
        ['Key share', 'Client ephemeral P-256 public point'], ['Signature offer', 'ecdsa_secp256r1_sha256'], ['SNI', labHostname], ['ALPN offer', 'h2']],
    },
    {
      title: 'ServerHello', from: 1, to: 0,
      summary: 'The server selects a compatible suite and sends its own ephemeral public key share.',
      fields: [['Selected suite', 'TLS_AES_128_GCM_SHA256'], ['Key share', 'Server ephemeral P-256 public point'], ['Record protection', 'ClientHello and ServerHello are shown in cleartext']],
    },
    {
      title: 'Derive handshake keys', from: 0, to: 0,
      summary: 'Both peers separately compute the same ECDHE secret. HKDF and the handshake transcript derive separate client and server handshake traffic secrets.',
      fields: [['Key agreement', 'Own ephemeral private scalar × peer’s public point'], ['Transcript', 'SHA-256(ClientHello ‖ ServerHello)'],
        ['Result', 'Directional handshake write keys and IVs. The server performs the same derivation.']],
    },
    {
      title: 'EncryptedExtensions', from: 1, to: 0,
      summary: 'Following ServerHello, the server’s handshake traffic keys protect this message and the rest of its handshake flight.',
      fields: [['Example selection', 'ALPN h2'], ['Protection', 'Server handshake traffic key · AES-128-GCM']],
    },
    {
      title: 'Certificate', from: 1, to: 0,
      summary: 'The server presents a certificate chain. The client checks trust, validity and the service identity before accepting the handshake.',
      fields: [['End entity', `${labHostname} · ECDSA public key`], ['Intermediate', 'Archive Issuing CA'], ['Trust anchor', 'Looked up locally by the client']],
    },
  ];
  if (!accepted) return [...exchange, {
    title: 'Abort handshake', from: 0, to: 1, summary: 'The certificate path has no trusted anchor. The client stops and sends a fatal alert.',
    fields: [['Alert', 'unknown_ca'], ['Protected with', 'Client handshake traffic key'], ['Application data', 'Unavailable']],
    outcome: 'rejected',
  }];
  return [...exchange, {
    title: 'CertificateVerify', from: 1, to: 0,
    summary: 'The server signs a context string and the transcript hash. The client verifies the signature using the certified public key.',
    fields: [['Signature', 'ECDSA with the server’s certified signing key'], ['Signed data', '64 space bytes, TLS 1.3 server context, zero separator, transcript hash through Certificate'],
      ['Key distinction', 'The certified signing key and ephemeral ECDHE key serve different purposes']],
  }, {
    title: 'Server Finished', from: 1, to: 0,
    summary: 'The client verifies a MAC over the transcript through CertificateVerify, using a Finished key derived from the server handshake traffic secret.',
    fields: [['Verification data', 'HMAC-SHA-256(server Finished key, transcript hash)'], ['Protection', 'Server handshake traffic key']],
  }, {
    title: 'Derive application keys', from: 0, to: 0,
    summary: 'Each peer uses HKDF and the transcript through Server Finished to derive directional application traffic secrets. The diagram shows the client’s local derivation.',
    fields: [['Schedule', 'Early secret → handshake secret → master secret'], ['Context', 'SHA-256 transcript through Server Finished'],
      ['Outputs', 'Client and server application traffic keys and IVs']],
  }, {
    title: 'Client Finished', from: 0, to: 1,
    summary: 'The client proves possession of the client handshake secret and confirms the transcript. The server verifies it.',
    fields: [['Verification data', 'HMAC-SHA-256(client Finished key, transcript hash through Server Finished)'], ['Protection', 'Client handshake traffic key']],
  }, {
    title: 'Application data', from: 0, to: 1,
    summary: 'The authenticated handshake is complete. The parties can send application data under their directional traffic keys.',
    fields: [['Example payload', 'Request the archive catalogue'], ['Record protection', 'AES-128-GCM authenticated encryption'], ['Key', 'Client application traffic key']],
    outcome: 'accepted',
  }];
}
