/**
 * Demo data for KAAMLY.
 *
 * Run `npm run seed` to load it, or `npm run db:reset` to wipe and reload.
 * The server also calls seedDatabase() on start when the database is empty.
 */
const { db, driver, transaction } = require('./connection');
const { hashPasswordSync } = require('../utils/password');

const DAY = 24 * 60 * 60 * 1000;

const isoDaysAgo = (days) => new Date(Date.now() - days * DAY).toISOString();
const isoMinutesAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000).toISOString();
const dateInDays = (days) => new Date(Date.now() + days * DAY).toISOString().slice(0, 10);

const SKILLS = [
  ['Masonry', 'construction'],
  ['Concrete Work', 'construction'],
  ['Steel Fixing', 'construction'],
  ['Scaffolding', 'construction'],
  ['Site Helper', 'construction'],
  ['Tile Work', 'construction'],
  ['House Wiring', 'electrician'],
  ['Switchboard Repair', 'electrician'],
  ['AC Installation', 'electrician'],
  ['Motor Repair', 'electrician'],
  ['Solar Panel Wiring', 'electrician'],
  ['Pipe Fitting', 'plumber'],
  ['Leak Repair', 'plumber'],
  ['Bathroom Fitting', 'plumber'],
  ['Water Tank Installation', 'plumber'],
  ['Wall Painting', 'painter'],
  ['Putty Work', 'painter'],
  ['Spray Painting', 'painter'],
  ['Wood Polish', 'painter'],
  ['Furniture Making', 'carpenter'],
  ['Door Fitting', 'carpenter'],
  ['Modular Kitchen', 'carpenter'],
  ['Wood Polishing', 'carpenter'],
  ['House Cleaning', 'cleaner'],
  ['Office Cleaning', 'cleaner'],
  ['Deep Cleaning', 'cleaner'],
  ['Sanitisation', 'cleaner'],
  ['Sowing', 'agriculture'],
  ['Harvesting', 'agriculture'],
  ['Irrigation', 'agriculture'],
  ['Pesticide Spraying', 'agriculture'],
  ['Two-Wheeler Delivery', 'delivery'],
  ['Package Handling', 'delivery'],
  ['Route Knowledge', 'delivery'],
  ['E-commerce Delivery', 'delivery'],
  ['LMV Driving', 'driver'],
  ['HMV Driving', 'driver'],
  ['Auto Driving', 'driver'],
  ['Delivery Van Driving', 'driver'],
  ['Gate Security', 'security'],
  ['Night Shift Security', 'security'],
  ['CCTV Monitoring', 'security'],
  ['Fire Safety', 'security'],
  ['Cooking', 'hotel'],
  ['Waiter Service', 'hotel'],
  ['Kitchen Helper', 'hotel'],
  ['Housekeeping', 'hotel'],
  ['Machine Operation', 'factory'],
  ['Packing', 'factory'],
  ['Quality Check', 'factory'],
  ['Assembly Line', 'factory'],
  ['Lawn Care', 'gardener'],
  ['Plant Pruning', 'gardener'],
  ['Landscaping', 'gardener'],
  ['Nursery Work', 'gardener'],
  ['Loading and Unloading', 'other'],
  ['General Helper', 'other'],
  ['Sales Assistant', 'other'],
];

const USERS = [
  // Demo admin (never created through public registration)
  {
    email: 'admin@kaamly.com',
    password: 'Admin@123',
    role: 'admin',
    fullName: 'KAAMLY Admin',
    phone: '9000000001',
    daysAgo: 90,
  },
  // Demo worker
  {
    email: 'worker@kaamly.com',
    password: 'Worker@123',
    role: 'worker',
    fullName: 'Ramesh Kumar',
    phone: '9845012345',
    daysAgo: 45,
    worker: {
      age: 32,
      city: 'Bengaluru',
      area: 'Whitefield',
      pincode: '560066',
      preferredArea: 'Whitefield',
      bio: 'Mason with 6 years of site experience. I can handle brick work, concrete mixing and finishing. Available for daily and weekly work.',
      experienceYears: 6,
      expectedSalary: 900,
      salaryPeriod: 'daily',
      skills: ['Masonry', 'Concrete Work', 'Site Helper', 'Tile Work', 'Carpentry'],
    },
  },
  {
    email: 'lakshmi@kaamly.com',
    password: 'Worker@123',
    role: 'worker',
    fullName: 'Lakshmi Devi',
    phone: '9845098765',
    daysAgo: 40,
    worker: {
      age: 29,
      city: 'Bengaluru',
      area: 'HSR Layout',
      pincode: '560102',
      preferredArea: 'HSR Layout',
      bio: 'Housekeeping and deep cleaning specialist. I have worked in apartments, offices and villas across South Bengaluru.',
      experienceYears: 4,
      expectedSalary: 750,
      salaryPeriod: 'daily',
      skills: ['House Cleaning', 'Deep Cleaning', 'Office Cleaning', 'Sanitisation'],
    },
  },
  {
    email: 'suresh@kaamly.com',
    password: 'Worker@123',
    role: 'worker',
    fullName: 'Suresh Patil',
    phone: '9986123456',
    daysAgo: 35,
    worker: {
      age: 36,
      city: 'Bengaluru',
      area: 'Koramangala',
      pincode: '560034',
      preferredArea: 'Koramangala',
      bio: 'Licensed electrician handling house wiring, switchboards, AC installation and motor repairs. Own tools and bike.',
      experienceYears: 9,
      expectedSalary: 1200,
      salaryPeriod: 'daily',
      skills: ['House Wiring', 'Switchboard Repair', 'AC Installation', 'Motor Repair'],
    },
  },
  {
    email: 'anita@kaamly.com',
    password: 'Worker@123',
    role: 'worker',
    fullName: 'Anita Sharma',
    phone: '9741234567',
    daysAgo: 22,
    worker: {
      age: 26,
      city: 'Mysuru',
      area: 'Vijayanagar',
      pincode: '570017',
      preferredArea: 'Vijayanagar',
      bio: 'Restaurant service staff with experience in busy family restaurants. Comfortable with South and North Indian service.',
      experienceYears: 3,
      expectedSalary: 700,
      salaryPeriod: 'daily',
      skills: ['Waiter Service', 'Kitchen Helper', 'Housekeeping'],
    },
  },
  {
    email: 'imran@kaamly.com',
    password: 'Worker@123',
    role: 'worker',
    fullName: 'Imran Khan',
    phone: '9900112233',
    daysAgo: 18,
    worker: {
      age: 34,
      city: 'Bengaluru',
      area: 'Yelahanka',
      pincode: '560064',
      preferredArea: 'Yelahanka',
      bio: 'Experienced LMV and delivery van driver. Clean record, 8 years of city driving experience.',
      experienceYears: 8,
      expectedSalary: 1100,
      salaryPeriod: 'daily',
      skills: ['LMV Driving', 'Delivery Van Driving', 'Route Knowledge'],
    },
  },
  // Employers
  {
    email: 'employer@kaamly.com',
    password: 'Employer@123',
    role: 'employer',
    fullName: 'Vikram Rao',
    phone: '9801234567',
    daysAgo: 60,
    employer: {
      businessName: 'Sai Constructions',
      contactNumber: '9801234567',
      address: 'No. 42, Hope Farm Junction, Whitefield Main Road',
      city: 'Bengaluru',
      area: 'Whitefield',
      pincode: '560066',
      description:
        'Residential and commercial construction contractor working across East Bengaluru for over 12 years. We hire masons, painters, electricians and helpers for daily and contract work.',
      verificationStatus: 'verified',
      verifiedDaysAgo: 55,
    },
  },
  {
    email: 'hr@greenleaf.in',
    password: 'Employer@123',
    role: 'employer',
    fullName: 'Meera Nair',
    phone: '9802345678',
    daysAgo: 50,
    employer: {
      businessName: 'GreenLeaf Facility Services',
      contactNumber: '9802345678',
      address: '27, 19th Main Road, HSR Layout Sector 2',
      city: 'Bengaluru',
      area: 'HSR Layout',
      pincode: '560102',
      description:
        'Facility management company providing cleaning, security and maintenance staff to apartments, offices and villas.',
      verificationStatus: 'verified',
      verifiedDaysAgo: 45,
    },
  },
  {
    email: 'manager@urbanbite.in',
    password: 'Employer@123',
    role: 'employer',
    fullName: 'Rahul Shetty',
    phone: '9803456789',
    daysAgo: 30,
    employer: {
      businessName: 'Urban Bite Restaurant',
      contactNumber: '9803456789',
      address: '5th Block, 80 Feet Road, Koramangala',
      city: 'Bengaluru',
      area: 'Koramangala',
      pincode: '560034',
      description:
        'Multi-cuisine restaurant in Koramangala hiring service staff and kitchen helpers for daily shifts.',
      verificationStatus: 'pending',
    },
  },
  {
    email: 'logistics@speedway.in',
    password: 'Employer@123',
    role: 'employer',
    fullName: 'Arun Prasad',
    phone: '9804567890',
    daysAgo: 26,
    employer: {
      businessName: 'Speedway Logistics',
      contactNumber: '9804567890',
      address: 'Plot 14, Electronic City Phase 1',
      city: 'Bengaluru',
      area: 'Electronic City',
      pincode: '560100',
      description: 'Last-mile delivery and warehouse operations partner for e-commerce brands.',
      verificationStatus: 'unverified',
    },
  },
  {
    email: 'farms@kaamly.com',
    password: 'Employer@123',
    role: 'employer',
    fullName: 'Nandini Gowda',
    phone: '9805678901',
    daysAgo: 20,
    employer: {
      businessName: 'Nandini Farms',
      contactNumber: '9805678901',
      address: 'Hunsur Road, Near Ring Road',
      city: 'Mysuru',
      area: 'Hunsur Road',
      pincode: '570017',
      description: 'Family-run farm growing vegetables and flowers. We hire harvesting and irrigation workers every season.',
      verificationStatus: 'verified',
      verifiedDaysAgo: 16,
    },
  },
];

const JOBS = [
  {
    employer: 'employer@kaamly.com',
    title: 'Construction helpers for apartment project',
    description:
      'We need experienced construction helpers for a 4-floor apartment project in Whitefield. Work includes material shifting, concrete mixing and supporting masons. Food and tea provided on site. Payment every week.',
    category: 'Construction Workers',
    salaryAmount: 800,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'Whitefield',
    pincode: '560066',
    workersRequired: 6,
    duration: '3 weeks',
    joiningInDays: 2,
    status: 'open',
    skills: ['Masonry', 'Concrete Work', 'Site Helper'],
    daysAgo: 3,
  },
  {
    employer: 'employer@kaamly.com',
    title: 'Painters for apartment repainting',
    description:
      'Repainting of 8 flats in Whitefield. Putty work and two coats of emulsion paint. Paint and materials supplied by us. Bring your own brushes and rollers.',
    category: 'Painters',
    salaryAmount: 950,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'Whitefield',
    pincode: '560066',
    workersRequired: 2,
    duration: '10 days',
    joiningInDays: 4,
    status: 'open',
    skills: ['Wall Painting', 'Putty Work'],
    daysAgo: 2,
  },
  {
    employer: 'employer@kaamly.com',
    title: 'Electrician for new apartment block',
    description:
      'Wiring and switchboard installation for a new 12-flat building. Must know conduit piping, DB connection and testing. Safety gear provided.',
    category: 'Electricians',
    salaryAmount: 1200,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'Whitefield',
    pincode: '560066',
    workersRequired: 3,
    duration: '4 weeks',
    joiningInDays: 3,
    status: 'open',
    skills: ['House Wiring', 'Switchboard Repair'],
    daysAgo: 5,
  },
  {
    employer: 'employer@kaamly.com',
    title: 'Plumber for bathroom fitting work',
    description:
      'Bathroom fitting and pipeline work in two villas. Fixed payment for the full job, paid on completion. Experienced plumbers only.',
    category: 'Plumbers',
    salaryAmount: 9000,
    salaryPeriod: 'fixed',
    city: 'Bengaluru',
    area: 'Whitefield',
    pincode: '560066',
    workersRequired: 1,
    duration: '6 days',
    joiningInDays: 6,
    status: 'open',
    skills: ['Pipe Fitting', 'Bathroom Fitting', 'Leak Repair'],
    daysAgo: 1,
  },
  {
    employer: 'employer@kaamly.com',
    title: 'Gardener for villa garden maintenance',
    description:
      'Weekly garden maintenance for a villa community: lawn mowing, pruning and plant care. Work 3 days a week, payment per day.',
    category: 'Gardeners',
    salaryAmount: 850,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'Whitefield',
    pincode: '560066',
    workersRequired: 1,
    duration: 'Ongoing',
    joiningInDays: 5,
    status: 'open',
    skills: ['Lawn Care', 'Plant Pruning'],
    daysAgo: 7,
  },
  {
    employer: 'hr@greenleaf.in',
    title: 'Deep cleaning staff for apartment handover',
    description:
      'Deep cleaning of 20 newly built flats before handover. Includes floor scrubbing, window cleaning and bathroom sanitisation. Team transport provided from HSR Layout.',
    category: 'Cleaners',
    salaryAmount: 750,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'HSR Layout',
    pincode: '560102',
    workersRequired: 8,
    duration: '5 days',
    joiningInDays: 2,
    status: 'open',
    skills: ['Deep Cleaning', 'House Cleaning', 'Sanitisation'],
    daysAgo: 4,
  },
  {
    employer: 'hr@greenleaf.in',
    title: 'Office cleaning supervisor',
    description:
      'Supervise a team of 6 cleaners at a corporate office in HSR Layout. Morning shift 6 AM to 2 PM. Must be able to manage attendance and quality checks.',
    category: 'Cleaners',
    salaryAmount: 18000,
    salaryPeriod: 'monthly',
    city: 'Bengaluru',
    area: 'HSR Layout',
    pincode: '560102',
    workersRequired: 1,
    duration: 'Long term',
    joiningInDays: 8,
    status: 'open',
    skills: ['Office Cleaning', 'Deep Cleaning'],
    daysAgo: 6,
  },
  {
    employer: 'hr@greenleaf.in',
    title: 'Night shift security guards',
    description:
      'Night shift security for a gated community in HSR Layout. 8 PM to 8 AM, two guards per shift. Uniform provided. Police verification required.',
    category: 'Security Guards',
    salaryAmount: 1000,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'HSR Layout',
    pincode: '560102',
    workersRequired: 4,
    duration: 'Long term',
    joiningInDays: 5,
    status: 'open',
    skills: ['Night Shift Security', 'Gate Security'],
    daysAgo: 9,
  },
  {
    employer: 'manager@urbanbite.in',
    title: 'Waiters for weekend dinner rush',
    description:
      'Experienced waiters needed for Friday to Sunday dinner service. 5 PM to 11 PM. Meals included. Kannada or Hindi preferred, basic English helpful.',
    category: 'Hotel and Restaurant Workers',
    salaryAmount: 750,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'Koramangala',
    pincode: '560034',
    workersRequired: 3,
    duration: 'Weekends',
    joiningInDays: 3,
    status: 'open',
    skills: ['Waiter Service'],
    daysAgo: 2,
  },
  {
    employer: 'manager@urbanbite.in',
    title: 'Kitchen helpers for restaurant',
    description:
      'Kitchen helpers for vegetable cutting, basic prep and cleaning. Morning shift. Experience in a commercial kitchen preferred but training provided.',
    category: 'Hotel and Restaurant Workers',
    salaryAmount: 650,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'Koramangala',
    pincode: '560034',
    workersRequired: 2,
    duration: 'Ongoing',
    joiningInDays: 1,
    status: 'open',
    skills: ['Kitchen Helper', 'Cooking'],
    daysAgo: 1,
  },
  {
    employer: 'manager@urbanbite.in',
    title: 'Carpenter for modular kitchen fitting',
    description:
      'Modular kitchen fitting at our new outlet. Fixed contract for 4 days of work. Need own basic tools; hardware and boards supplied.',
    category: 'Carpenters',
    salaryAmount: 8000,
    salaryPeriod: 'fixed',
    city: 'Bengaluru',
    area: 'Koramangala',
    pincode: '560034',
    workersRequired: 1,
    duration: '4 days',
    joiningInDays: 10,
    status: 'completed',
    skills: ['Modular Kitchen', 'Furniture Making'],
    daysAgo: 20,
  },
  {
    employer: 'logistics@speedway.in',
    title: 'Delivery partners with own two-wheeler',
    description:
      'Delivery partners for e-commerce packages in South Bengaluru. Own bike and driving licence required. Fuel allowance extra. Weekly payout.',
    category: 'Delivery Workers',
    salaryAmount: 900,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'Electronic City',
    pincode: '560100',
    workersRequired: 10,
    duration: 'Ongoing',
    joiningInDays: 2,
    status: 'open',
    skills: ['Two-Wheeler Delivery', 'E-commerce Delivery', 'Route Knowledge'],
    daysAgo: 3,
  },
  {
    employer: 'logistics@speedway.in',
    title: 'LMV driver for city deliveries',
    description:
      'LMV driver for warehouse to shop deliveries around Electronic City and Hosur Road. Valid LMV licence and 3 years experience required.',
    category: 'Drivers',
    salaryAmount: 1100,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'Electronic City',
    pincode: '560100',
    workersRequired: 2,
    duration: 'Long term',
    joiningInDays: 4,
    status: 'open',
    skills: ['LMV Driving', 'Route Knowledge'],
    daysAgo: 8,
  },
  {
    employer: 'logistics@speedway.in',
    title: 'Factory packing helpers',
    description:
      'Packing and labelling work in our warehouse. Standing job, 9 hour shift with 1 hour break. Weekly payment every Friday.',
    category: 'Factory Workers',
    salaryAmount: 700,
    salaryPeriod: 'daily',
    city: 'Bengaluru',
    area: 'Electronic City',
    pincode: '560100',
    workersRequired: 12,
    duration: '2 weeks',
    joiningInDays: 0,
    status: 'completed',
    skills: ['Packing', 'Quality Check'],
    daysAgo: 18,
  },
  {
    employer: 'farms@kaamly.com',
    title: 'Agricultural workers for harvest season',
    description:
      'Harvesting help needed for our vegetable farm near Hunsur Road. Morning to evening work with lunch provided. Local transport arranged from Mysuru city.',
    category: 'Agricultural Workers',
    salaryAmount: 600,
    salaryPeriod: 'daily',
    city: 'Mysuru',
    area: 'Hunsur Road',
    pincode: '570017',
    workersRequired: 8,
    duration: '12 days',
    joiningInDays: 3,
    status: 'open',
    skills: ['Harvesting', 'Irrigation'],
    daysAgo: 4,
  },
  {
    employer: 'farms@kaamly.com',
    title: 'Nursery helper for plant care',
    description:
      'Helper for our plant nursery: watering, potting and arranging saplings. Light work, suitable for beginners. Payment per day.',
    category: 'Gardeners',
    salaryAmount: 550,
    salaryPeriod: 'daily',
    city: 'Mysuru',
    area: 'Hunsur Road',
    pincode: '570017',
    workersRequired: 2,
    duration: 'Ongoing',
    joiningInDays: 2,
    status: 'open',
    skills: ['Nursery Work', 'Plant Pruning'],
    daysAgo: 6,
  },
];

const APPLICATIONS = [
  { worker: 'worker@kaamly.com', job: 'Construction helpers for apartment project', status: 'accepted', note: 'I have worked on similar apartment projects in Whitefield for 3 years.', daysAgo: 3 },
  { worker: 'worker@kaamly.com', job: 'Painters for apartment repainting', status: 'pending', note: 'I can do putty and painting work. Available from tomorrow.', daysAgo: 2 },
  { worker: 'worker@kaamly.com', job: 'Gardener for villa garden maintenance', status: 'rejected', note: 'Happy to help with garden work on weekends.', daysAgo: 6 },
  { worker: 'worker@kaamly.com', job: 'Carpenter for modular kitchen fitting', status: 'accepted', note: 'I have done modular kitchen fitting before.', daysAgo: 19 },
  { worker: 'lakshmi@kaamly.com', job: 'Deep cleaning staff for apartment handover', status: 'accepted', note: 'I have a team of 3 and can start immediately.', daysAgo: 4 },
  { worker: 'lakshmi@kaamly.com', job: 'Office cleaning supervisor', status: 'pending', note: 'I have supervised cleaning teams for 2 years.', daysAgo: 5 },
  { worker: 'lakshmi@kaamly.com', job: 'Factory packing helpers', status: 'accepted', note: 'Available for the full two weeks.', daysAgo: 17 },
  { worker: 'suresh@kaamly.com', job: 'Electrician for new apartment block', status: 'accepted', note: 'Licensed electrician, can start on Monday with my own tools.', daysAgo: 5 },
  { worker: 'suresh@kaamly.com', job: 'Construction helpers for apartment project', status: 'pending', note: 'Available for electrical and helper work.', daysAgo: 2 },
  { worker: 'anita@kaamly.com', job: 'Waiters for weekend dinner rush', status: 'accepted', note: 'I have 3 years of restaurant service experience.', daysAgo: 2 },
  { worker: 'anita@kaamly.com', job: 'Kitchen helpers for restaurant', status: 'pending', note: 'Comfortable with prep work and cleaning.', daysAgo: 1 },
  { worker: 'imran@kaamly.com', job: 'LMV driver for city deliveries', status: 'accepted', note: '8 years of city driving, clean record.', daysAgo: 7 },
  { worker: 'imran@kaamly.com', job: 'Delivery partners with own two-wheeler', status: 'pending', note: 'I have a bike and smartphone for deliveries.', daysAgo: 3 },
  { worker: 'imran@kaamly.com', job: 'Factory packing helpers', status: 'rejected', note: 'Available for warehouse work.', daysAgo: 16 },
];

const SAVED_JOBS = [
  { worker: 'worker@kaamly.com', job: 'Electrician for new apartment block', daysAgo: 4 },
  { worker: 'worker@kaamly.com', job: 'Plumber for bathroom fitting work', daysAgo: 1 },
  { worker: 'lakshmi@kaamly.com', job: 'Night shift security guards', daysAgo: 2 },
  { worker: 'suresh@kaamly.com', job: 'Plumber for bathroom fitting work', daysAgo: 1 },
];

const REVIEWS = [
  {
    job: 'Carpenter for modular kitchen fitting',
    reviewer: 'worker@kaamly.com',
    reviewee: 'manager@urbanbite.in',
    rating: 4,
    comment: 'Payment was on time and the manager explained the work clearly.',
    daysAgo: 15,
  },
  {
    job: 'Carpenter for modular kitchen fitting',
    reviewer: 'manager@urbanbite.in',
    reviewee: 'worker@kaamly.com',
    rating: 5,
    comment: 'Ramesh finished the kitchen fitting neatly and on schedule. Will hire again.',
    daysAgo: 14,
  },
  {
    job: 'Factory packing helpers',
    reviewer: 'lakshmi@kaamly.com',
    reviewee: 'logistics@speedway.in',
    rating: 4,
    comment: 'Good working conditions and the supervisor was helpful.',
    daysAgo: 10,
  },
  {
    job: 'Factory packing helpers',
    reviewer: 'logistics@speedway.in',
    reviewee: 'lakshmi@kaamly.com',
    rating: 5,
    comment: 'Lakshmi was punctual every day and kept the packing area clean.',
    daysAgo: 9,
  },
];

const CONVERSATIONS = [
  {
    job: 'Construction helpers for apartment project',
    worker: 'worker@kaamly.com',
    messages: [
      { sender: 'employer@kaamly.com', body: 'Hello Ramesh, your application was selected. Can you start work on Monday at 8 AM?', minutesAgo: 280 },
      { sender: 'worker@kaamly.com', body: 'Yes sir, I will be there at 8 AM. Should I bring my own tools?', minutesAgo: 250 },
      { sender: 'employer@kaamly.com', body: 'Please bring your trowel and safety shoes. Other materials are on site.', minutesAgo: 240 },
    ],
  },
  {
    job: 'Deep cleaning staff for apartment handover',
    worker: 'lakshmi@kaamly.com',
    messages: [
      { sender: 'hr@greenleaf.in', body: 'Hi Lakshmi, we need 8 people for deep cleaning from Friday. Can your team join?', minutesAgo: 120 },
      { sender: 'lakshmi@kaamly.com', body: 'Yes madam, we can join by 7 AM. Please share the address.', minutesAgo: 100 },
    ],
  },
];

const REPORTS = [
  {
    reporter: 'anita@kaamly.com',
    targetType: 'job',
    job: 'Delivery partners with own two-wheeler',
    reason: 'Fake job posting',
    details: 'They asked for a ₹500 deposit before giving the delivery bag.',
    status: 'pending',
    daysAgo: 2,
  },
  {
    reporter: 'suresh@kaamly.com',
    targetType: 'user',
    user: 'manager@urbanbite.in',
    reason: 'Fraudulent employer',
    details: 'Shift timings were changed after I applied and payment was delayed.',
    status: 'pending',
    daysAgo: 1,
  },
  {
    reporter: 'worker@kaamly.com',
    targetType: 'job',
    job: 'Kitchen helpers for restaurant',
    reason: 'Misleading salary',
    details: 'The salary shown is different from what the employer mentioned on call.',
    status: 'resolved',
    adminNote: 'Employer updated the salary details after our call.',
    daysAgo: 8,
  },
];

const NOTIFICATIONS = [
  { user: 'worker@kaamly.com', type: 'application_accepted', title: 'Application accepted', body: 'Sai Constructions accepted you for Construction helpers for apartment project.', link: '/worker/applications', isRead: 0, hoursAgo: 5 },
  { user: 'worker@kaamly.com', type: 'job_match', title: 'New job near you', body: 'Plumber for bathroom fitting work in Whitefield', link: '/jobs/4', isRead: 0, hoursAgo: 20 },
  { user: 'employer@kaamly.com', type: 'application_received', title: 'New application received', body: 'Suresh Patil applied for Construction helpers for apartment project', link: '/employer/jobs', isRead: 0, hoursAgo: 8 },
  { user: 'employer@kaamly.com', type: 'message', title: 'New message', body: 'Ramesh Kumar: Yes sir, I will be there at 8 AM.', link: '/employer/messages', isRead: 1, hoursAgo: 26 },
  { user: 'admin@kaamly.com', type: 'report_created', title: 'New report submitted', body: 'Anita Sharma reported a job', link: '/admin/reports', isRead: 0, hoursAgo: 30 },
];

async function tableCount(table) {
  const row = await db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get();
  return Number(row.total) || 0;
}

async function clearDatabase() {
  const tables = [
    'messages',
    'conversations',
    'reviews',
    'reports',
    'saved_jobs',
    'notifications',
    'applications',
    'job_skills',
    'jobs',
    'worker_skills',
    'skills',
    'worker_profiles',
    'employer_profiles',
    'contact_messages',
    'activity_logs',
    'users',
  ];

  if (driver === 'pg') {
    await db.exec(`TRUNCATE TABLE ${tables.join(', ')} RESTART IDENTITY CASCADE`);
    return;
  }

  for (const table of tables) {
    await db.prepare(`DELETE FROM ${table}`).run();
  }
  await db.prepare(
    "DELETE FROM sqlite_sequence WHERE name IN ('users','jobs','applications','messages','conversations','reviews','reports','notifications','saved_jobs','worker_profiles','employer_profiles','activity_logs','contact_messages','skills')"
  ).run();
}

async function seedDatabase({ force = false } = {}) {
  if ((await tableCount('users')) > 0 && !force) {
    return { seeded: false, reason: 'Database already contains data' };
  }

  await transaction(async () => {
    if (force) await clearDatabase();

    // Skills
    const skillIds = new Map();
    const insertSkill = db.prepare('INSERT INTO skills (name, category) VALUES (?, ?)');
    for (const [name, category] of SKILLS) {
      const result = await insertSkill.run(name, category);
      skillIds.set(name, Number(result.lastInsertRowid));
    }

    // Users + profiles
    const userIds = new Map();
    const insertUser = db.prepare(
      `INSERT INTO users (email, password_hash, role, full_name, phone, language, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'en', 'active', ?, ?)`
    );

    for (const person of USERS) {
      const createdAt = isoDaysAgo(person.daysAgo);
      const result = await insertUser.run(
        person.email,
        hashPasswordSync(person.password),
        person.role,
        person.fullName,
        person.phone,
        createdAt,
        createdAt
      );
      const userId = Number(result.lastInsertRowid);
      userIds.set(person.email, userId);

      if (person.worker) {
        const worker = person.worker;
        const profileResult = await db
          .prepare(
            `INSERT INTO worker_profiles
               (user_id, age, city, area, pincode, preferred_area, bio, experience_years, expected_salary, salary_period, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            userId,
            worker.age,
            worker.city,
            worker.area,
            worker.pincode,
            worker.preferredArea,
            worker.bio,
            worker.experienceYears,
            worker.expectedSalary,
            worker.salaryPeriod,
            createdAt,
            createdAt
          );

        const workerProfileId = Number(profileResult.lastInsertRowid);
        const insertWorkerSkill = db.prepare(
          'INSERT INTO worker_skills (worker_id, skill_id) VALUES (?, ?)'
        );
        for (const skillName of worker.skills) {
          const skillId = skillIds.get(skillName);
          if (skillId) await insertWorkerSkill.run(workerProfileId, skillId);
        }
      }

      if (person.employer) {
        const employer = person.employer;
        await db.prepare(
          `INSERT INTO employer_profiles
             (user_id, business_name, contact_number, address, city, area, pincode, description,
              verification_status, verified_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          userId,
          employer.businessName,
          employer.contactNumber,
          employer.address,
          employer.city,
          employer.area,
          employer.pincode,
          employer.description,
          employer.verificationStatus,
          employer.verifiedDaysAgo ? isoDaysAgo(employer.verifiedDaysAgo) : null,
          createdAt,
          createdAt
        );
      }
    }

    // Jobs
    const jobIds = new Map();
    const titleToId = new Map();
    const insertJob = db.prepare(
      `INSERT INTO jobs
         (employer_id, title, description, category, salary_amount, salary_period,
          location_city, location_area, pincode, workers_required, duration, joining_date, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertJobSkill = db.prepare('INSERT INTO job_skills (job_id, skill_id) VALUES (?, ?)');

    for (const job of JOBS) {
      const createdAt = isoDaysAgo(job.daysAgo);
      const result = await insertJob.run(
        userIds.get(job.employer),
        job.title,
        job.description,
        job.category,
        job.salaryAmount,
        job.salaryPeriod,
        job.city,
        job.area,
        job.pincode,
        job.workersRequired,
        job.duration,
        dateInDays(job.joiningInDays),
        job.status,
        createdAt,
        createdAt
      );
      const jobId = Number(result.lastInsertRowid);
      jobIds.set(job.title, jobId);
      titleToId.set(job.title, jobId);

      for (const skillName of job.skills) {
        const skillId = skillIds.get(skillName);
        if (skillId) await insertJobSkill.run(jobId, skillId);
      }
    }

    // Applications
    const insertApplication = db.prepare(
      `INSERT INTO applications (job_id, worker_id, cover_note, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const application of APPLICATIONS) {
      const createdAt = isoDaysAgo(application.daysAgo);
      await insertApplication.run(
        jobIds.get(application.job),
        userIds.get(application.worker),
        application.note,
        application.status,
        createdAt,
        createdAt
      );
    }

    // Saved jobs
    const insertSaved = db.prepare(
      'INSERT INTO saved_jobs (worker_id, job_id, created_at) VALUES (?, ?, ?)'
    );
    for (const saved of SAVED_JOBS) {
      await insertSaved.run(userIds.get(saved.worker), jobIds.get(saved.job), isoDaysAgo(saved.daysAgo));
    }

    // Reviews
    const insertReview = db.prepare(
      `INSERT INTO reviews (job_id, reviewer_id, reviewee_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const review of REVIEWS) {
      await insertReview.run(
        jobIds.get(review.job),
        userIds.get(review.reviewer),
        userIds.get(review.reviewee),
        review.rating,
        review.comment,
        isoDaysAgo(review.daysAgo)
      );
    }

    // Conversations + messages
    const insertConversation = db.prepare(
      `INSERT INTO conversations (job_id, worker_id, employer_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`
    );
    const insertMessage = db.prepare(
      'INSERT INTO messages (conversation_id, sender_id, body, created_at, read_at) VALUES (?, ?, ?, ?, ?)'
    );
    for (const conversation of CONVERSATIONS) {
      const job = JOBS.find((item) => item.title === conversation.job);
      const employerId = userIds.get(job.employer);
      const workerId = userIds.get(conversation.worker);
      const lastMessageAt = isoMinutesAgo(conversation.messages[conversation.messages.length - 1].minutesAgo);

      const conversationResult = await insertConversation.run(
        jobIds.get(conversation.job),
        workerId,
        employerId,
        isoMinutesAgo(conversation.messages[0].minutesAgo + 10),
        lastMessageAt
      );
      const conversationId = Number(conversationResult.lastInsertRowid);

      for (const message of conversation.messages) {
        const senderId = userIds.get(message.sender);
        const createdAt = isoMinutesAgo(message.minutesAgo);
        await insertMessage.run(conversationId, senderId, message.body, createdAt, createdAt);
      }
    }

    // Reports
    const insertReport = db.prepare(
      `INSERT INTO reports (reporter_id, target_type, target_job_id, target_user_id, reason, details, status, admin_note, resolved_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const report of REPORTS) {
      const createdAt = isoDaysAgo(report.daysAgo);
      await insertReport.run(
        userIds.get(report.reporter),
        report.targetType,
        report.job ? jobIds.get(report.job) : null,
        report.user ? userIds.get(report.user) : null,
        report.reason,
        report.details,
        report.status,
        report.adminNote || null,
        report.status === 'resolved' ? isoDaysAgo(report.daysAgo - 1) : null,
        createdAt
      );
    }

    // Notifications
    const insertNotification = db.prepare(
      `INSERT INTO notifications (user_id, type, title, body, link, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const notification of NOTIFICATIONS) {
      await insertNotification.run(
        userIds.get(notification.user),
        notification.type,
        notification.title,
        notification.body,
        notification.link,
        notification.isRead,
        isoHoursAgo(notification.hoursAgo)
      );
    }

    // Activity feed
    const insertActivity = db.prepare(
      `INSERT INTO activity_logs (user_id, action, description, entity_type, entity_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const activities = [
      { user: 'worker@kaamly.com', action: 'application.created', description: 'Ramesh Kumar applied for Construction helpers for apartment project', entityType: 'application', daysAgo: 3 },
      { user: 'employer@kaamly.com', action: 'application.status_changed', description: 'Vikram Rao accepted Ramesh Kumar', entityType: 'application', daysAgo: 3 },
      { user: 'hr@greenleaf.in', action: 'job.created', description: 'Meera Nair posted Deep cleaning staff for apartment handover', entityType: 'job', daysAgo: 4 },
      { user: 'suresh@kaamly.com', action: 'user.registered', description: 'Suresh Patil registered as worker', entityType: 'user', daysAgo: 35 },
      { user: null, action: 'contact.message', description: 'A visitor sent a contact message', entityType: 'contact_message', daysAgo: 1 },
    ];
    for (const activity of activities) {
      await insertActivity.run(
        activity.user ? userIds.get(activity.user) : null,
        activity.action,
        activity.description,
        activity.entityType,
        null,
        isoDaysAgo(activity.daysAgo)
      );
    }
  });

  return { seeded: true };
}

function isoHoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

if (require.main === module) {
  const { initDatabase } = require('./index');
  (async () => {
    await initDatabase();
    const force = process.argv.includes('--force');
    const result = await seedDatabase({ force });

    if (result.seeded) {
      console.log('Demo data loaded successfully.');
      console.log('');
      console.log('  Demo accounts');
      console.log('  -------------');
      console.log('  Worker    worker@kaamly.com    / Worker@123');
      console.log('  Employer  employer@kaamly.com  / Employer@123');
      console.log('  Admin     admin@kaamly.com     / Admin@123');
    } else {
      console.log(`Skipped seeding: ${result.reason}. Use "npm run db:reset" to reload demo data.`);
    }
    process.exit(0);
  })().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { seedDatabase, clearDatabase };
