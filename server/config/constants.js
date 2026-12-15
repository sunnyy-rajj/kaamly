/**
 * Shared domain constants.
 * `icon` values map to Lucide React icon names used by the client.
 */

const JOB_CATEGORIES = [
  { slug: 'construction', name: 'Construction Workers', icon: 'HardHat' },
  { slug: 'electrician', name: 'Electricians', icon: 'Zap' },
  { slug: 'plumber', name: 'Plumbers', icon: 'Wrench' },
  { slug: 'painter', name: 'Painters', icon: 'Paintbrush' },
  { slug: 'carpenter', name: 'Carpenters', icon: 'Hammer' },
  { slug: 'cleaner', name: 'Cleaners', icon: 'Sparkles' },
  { slug: 'agriculture', name: 'Agricultural Workers', icon: 'Sprout' },
  { slug: 'delivery', name: 'Delivery Workers', icon: 'Bike' },
  { slug: 'driver', name: 'Drivers', icon: 'Truck' },
  { slug: 'security', name: 'Security Guards', icon: 'ShieldCheck' },
  { slug: 'hotel', name: 'Hotel and Restaurant Workers', icon: 'UtensilsCrossed' },
  { slug: 'factory', name: 'Factory Workers', icon: 'Factory' },
  { slug: 'gardener', name: 'Gardeners', icon: 'TreePine' },
  { slug: 'other', name: 'Other Daily-Wage Jobs', icon: 'Briefcase' },
];

const CATEGORY_NAMES = JOB_CATEGORIES.map((category) => category.name);

const SALARY_PERIODS = ['daily', 'weekly', 'monthly', 'fixed'];

const ROLES = ['worker', 'employer', 'admin'];

const JOB_STATUSES = ['open', 'closed', 'completed'];

const APPLICATION_STATUSES = ['pending', 'accepted', 'rejected', 'withdrawn'];

const VERIFICATION_STATUSES = ['unverified', 'pending', 'verified', 'rejected'];

const REPORT_STATUSES = ['pending', 'resolved', 'dismissed'];

const isCategory = (value) => CATEGORY_NAMES.includes(value);

module.exports = {
  JOB_CATEGORIES,
  CATEGORY_NAMES,
  SALARY_PERIODS,
  ROLES,
  JOB_STATUSES,
  APPLICATION_STATUSES,
  VERIFICATION_STATUSES,
  REPORT_STATUSES,
  isCategory,
};
