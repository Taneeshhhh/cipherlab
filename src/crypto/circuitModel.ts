/** A plaintext reference model for the conceptual FHE lab. */
export type Circuit = { input: 'a' | 'b' } | { operation: 'add' | 'multiply'; left: Circuit; right: Circuit };

export function evaluateCircuit(circuit: Circuit, inputs: { a: number; b: number }): { value: number; depth: number } {
  if ('input' in circuit) return { value: inputs[circuit.input], depth: 0 };
  const left = evaluateCircuit(circuit.left, inputs);
  const right = evaluateCircuit(circuit.right, inputs);
  const multiply = circuit.operation === 'multiply';
  return {
    value: multiply ? left.value * right.value : left.value + right.value,
    depth: Math.max(left.depth, right.depth) + Number(multiply),
  };
}
