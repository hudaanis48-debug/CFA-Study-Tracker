export default function Confidence({ value, onChange }) {
  return (
    <div className="conf" role="radiogroup" aria-label="Confidence">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          className={n <= value ? 'conf-dot on' : 'conf-dot'}
          onClick={() => onChange(n)}
          title={`Confidence ${n}/5`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
