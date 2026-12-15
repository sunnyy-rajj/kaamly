import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';

import Button from './ui/Button.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

/** Job title + location search used on the homepage hero area. */
export default function SearchBar({ initialQuery = '', initialLocation = '', compact = false }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [location, setLocation] = useState(initialLocation);

  const handleSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (location.trim()) params.set('city', location.trim());
    navigate(`/jobs${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <form className={`search-bar ${compact ? 'search-bar-compact' : ''}`} onSubmit={handleSubmit} role="search">
      <div className="search-input">
        <Search size={19} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('home.jobPlaceholder')}
          aria-label={t('home.jobPlaceholder')}
        />
      </div>
      <div className="search-divider" aria-hidden="true" />
      <div className="search-input">
        <MapPin size={19} aria-hidden="true" />
        <input
          type="search"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder={t('home.locationPlaceholder')}
          aria-label={t('home.locationPlaceholder')}
        />
      </div>
      <Button type="submit" icon={Search} size={compact ? 'md' : 'lg'}>
        {t('common.searchJobs')}
      </Button>
    </form>
  );
}
