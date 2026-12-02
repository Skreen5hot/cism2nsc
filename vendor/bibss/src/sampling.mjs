/**
 * Deterministic strided sampling for BIBSS (§10.1, §10.2, §10.3).
 */

/**
 * Sample records deterministically using strided selection.
 *
 * §10.1 (C-024): when sampling applies, the sample holds exactly `sampleSize` records: the first
 * floor(sampleSize / 2) records (the head), then sampleSize - head records chosen from the rest at
 * evenly spaced positions floor(i * remaining / tailSize). The positions are distinct because
 * remaining > tailSize whenever the input exceeds sampleSize.
 *
 * §10.3 (C-024): samplingInfo is always returned. inputSize is the number of records in the input;
 * sampleSize is the number of records actually inferred from.
 *
 * @param {Array<unknown>} records
 * @param {{sampleSize: number}} config
 * @returns {{sampled: Array<unknown>, samplingInfo: object}}
 */
export function sampleRecords(records, config) {
  const { sampleSize } = config;
  const inputSize = records.length;

  if (inputSize <= sampleSize) {
    return { sampled: records, samplingInfo: { applied: false, inputSize, sampleSize: inputSize } };
  }

  const headSize  = Math.floor(sampleSize / 2);
  const tailSize  = Math.max(0, sampleSize - headSize);
  const remaining = inputSize - headSize;

  const sampled = records.slice(0, headSize);
  for (let i = 0; i < tailSize; i++) {
    sampled.push(records[headSize + Math.floor((i * remaining) / tailSize)]);
  }

  return {
    sampled,
    samplingInfo: {
      applied: true,
      inputSize,
      sampleSize: sampled.length,
      strategy: 'strided',
    },
  };
}
