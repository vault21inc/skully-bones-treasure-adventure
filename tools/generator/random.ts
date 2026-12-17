/** MT19937. C++ seeds directly, CPython initializes with a one-word key. */
export function random(seed: number, python = false) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw Error("Expected unsigned 32-bit seed");
  const state = new Uint32Array(624);
  state[0] = python ? 19650218 : seed;
  const mix = (i: number, k: number) =>
    Math.imul(state[i] ^ (state[i] >>> 30), k);
  for (let i = 1; i < 624; i++) state[i] = mix(i - 1, 1812433253) + i;
  if (python) {
    let i = 1;
    for (const pass of [0, 1]) {
      for (let j = 0; j < 624 - pass; j++) {
        state[i] =
          (state[i] ^ mix(i - 1, pass ? 1566083941 : 1664525)) +
          (pass ? -i : seed);
        if (++i === 624) {
          state[0] = state[623];
          i = 1;
        }
      }
    }
    state[0] = 0x80000000;
  }
  let pos = 624;
  function word() {
    if (pos === 624) {
      for (let i = 0; i < 624; i++) {
        const x = (state[i] & 0x80000000) | (state[(i + 1) % 624] & 0x7fffffff);
        state[i] =
          state[(i + 397) % 624] ^ (x >>> 1) ^ (x & 1 ? 0x9908b0df : 0);
      }
      pos = 0;
    }
    let y = state[pos++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    return (y ^ (y >>> 18)) >>> 0;
  }
  return {
    index(n: number) {
      if (!python) return word() % n;
      let x;
      do {
        x = word() >>> Math.clz32(n);
      } while (x >= n);
      return x;
    },
    fraction: () =>
      ((word() >>> 5) * 67108864 + (word() >>> 6)) / 9007199254740992,
  };
}
