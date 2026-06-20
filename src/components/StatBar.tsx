interface StatBarProps {
  label: string;
  value: number; // 0-100
}

export default function StatBar({ label, value }: StatBarProps) {
  const isCritical = value <= 12;
  const isLow = value <= 35;

  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <div className="stat-track">
        <div
          className={`stat-fill ${isCritical ? "stat-critical" : isLow ? "stat-low" : ""}`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}
