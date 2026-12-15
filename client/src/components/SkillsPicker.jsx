import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';

/**
 * Searchable multi-select for skills, grouped by category.
 * `value` is an array of skill ids; `onChange` receives the next array.
 */
export default function SkillsPicker({ skills = [], value = [], onChange, max = 30 }) {
  const [query, setQuery] = useState('');

  const grouped = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = term
      ? skills.filter((skill) => skill.name.toLowerCase().includes(term))
      : skills;

    return filtered.reduce((groups, skill) => {
      const category = skill.category;
      if (!groups[category]) groups[category] = [];
      groups[category].push(skill);
      return groups;
    }, {});
  }, [skills, query]);

  const toggle = (skillId) => {
    if (value.includes(skillId)) {
      onChange(value.filter((id) => id !== skillId));
      return;
    }
    if (value.length >= max) return;
    onChange([...value, skillId]);
  };

  return (
    <div className="skills-picker">
      <div className="skills-search">
        <Search size={17} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search skills (e.g. masonry, wiring)"
          aria-label="Search skills"
        />
        <span className="skills-count">
          {value.length} selected
        </span>
      </div>

      <div className="skills-groups">
        {Object.keys(grouped).length === 0 && (
          <p className="muted-text">No skills match your search.</p>
        )}

        {Object.entries(grouped).map(([category, items]) => (
          <div key={category} className="skills-group">
            <span className="skills-group-label">{category.replace(/-/g, ' ')}</span>
            <div className="skills-chips">
              {items.map((skill) => {
                const selected = value.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    className={`skill-chip ${selected ? 'selected' : ''}`}
                    onClick={() => toggle(skill.id)}
                    aria-pressed={selected}
                  >
                    {skill.name}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
