/**
 * A row of tappable chips.
 * multi=false: value is one key. multi=true: value is an array of keys.
 */
export default function ChipGroup({ options, value, onChange, multi = false, tone = 'blush', label }) {
  const isOn = (key) => (multi ? value.includes(key) : value === key);

  const toggle = (key) => {
    if (!multi) return onChange(value === key ? null : key);
    onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  };

  return (
    <div className="chip-group" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          className="chip"
          data-tone={tone}
          aria-pressed={isOn(o.key)}
          onClick={() => toggle(o.key)}
          title={o.hint}
        >
          {o.emoji && <span aria-hidden="true">{o.emoji} </span>}
          {o.label}
        </button>
      ))}
    </div>
  );
}
