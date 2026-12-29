// Persistent synthesis graph. All channels share the game's mute and ambience bus.
export const mix = { motor: 0.55, nature: 0.55, service: 0.55 };
export type Mix = typeof mix;
export type Field = {
  motor: number;
  heavy: number;
  speed: number;
  brake: number;
  wash: number;
  pump: number;
  day: number;
  rain: boolean;
  active: boolean;
};
export function forecourtAudio(
  ctx: AudioContext,
  noise: AudioBuffer,
  output: AudioNode,
) {
  const channels: GainNode[] = [];
  function voice(freq: number, shape: OscillatorType | "noise", cut: number) {
    const gain = ctx.createGain(),
      filter = ctx.createBiquadFilter();
    gain.gain.value = 0;
    filter.type = shape === "noise" ? "bandpass" : "lowpass";
    filter.frequency.value = cut;
    const osc = shape === "noise" ? null : ctx.createOscillator();
    if (osc && shape !== "noise") {
      osc.type = shape;
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start();
    } else {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      src.connect(filter);
      src.start();
    }
    filter.connect(gain);
    gain.connect(output);
    channels.push(gain);
    return osc;
  }
  const car = voice(62, "triangle", 210)!;
  const heavy = voice(41, "sawtooth", 115)!;
  voice(0, "noise", 1450); // tyre hiss
  voice(0, "noise", 430); // pump
  voice(0, "noise", 2050); // wash
  voice(0, "noise", 240); // wind
  const bird = voice(2700, "sine", 4600)!;
  const cricket = voice(3900, "sine", 4700)!;
  const pulse = (n: number) => Math.max(0, Math.sin(n));
  return (f: Field) => {
    const t = ctx.currentTime,
      rpm = Math.min(1, f.speed / 15);
    car.frequency.setTargetAtTime(52 + 62 * rpm + Math.sin(t * 8) * 2, t, 0.12);
    heavy.frequency.setTargetAtTime(34 + 29 * rpm, t, 0.18);
    bird.frequency.setTargetAtTime(2440 + 780 * pulse(t * 15), t, 0.025);
    cricket.frequency.setTargetAtTime(3980 + 100 * Math.sin(t * 9), t, 0.025);
    const morning = f.day > 5 && f.day < 11 && !f.rain;
    const night = f.day > 19 || f.day < 5;
    const levels = [
      0.14 * mix.motor * f.motor,
      0.22 * mix.motor * f.heavy,
      mix.motor * (0.13 * f.brake + (f.rain ? 0.12 : 0.035) * rpm * f.motor),
      0.095 * mix.service * f.pump,
      0.24 * mix.service * f.wash,
      mix.nature * (0.04 + 0.025 * pulse(t * 0.62)),
      morning
        ? 0.052 * mix.nature * pulse(t * 15) ** 3 * pulse(t * 1.23) ** 10
        : 0,
      night && !f.rain
        ? 0.026 * mix.nature * pulse(t * 23) ** 2 * pulse(t * 2.1)
        : 0,
    ];
    channels.forEach((g, i) =>
      g.gain.setTargetAtTime(
        f.active ? levels[i] : 0,
        t,
        i >= 6 ? 0.025 : 0.14,
      ),
    );
  };
}
