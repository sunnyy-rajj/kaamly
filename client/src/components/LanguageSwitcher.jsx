import { Globe } from 'lucide-react';
import { useEffect } from 'react';
import { authApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

/** Language dropdown (English / हिन्दी / ಕನ್ನಡ). Persists to the account when signed in. */
export default function LanguageSwitcher({ compact = false }) {
  const { language, setLanguage, languages } = useLanguage();
  const { session, isAuthenticated, updateSession } = useAuth();

  // Adopt the language saved on the account after sign in.
  useEffect(() => {
    if (session?.user?.language && session.user.language !== language) {
      setLanguage(session.user.language);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id]);

  const handleChange = async (event) => {
    const next = event.target.value;
    setLanguage(next);

    if (isAuthenticated) {
      try {
        await authApi.updateMe({ language: next });
        updateSession({ user: { ...session.user, language: next } });
      } catch (error) {
        // Language is already applied locally; saving can be retried later.
      }
    }
  };

  return (
    <label className={`language-switcher ${compact ? 'compact' : ''}`}>
      <Globe size={17} aria-hidden="true" />
      <span className="sr-only">Language</span>
      <select value={language} onChange={handleChange} aria-label="Select language">
        {languages.map((option) => (
          <option key={option.code} value={option.code}>
            {option.native}
          </option>
        ))}
      </select>
    </label>
  );
}
