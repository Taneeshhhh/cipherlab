import { useState } from 'react';
import { challengeSequence, type ChallengeMethod, type ChallengeScenario } from '../../protocols/challengeResponse';
import { ProtocolPage, ScenarioControl } from './ProtocolLab';
import { SequencePlayer } from './SequencePlayer';

const actors = [{ name: 'Claimant', short: 'Claimant' }, { name: 'Verifier', short: 'Verifier' }];
const methods = { mac: 'Shared-secret HMAC', signature: 'Public-key signature' };
const scenarios = { fresh: 'Fresh response', 'old-response': 'Old response to a new challenge', 'used-challenge': 'Already-used challenge' };

export default function ChallengeLab() {
  const [method, setMethod] = useState<ChallengeMethod>('mac');
  const [scenario, setScenario] = useState<ChallengeScenario>('fresh');
  return (
    <ProtocolPage title="Challenge-response" category="identity"
      deck="A verifier issues a one-use challenge. Compare a fresh proof with a previously accepted response."
      controls={<>
        <ScenarioControl label="Proof method" values={methods} value={method} change={setMethod} />
        <ScenarioControl values={scenarios} value={scenario} change={setScenario} />
      </>}
      notes={{
        Intuition: { paragraphs: ['The proof answers a question unique to this request. A copied answer from a previous request is useless when the new challenge differs or the previous one was consumed.'] },
        Mathematics: { paragraphs: ['The response binds the nonce and purpose inside HMAC(K, context ‖ nonce) or Sign(sk, context ‖ nonce). A verifier checks the full expected input using the shared key or the enrolled public key.'] },
        Research: {
          paragraphs: ['A real system chooses fresh challenges using appropriate randomness and tracks their lifetime and use. Canonical context binding and an authenticated protected channel address risks beyond freshness, including phishing and real-time relaying. This simulation models verifier decisions with symbolic inputs.'],
          references: [{ title: 'NIST SP 800-63B-4 · Replay resistance', href: 'https://pages.nist.gov/800-63-4/sp800-63b.html#replay' }],
        },
      }}
    >
      <SequencePlayer key={`${method}-${scenario}`} actors={actors} steps={challengeSequence(method, scenario)} />
    </ProtocolPage>
  );
}
