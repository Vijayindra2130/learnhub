export default function ProgressBar({ value, label = true }) {
  return (
    <div>
      {label && (
        <div className="progress-label">
          <span>Progress</span>
          <strong>{value}%</strong>
        </div>
      )}
      <div className={`progress ${value === 100 ? "done" : ""}`}>
        <div style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
