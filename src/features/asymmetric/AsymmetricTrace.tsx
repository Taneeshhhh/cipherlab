import type { ModularPowerTrace } from '../../crypto/numberTheory';
import './asymmetric.css';

export function readNatural(text: string, field: string): bigint {
  if (!/^\d{1,9}$/.test(text.trim())) {
    throw new RangeError(`Enter a whole number of up to nine digits for ${field}.`);
  }
  return BigInt(text.trim());
}

export function PowerTrace({ name, trace }: { name: string; trace: ModularPowerTrace }) {
  return (
    <details className="asymmetric-inspection">
      <summary>{name}</summary>
      <p className="lab-equation">
        {String(trace.base)}<sup>{String(trace.exponent)}</sup> mod {String(trace.modulus)} = {String(trace.result)}
      </p>
      <p className="lab-note">Read exponent bits from right to left. Square the base at each step and multiply the accumulator only for a 1 bit.</p>
      <div className="asymmetric-table" tabIndex={0} role="region" aria-label={`${name} calculations`}>
        <table>
          <caption className="visually-hidden">{name} square-and-multiply trace</caption>
          <thead><tr><th scope="col">Exponent</th><th scope="col">Bit</th><th scope="col">Base</th><th scope="col">Accumulator</th><th scope="col">Next base</th></tr></thead>
          <tbody>
            {trace.steps.map((step) => <tr key={String(step.exponentBefore)}>
              <td>{String(step.exponentBefore)}</td><td>{step.bit}</td><td>{String(step.factorBefore)}</td>
              <td>{String(step.accumulatorAfter)}</td><td>{String(step.factorAfter)}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </details>
  );
}
