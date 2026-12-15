import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, SearchX, SlidersHorizontal, X } from 'lucide-react';

import JobCard from '../../components/JobCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Select from '../../components/ui/Select.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { SkeletonCard } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { jobsApi, metaApi, savedJobsApi } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const SORTS = [
  { value: 'newest', key: 'jobs.newest' },
  { value: 'salary', key: 'jobs.salaryHigh' },
];

export default function FindJobs() {
  const { t } = useLanguage();
  const { role } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  useDocumentTitle(t('nav.findJobs'));

  const params = useMemo(
    () => ({
      q: searchParams.get('q') || '',
      city: searchParams.get('city') || '',
      area: searchParams.get('area') || '',
      pincode: searchParams.get('pincode') || '',
      category: searchParams.get('category') || '',
      skills: searchParams.get('skills') || '',
      minSalary: searchParams.get('minSalary') || '',
      sort: searchParams.get('sort') || 'newest',
      page: Number(searchParams.get('page')) || 1,
    }),
    [searchParams]
  );

  const queryString = searchParams.toString();

  const { data, loading, error, refetch } = useApi(
    () => jobsApi.search({ ...params, limit: 9 }),
    [queryString]
  );
  const { data: categories } = useApi(() => metaApi.categories(), []);
  const { data: saved } = useApi(
    () => (role === 'worker' ? savedJobsApi.list() : Promise.resolve({ jobs: [] })),
    [role]
  );

  const savedIds = new Set((saved?.jobs || []).map((job) => job.id));

  /** Updates one search parameter and resets to page 1. */
  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const applyFilters = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams(searchParams);

    for (const key of ['area', 'pincode', 'category', 'minSalary', 'sort']) {
      const value = String(form.get(key) || '').trim();
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    setSearchParams(next);
    setFiltersOpen(false);
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (params.q) next.set('q', params.q);
    setSearchParams(next);
  };

  const activeFilterCount = ['area', 'pincode', 'category', 'minSalary'].filter((key) => params[key]).length;

  return (
    <div className="container section page-jobs">
      <div className="page-heading">
        <div>
          <h1>{t('jobs.title')}</h1>
          <p>{t('jobs.subtitle')}</p>
        </div>
      </div>

      <form
        className="jobs-search-row"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const next = new URLSearchParams(searchParams);
          const q = String(form.get('q') || '').trim();
          const city = String(form.get('city') || '').trim();
          if (q) next.set('q', q);
          else next.delete('q');
          if (city) next.set('city', city);
          else next.delete('city');
          next.delete('page');
          setSearchParams(next);
        }}
        role="search"
      >
        <Input name="q" defaultValue={params.q} placeholder={t('home.jobPlaceholder')} aria-label={t('home.jobPlaceholder')} />
        <Input name="city" defaultValue={params.city} placeholder={t('home.locationPlaceholder')} aria-label={t('home.locationPlaceholder')} />
        <Button type="submit">{t('common.searchJobs')}</Button>
        <Button
          type="button"
          variant="outline"
          icon={SlidersHorizontal}
          className="filters-toggle"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          {t('common.filters')}
          {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
        </Button>
      </form>

      <div className="jobs-layout">
        <aside className={`jobs-filters ${filtersOpen ? 'open' : ''}`}>
          <div className="filters-header">
            <h2>
              <Filter size={18} /> {t('jobs.filtersTitle')}
            </h2>
            <button type="button" className="icon-btn filters-close" onClick={() => setFiltersOpen(false)} aria-label={t('common.close')}>
              <X size={18} />
            </button>
          </div>

          <form className="form-stack" onSubmit={applyFilters} key={queryString}>
            <Field label={t('common.category')} htmlFor="filter-category">
              <Select
                id="filter-category"
                name="category"
                defaultValue={params.category}
                placeholder={t('common.all')}
                options={(categories?.categories || []).map((category) => category.name)}
              />
            </Field>

            <Field label={t('common.area')} htmlFor="filter-area">
              <Input id="filter-area" name="area" defaultValue={params.area} placeholder="e.g. Whitefield" />
            </Field>

            <Field label={t('common.pincode')} htmlFor="filter-pincode">
              <Input id="filter-pincode" name="pincode" defaultValue={params.pincode} placeholder="560066" inputMode="numeric" />
            </Field>

            <Field label={t('jobs.minSalary')} htmlFor="filter-salary">
              <Input id="filter-salary" name="minSalary" type="number" min="0" defaultValue={params.minSalary} placeholder="500" />
            </Field>

            <Field label={t('jobs.sortBy')} htmlFor="filter-sort">
              <Select
                id="filter-sort"
                name="sort"
                defaultValue={params.sort}
                options={SORTS.map((sort) => ({ value: sort.value, label: t(sort.key) }))}
              />
            </Field>

            <div className="form-actions column">
              <Button type="submit" fullWidth>
                {t('common.filters')}
              </Button>
              <Button type="button" variant="ghost" onClick={clearFilters} fullWidth>
                {t('common.clearFilters')}
              </Button>
            </div>
          </form>
        </aside>

        <section className="jobs-results">
          <div className="results-bar">
            <span>
              {loading ? t('jobs.loadingJobs') : `${data?.pagination.total || 0} ${t('jobs.found')}`}
              {params.q && <strong> · “{params.q}”</strong>}
            </span>
            <Select
              aria-label={t('jobs.sortBy')}
              value={params.sort}
              onChange={(event) => setParam('sort', event.target.value)}
              options={SORTS.map((sort) => ({ value: sort.value, label: t(sort.key) }))}
              className="sort-select"
            />
          </div>

          {error && (
            <Alert type="error" title={error}>
              <Button size="sm" variant="outline" onClick={refetch}>
                {t('common.retry')}
              </Button>
            </Alert>
          )}

          {loading && <SkeletonCard count={6} />}

          {!loading && !error && data?.jobs.length === 0 && (
            <EmptyState
              icon={SearchX}
              title={t('jobs.noJobs')}
              text={t('jobs.noJobsText')}
              action={
                <Button variant="outline" onClick={clearFilters}>
                  {t('common.clearFilters')}
                </Button>
              }
            />
          )}

          {!loading && !error && data?.jobs.length > 0 && (
            <>
              <div className="job-grid">
                {data.jobs.map((job) => (
                  <JobCard key={job.id} job={job} isSaved={savedIds.has(job.id)} />
                ))}
              </div>
              <Pagination
                page={data.pagination.page}
                totalPages={data.pagination.totalPages}
                onChange={(page) => setParam('page', String(page))}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
