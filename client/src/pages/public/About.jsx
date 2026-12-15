import { BadgeCheck, HeartHandshake, MapPin, Target, Users } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';

export default function About() {
  const { t } = useLanguage();
  useDocumentTitle(t('nav.about'));

  const values = [
    {
      icon: MapPin,
      title: 'Built for local work',
      text: 'Most daily-wage jobs are within a few kilometres. KAAMLY puts location first so people work near home.',
    },
    {
      icon: BadgeCheck,
      title: 'Trust through verification',
      text: 'Employers can request verification. Businesses reviewed by our team show a verified badge on every job.',
    },
    {
      icon: HeartHandshake,
      title: 'Fair and simple',
      text: 'No agency commission, no hidden charges. Workers and employers talk directly and agree on the terms.',
    },
    {
      icon: Users,
      title: 'Made for everyone',
      text: 'Large buttons, simple forms and English, Hindi and Kannada support so everyone can use it with confidence.',
    },
  ];

  return (
    <div className="container section">
      <div className="page-heading">
        <h1>{t('misc.aboutTitle')}</h1>
        <p className="lead">{t('misc.aboutLead')}</p>
      </div>

      <div className="about-grid">
        <div className="card about-story">
          <h2>Our mission</h2>
          <p>
            India hires hundreds of thousands of masons, painters, electricians, cleaners, cooks and drivers
            every single day. Most of it still happens through phone calls, middlemen and word of mouth.
          </p>
          <p>
            KAAMLY brings that work online in the simplest possible way: a worker creates a profile once,
            sees the jobs near them with a clear match score, and applies with one tap. An employer posts
            a job in two minutes and receives applications from people who can actually do the work.
          </p>
          <p>
            Everything is free, works on any phone, and supports English, Hindi and Kannada.
          </p>
          <Button to="/jobs" icon={Target}>
            {t('home.findJob')}
          </Button>
        </div>

        <div className="about-values">
          {values.map((value) => (
            <div key={value.title} className="reason-card">
              <span className="reason-icon">
                <value.icon size={22} />
              </span>
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card how-we-help">
        <h2>How KAAMLY helps both sides</h2>
        <div className="two-column">
          <div>
            <h3>For workers</h3>
            <ul className="check-list">
              <li>Find daily, weekly and contract work near your area</li>
              <li>See a match percentage based on your skills and salary expectation</li>
              <li>Track every application — pending, accepted or rejected</li>
              <li>Chat securely with employers who shortlisted you</li>
              <li>Rate employers after the work is completed</li>
            </ul>
          </div>
          <div>
            <h3>For employers</h3>
            <ul className="check-list">
              <li>Post a job with skills, pay and number of workers needed</li>
              <li>Review applicants with their skills, experience and ratings</li>
              <li>Accept or reject applications with a single click</li>
              <li>Message workers directly to confirm the details</li>
              <li>Build a verified business profile that workers trust</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
