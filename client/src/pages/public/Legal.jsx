import { useLocation } from 'react-router-dom';

import { useLanguage } from '../../context/LanguageContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';

const PRIVACY = [
  {
    title: 'Information we collect',
    body: 'When you create an account we store your name, email address, phone number and the profile details you add (location, skills, experience and salary expectation for workers; business details and logo for employers). Applying for a job also stores your cover note and application status.',
  },
  {
    title: 'How we use your information',
    body: 'Your details are used to match you with relevant jobs, show your profile to the workers or employers you interact with, and keep you informed through notifications. We never sell your personal data.',
  },
  {
    title: 'Passwords',
    body: 'Passwords are hashed with bcrypt before they are stored. Nobody at KAAMLY can read your password, including administrators.',
  },
  {
    title: 'Who can see your data',
    body: 'Employers can see the profiles of workers who apply to their jobs. Workers can see the public business profile of employers they apply to. Administrators can access platform records for moderation and support.',
  },
  {
    title: 'Your choices',
    body: 'You can edit your profile at any time and delete your account from your profile page. Deleting your account removes your profile, jobs, applications and messages.',
  },
];

const TERMS = [
  {
    title: 'Using KAAMLY',
    body: 'KAAMLY connects workers and employers for local work. You must be 16 years or older to create an account and must provide accurate information about yourself or your business.',
  },
  {
    title: 'Workers',
    body: 'Apply only to work you can perform. Keep your profile updated and communicate honestly with employers. Do not share one-time passwords or bank credentials with anyone.',
  },
  {
    title: 'Employers',
    body: 'Job posts must describe real work with honest pay, location and working conditions. Never ask workers for deposits, fees or documents before hiring. Fake or misleading posts are removed and repeat violations lead to account suspension.',
  },
  {
    title: 'Direct agreements',
    body: 'KAAMLY helps you find each other. The work terms, payment and safety arrangements are agreed directly between the worker and the employer.',
  },
  {
    title: 'Reports and moderation',
    body: 'Any user can report a job or account. Reports are reviewed by our administrators, who may verify, block or remove content that breaks these terms.',
  },
];

export default function Legal() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const isPrivacy = pathname === '/privacy';
  useDocumentTitle(isPrivacy ? t('misc.privacyTitle') : t('misc.termsTitle'));

  const sections = isPrivacy ? PRIVACY : TERMS;

  return (
    <div className="container section legal-page">
      <div className="page-heading">
        <h1>{isPrivacy ? t('misc.privacyTitle') : t('misc.termsTitle')}</h1>
        <p className="muted-text">Last updated: December 2026</p>
      </div>

      <div className="legal-body card">
        {sections.map((section, index) => (
          <section key={section.title}>
            <h2>
              {index + 1}. {section.title}
            </h2>
            <p>{section.body}</p>
          </section>
        ))}
        <p className="muted-text">
          Questions about this page? Write to hello@kaamly.com.
        </p>
      </div>
    </div>
  );
}
