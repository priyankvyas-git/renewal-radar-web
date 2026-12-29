import styles from "./radar.module.css";

const RING_RADII = [185, 125, 65];

const ITEMS = [
  { x: 82, y: 118, label: "Server" },
  { x: 282, y: 126, label: "Domain" },
  { x: 194, y: 249, label: "SSL certificate", soon: true },
];

/** Decorative: items move towards the centre as their expiry date approaches. */
export function Radar() {
  return (
    <div className={styles.radar} aria-hidden="true">
      <div className={styles.sweep} />
      <svg viewBox="0 0 400 400">
        {RING_RADII.map((radius) => (
          <circle key={radius} cx="200" cy="200" r={radius} className={styles.ring} />
        ))}
        <circle cx="200" cy="200" r="5" className={styles.centre} />
        {ITEMS.map(({ x, y, label, soon }) => (
          <g key={label} className={soon ? styles.soon : styles.item}>
            <circle cx={x} cy={y} r="13" className={styles.halo} />
            <circle cx={x} cy={y} r="6" />
            <text x={x} y={y + 30}>{label}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
