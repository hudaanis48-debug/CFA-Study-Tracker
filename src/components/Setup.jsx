import { useState } from 'react';

export default function Setup({ onDone, initial, submitLabel = 'Start tracking' }) {
  const [level, setLevel] = useState(initial?.level ?? 1);
  const [examDate, setExamDate] = useState(initial?.examDate ?? '');
  const [weeklyTarget, setWeeklyTarget] = useState(initial?.weeklyTarget ?? 15);

  const submit = (e) => {
    e.preventDefault();
    if (!examDate) return;
    onDone({ level: Number(level), examDate, weeklyTarget: Number(weeklyTarget) || 0 });
  };

  return (
    <div className="setup-wrap">
      <form className="card setup" onSubmit={submit}>
        <span className="brand-mark big">CFA</span>
        <h1>Set up your study plan</h1>
        <p className="muted">
          We'll load the topic list and exam weights for your level. Everything is saved in this
          browser only.
        </p>
        <fieldset className="level-pick">
          <legend>CFA level</legend>
          {[1, 2, 3].map((l) => (
            <label key={l} className={Number(level) === l ? 'seg active' : 'seg'}>
              <input
                type="radio"
                name="level"
                value={l}
                checked={Number(level) === l}
                onChange={() => setLevel(l)}
              />
              Level {['I', 'II', 'III'][l - 1]}
            </label>
          ))}
        </fieldset>
        <label className="field">
          <span>Exam date</span>
          <input type="date" required value={examDate} onChange={(e) => setExamDate(e.target.value)} />
        </label>
        <label className="field">
          <span>Target study hours per week</span>
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={weeklyTarget}
            onChange={(e) => setWeeklyTarget(e.target.value)}
          />
        </label>
        <button className="btn primary" type="submit">
          {submitLabel}
        </button>
      </form>
    </div>
  );
}
