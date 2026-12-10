import type { SequenceStep } from './sequence';

export type ChallengeMethod = 'mac' | 'signature';
export type ChallengeScenario = 'fresh' | 'old-response' | 'used-challenge';

type Challenge = { nonce: string; used: boolean };
type DemonstrationProof = { boundNonce: string; credential: string };

// These labels model the authenticated inputs and outcome of proof verification.
// They represent no cryptographic bytes or real credential.
export function checkChallenge(challenge: Challenge, proof: DemonstrationProof, credential: string) {
  if (challenge.used) return { accepted: false, reason: 'This challenge was already consumed.' };
  if (proof.boundNonce !== challenge.nonce) return { accepted: false, reason: 'The proof belongs to a different challenge.' };
  if (proof.credential !== credential) return { accepted: false, reason: 'The proof does not match the enrolled credential.' };
  return { accepted: true, reason: 'The proof matches the pending challenge and enrolled credential. The verifier consumes the nonce.' };
}

export function challengeSequence(method: ChallengeMethod, scenario: ChallengeScenario): SequenceStep[] {
  const challenge = { nonce: scenario === 'used-challenge' ? 'N1' : 'N2', used: scenario === 'used-challenge' };
  const proof = { boundNonce: scenario === 'fresh' ? challenge.nonce : 'N1', credential: 'archive-member' };
  const check = checkChallenge(challenge, proof, 'archive-member');
  const signature = method === 'signature';
  return [
    {
      title: challenge.used ? 'Review the original challenge' : 'Issue challenge', from: 1, to: 0,
      summary: challenge.used ? 'The verifier sent N1 for an earlier request and already accepted its response.'
        : 'The verifier binds a one-use nonce to a pending request. The challenge can travel in public.',
      fields: [['Current nonce', challenge.nonce], ['Purpose', 'Sign in to Archive'], ['Verifier state', challenge.used ? 'Already consumed from an earlier request' : 'Pending and unused']],
    },
    {
      title: signature ? 'Return signature' : 'Return MAC', from: 0, to: 1,
      summary: scenario === 'fresh'
        ? 'The claimant proves possession by binding the nonce and purpose to the response.'
        : 'For this comparison, the verifier is shown an earlier response bound to N1.',
      fields: [['Proof input', `Archive sign-in ‖ ${proof.boundNonce}`], ['Proof type', signature ? 'Signature made with the private key' : 'HMAC made with the shared secret'], ['Credential on wire', 'Only its proof is sent']],
    },
    {
      title: 'Check proof and freshness', from: 1, to: 1, summary: check.reason,
      fields: [['Verification key', signature ? 'Enrolled public key' : 'Same shared secret'], ['Decision', check.accepted ? 'Accept once' : 'Reject']],
      outcome: check.accepted ? 'accepted' : 'rejected',
    },
  ];
}
