import type { SequenceStep } from './sequence';

const service = 'archive/readingroom.example';
const principal = 'reader@ARCHIVE.EXAMPLE';
const issuedAt = 100;
const expiresAt = 160;

export type KerberosScenario = 'permitted' | 'denied' | 'expired' | 'repeated';

const modelSkew = 5;

export function inspectServiceRequest(timestamp: number, serverTime: number, start: number, end: number, permission: boolean, alreadySeen = false) {
  if (serverTime < start - modelSkew || serverTime > end + modelSkew) {
    return { authenticated: false, authorized: false, reason: 'The ticket is outside its validity period and clock-skew tolerance.' };
  }
  if (Math.abs(serverTime - timestamp) > modelSkew) return { authenticated: false, authorized: false, reason: 'The authenticator timestamp is outside the model’s clock-skew window.' };
  if (alreadySeen) return { authenticated: false, authorized: false, reason: 'The authenticator is timely, but the replay cache has already seen it.' };
  return {
    authenticated: true,
    authorized: permission,
    reason: permission ? 'The server accepts the authenticated principal for this action.' : 'The principal is authenticated. The server’s policy denies the requested action.',
  };
}

export function kerberosSequence(scenario: KerberosScenario): SequenceStep[] {
  const now = scenario === 'expired' ? 166 : 120;
  const repeated = scenario === 'repeated';
  const decision = inspectServiceRequest(now, now, issuedAt, expiresAt, scenario === 'permitted', repeated);
  const sequence: SequenceStep[] = [
    {
      title: 'AS-REQ', from: 0, to: 1,
      summary: 'The client requests a ticket-granting ticket (TGT). This example uses encrypted-timestamp pre-authentication.',
      fields: [['Client principal', principal], ['Requested service', 'krbtgt/ARCHIVE.EXAMPLE'], ['Pre-authentication', 'Client timestamp protected with client long-term key']],
    },
    {
      title: 'AS-REP', from: 1, to: 0,
      summary: 'The Authentication Server issues a TGT. The client can recover its session key but forwards the protected ticket as issued.',
      fields: [['Ticket-granting ticket', 'Client principal and client–TGS session key protected with the TGS long-term key'],
        ['Client-readable reply', 'Copy of client–TGS session key and ticket metadata protected with the client long-term key']],
    },
    {
      title: 'TGS-REQ', from: 0, to: 2,
      summary: 'The client requests a service ticket. The Ticket Granting Server opens the TGT and verifies the authenticator and the request binding.',
      fields: [['Service principal', service], ['Ticket', 'TGT from AS-REP'],
        ['Authenticator', 'Client identity, fresh timestamp and request-body checksum protected with the client–TGS session key']],
    },
    {
      title: 'TGS-REP', from: 2, to: 0,
      summary: 'The TGS issues a ticket for the application server and shares a new session key with the client.',
      fields: [['Service ticket', 'Client identity and client–service session key protected with the application server’s long-term key'],
        ['Client-readable reply', 'Copy of client–service session key protected with the client–TGS session key in this example'],
        ['Service ticket lifetime', `Model time ${issuedAt} through ${expiresAt}, with a server clock-skew tolerance of ±${modelSkew}`]],
    },
    {
      title: 'AP-REQ', from: 0, to: 3,
      summary: 'The application server opens its ticket and checks the client identity, time, and authenticator before accepting the request.',
      fields: [['Ticket', `Service ticket for ${service}`], ['Authenticator', `Client identity and timestamp ${now} protected with the client–service session key`],
        ['Model clock', String(now)], ['Replay cache', repeated ? 'Matching authenticator already seen' : 'No matching authenticator'], ['Option', 'Request mutual authentication']],
    },
  ];
  if (decision.authenticated) sequence.push({
    title: 'AP-REP', from: 3, to: 0,
    summary: 'The application server demonstrates possession of the client–service session key by returning the authenticator timestamp and microseconds in the protected reply.',
    fields: [['Protected with', 'Client–service session key'], ['Echoed timestamp', `${now} and the client’s original microseconds field`]],
  });
  sequence.push({
    title: decision.authenticated ? 'Apply access policy' : 'Reject authentication', from: 3, to: 3, summary: decision.reason,
    fields: [['Authentication', decision.authenticated ? 'Principal verified' : 'Rejected'], ['Authorization', decision.authenticated
      ? (decision.authorized ? 'Permit reading-room access' : 'Deny reading-room access') : 'Skipped']],
    outcome: decision.authorized ? 'accepted' : 'rejected',
  });
  return sequence;
}
