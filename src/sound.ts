// 駒を盤に置く音。音声ファイルは持たず、波形を計算して鳴らす
// （駒と盤が当たる「カッ」という短い雑音 ＋ 木の響き ＋ 盤の低い鳴り）

const LENGTH_SEC = 0.16;
/** 木の響き: [周波数 Hz, 強さ, 減衰の速さ（1/秒）] */
const MODES = [[210, 0.4, 38], [920, 0.55, 60], [1780, 0.35, 85], [3150, 0.16, 130]] as const;
const PEAK = 0.6;

/** 駒音の波形（-1〜1）。pitch で高さを少し変える */
export function komaSamples(sampleRate: number, pitch = 1, random: () => number = Math.random): Float32Array<ArrayBuffer> {
  const n = Math.round(sampleRate * LENGTH_SEC);
  const out = new Float32Array(n);
  let prev = 0;
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const s = i / sampleRate;
    const noise = random() * 2 - 1;
    // 前の値との差を取って低い音を減らし、乾いた当たりの音にする
    let v = (noise - prev) * 0.5 * Math.exp(-s * 420);
    prev = noise;
    for (const [f, a, d] of MODES) v += a * Math.sin(2 * Math.PI * f * pitch * s) * Math.exp(-s * d);
    // 最後を 0 に絞り、切れ目の雑音を出さない
    v *= Math.min(1, (n - 1 - i) / (sampleRate * 0.02));
    out[i] = v;
    peak = Math.max(peak, Math.abs(v));
  }
  if (peak) for (let i = 0; i < n; i++) out[i] = (out[i]! / peak) * PEAK;
  return out;
}

/** 駒音を鳴らすもの。音を使えない環境では何もしない */
export function createKomaSound(): { play: () => void; close: () => void } {
  let ctx: AudioContext | null = null;
  return {
    play() {
      try {
        ctx ??= new AudioContext();
        if (ctx.state === "suspended") void ctx.resume().catch(() => {});
        // 毎回同じ音にならないよう、高さをわずかに変える
        const data = komaSamples(ctx.sampleRate, 0.96 + Math.random() * 0.08);
        const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
        buffer.copyToChannel(data, 0);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start();
      } catch { /* 音が出なくても続ける */ }
    },
    close() {
      void ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}
