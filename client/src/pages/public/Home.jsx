import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  UserPlus,
  Wallet,
} from 'lucide-react';

import SearchBar from '../../components/SearchBar.jsx';
import JobCard from '../../components/JobCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { SkeletonCard } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { metaApi, jobsApi } from '../../services/api.js';
import { categoryIcon } from '../../utils/categoryIcons.js';
import heroImage from '../../assets/hero-workers.jpg';

const CATEGORY_LABEL_KEYS = {
  'Construction Workers': 'Construction',
  Electricians: 'Electricians',
  Plumbers: 'Plumbers',
  Painters: 'Painters',
  Carpenters: 'Carpenters',
  Cleaners: 'Cleaners',
  'Agricultural Workers': 'Farm work',
  'Delivery Workers': 'Delivery',
  Drivers: 'Drivers',
  'Security Guards': 'Security',
  'Hotel and Restaurant Workers': 'Hotel & Restaurant',
  'Factory Workers': 'Factory',
  Gardeners: 'Gardeners',
  'Other Daily-Wage Jobs': 'Other jobs',
};

export default function Home() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  useDocumentTitle('Home');

  const {
    data: categories,
    loading: loadingCategories,
    error: categoriesError,
    refetch: refetchCategories,
  } = useApi(() => metaApi.categories(), []);
  const { data: stats, loading: loadingStats } = useApi(() => metaApi.stats(), []);
  const {
    data: latestJobs,
    loading: loadingJobs,
    error: jobsError,
    refetch: refetchJobs,
  } = useApi(() => jobsApi.search({ limit: 6, sort: 'newest' }), []);

  const steps = [
    { icon: UserPlus, title: t('home.step1Title'), text: t('home.step1Text') },
    { icon: Search, title: t('home.step2Title'), text: t('home.step2Text') },
    { icon: ClipboardList, title: t('home.step3Title'), text: t('home.step3Text') },
    { icon: Wallet, title: t('home.step4Title'), text: t('home.step4Text') },
  ];

  const reasons = [
    { icon: MapPin, title: t('home.why1Title'), text: t('home.why1Text') },
    { icon: BadgeCheck, title: t('home.why2Title'), text: t('home.why2Text') },
    { icon: Sparkles, title: t('home.why3Title'), text: t('home.why3Text') },
    { icon: Target, title: t('home.why4Title'), text: t('home.why4Text') },
  ];

  const statItems = stats
    ? [
        { label: t('home.workers'), value: stats.workers },
        { label: t('home.employers'), value: stats.employers },
        { label: t('home.jobs'), value: stats.jobs },
        { label: t('home.applications'), value: stats.applications },
        { label: t('home.placements'), value: stats.placements },
      ]
    : [];

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-content">
            <span className="hero-eyebrow">
              <ShieldCheck size={16} /> Local jobs · Verified employers
            </span>
            <h1>{t('home.heroTitle')}</h1>
            <p className="hero-text">{t('home.heroText')}</p>
            <div className="hero-actions">
              <Button to="/jobs" size="lg" icon={Search}>
                {t('home.findJob')}
              </Button>
              <Button to="/register?role=employer" size="lg" variant="secondary" icon={UserPlus}>
                {t('home.hireWorker')}
              </Button>
            </div>
            <div className="hero-trust">
              <span>
                <BadgeCheck size={17} /> {t('home.why2Title')}
              </span>
              <span>
                <MapPin size={17} /> {t('home.why1Title')}
              </span>
            </div>
          </div>

          <div className="hero-visual">
            <img
              src={heroImage}
              alt="Workers and an employer connected through KAAMLY"
              className="hero-image"
              width="1184"
              height="880"
            />
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="container search-section">
        <div className="search-card">
          <h2>{t('home.searchTitle')}</h2>
          <SearchBar />
        </div>
      </section>

      {/* Categories */}
      <section className="container section" id="categories">
        <div className="section-heading">
          <div>
            <h2>{t('home.popularCategories')}</h2>
            <p>{t('home.popularCategoriesText')}</p>
          </div>
          <Button to="/jobs" variant="ghost" size="sm" iconRight={ArrowRight}>
            {t('common.viewAll')}
          </Button>
        </div>

        {categoriesError && (
          <Alert type="error" title={categoriesError}>
            <Button variant="outline" size="sm" onClick={refetchCategories}>
              {t('common.retry')}
            </Button>
          </Alert>
        )}

        <div className="category-grid">
          {loadingCategories &&
            Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="category-card skeleton-card" aria-hidden="true">
                <div className="skeleton-line w-40" />
                <div className="skeleton-line w-70" />
              </div>
            ))}

          {categories?.categories.map((category) => {
            const Icon = categoryIcon(category.slug);
            return (
              <Link
                key={category.slug}
                to={`/jobs?category=${encodeURIComponent(category.name)}`}
                className="category-card"
              >
                <span className="category-icon">
                  <Icon size={24} />
                </span>
                <div>
                  <h3>{CATEGORY_LABEL_KEYS[category.name] || category.name}</h3>
                  <span className="category-count">
                    {category.openJobs > 0
                      ? `${category.openJobs} open ${category.openJobs === 1 ? 'job' : 'jobs'}`
                      : 'No open jobs yet'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Latest jobs */}
      <section className="section section-tinted">
        <div className="container">
          <div className="section-heading">
            <div>
              <h2>Latest jobs near you</h2>
              <p>Fresh work posted by employers in the last few days.</p>
            </div>
            <Button to="/jobs" variant="ghost" size="sm" iconRight={ArrowRight}>
              {t('common.viewAll')}
            </Button>
          </div>

          {jobsError ? (
            <Alert type="error" title={jobsError}>
              <Button variant="outline" size="sm" onClick={refetchJobs}>
                {t('common.retry')}
              </Button>
            </Alert>
          ) : loadingJobs ? (
            <SkeletonCard count={3} />
          ) : (
            <div className="job-grid">
              {latestJobs?.jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="container section">
        <div className="section-heading centered">
          <div>
            <h2>{t('home.howItWorks')}</h2>
            <p>{t('home.howItWorksText')}</p>
          </div>
        </div>

        <ol className="steps-grid">
          {steps.map((step, index) => (
            <li key={step.title} className="step-card">
              <span className="step-number">{index + 1}</span>
              <span className="step-icon">
                <step.icon size={22} />
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Why choose */}
      <section className="section section-tinted">
        <div className="container">
          <div className="section-heading">
            <div>
              <h2>{t('home.whyTitle')}</h2>
              <p>{t('home.whyText')}</p>
            </div>
          </div>
          <div className="reason-grid">
            {reasons.map((reason) => (
              <div key={reason.title} className="reason-card">
                <span className="reason-icon">
                  <reason.icon size={22} />
                </span>
                <h3>{reason.title}</h3>
                <p>{reason.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Real statistics */}
      <section className="container section">
        <div className="section-heading centered">
          <div>
            <h2>{t('home.statsTitle')}</h2>
            <p>{t('home.statsText')}</p>
          </div>
        </div>

        {loadingStats ? (
          <div className="stats-band">
            <div className="skeleton-line w-70" />
          </div>
        ) : stats ? (
          <div className="stats-band">
            {statItems.map((item) => (
              <div key={item.label} className="stats-band-item">
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* Call to action */}
      <section className="container section">
        <div className="cta-banner">
          <div>
            <h2>{t('home.ctaTitle')}</h2>
            <p>{t('home.ctaText')}</p>
          </div>
          <div className="cta-actions">
            <Button size="lg" variant="secondary" onClick={() => navigate('/register?role=worker')}>
              {t('home.joinWorker')}
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/register?role=employer')}>
              {t('home.joinEmployer')}
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
