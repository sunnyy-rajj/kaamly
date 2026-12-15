import { Link } from 'react-router-dom';
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Twitter } from 'lucide-react';

import Logo from './Logo.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>{t('misc.footerTagline')}</p>
          <p className="footer-contact">
            <MapPin size={16} /> Bengaluru, Karnataka
          </p>
          <p className="footer-contact">
            <Mail size={16} /> hello@kaamly.com
          </p>
          <p className="footer-contact">
            <Phone size={16} /> +91 98000 00000
          </p>
        </div>

        <div className="footer-column">
          <h4>KAAMLY</h4>
          <Link to="/about">{t('nav.about')}</Link>
          <Link to="/contact">{t('nav.contact')}</Link>
          <Link to="/jobs">{t('nav.findJobs')}</Link>
        </div>

        <div className="footer-column">
          <h4>{t('nav.register')}</h4>
          <Link to="/register?role=worker">{t('home.joinWorker')}</Link>
          <Link to="/register?role=employer">{t('home.joinEmployer')}</Link>
          <Link to="/login">{t('nav.login')}</Link>
        </div>

        <div className="footer-column">
          <h4>Legal</h4>
          <Link to="/privacy">{t('misc.privacyTitle')}</Link>
          <Link to="/terms">{t('misc.termsTitle')}</Link>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© {new Date().getFullYear()} KAAMLY. {t('misc.footerRights')}</p>
        <div className="footer-social">
          <a href="https://twitter.com" aria-label="Twitter" target="_blank" rel="noreferrer">
            <Twitter size={18} />
          </a>
          <a href="https://facebook.com" aria-label="Facebook" target="_blank" rel="noreferrer">
            <Facebook size={18} />
          </a>
          <a href="https://instagram.com" aria-label="Instagram" target="_blank" rel="noreferrer">
            <Instagram size={18} />
          </a>
          <a href="https://linkedin.com" aria-label="LinkedIn" target="_blank" rel="noreferrer">
            <Linkedin size={18} />
          </a>
        </div>
      </div>
    </footer>
  );
}
