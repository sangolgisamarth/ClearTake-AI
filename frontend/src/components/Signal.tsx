// Noisy on the left, clean on the right.
const bars = Array.from({ length: 90 }, (_, i) => {
  const voice = 14 + 70 * Math.abs(Math.sin(i / 6) * Math.sin(i / 2.3));
  const noisy = i < 45;
  return { h: noisy ? voice * 0.6 + ((i * 37) % 41) : voice, noisy };
});

export default function Signal() {
  return (
    <svg className="signal" viewBox="0 0 720 112" preserveAspectRatio="none" role="img"
      aria-label="A noisy sound wave becoming clean">
      {bars.map((b, i) => (
        <rect key={i} x={i * 8} y={56 - b.h / 2} width="4" height={b.h} rx="2"
          fill={b.noisy ? "var(--coral)" : "var(--blue)"} />
      ))}
    </svg>
  );
}
