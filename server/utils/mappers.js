/**
 * Row -> API shape mappers.
 * Keeping these in one place means every endpoint returns the same field names.
 */

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    fullName: row.full_name,
    phone: row.phone,
    avatarUrl: row.avatar_url,
    language: row.language,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapWorkerProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    age: row.age,
    city: row.city,
    area: row.area,
    pincode: row.pincode,
    preferredArea: row.preferred_area,
    bio: row.bio,
    experienceYears: row.experience_years,
    expectedSalary: row.expected_salary,
    salaryPeriod: row.salary_period,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapEmployerProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    businessName: row.business_name,
    contactNumber: row.contact_number,
    address: row.address,
    city: row.city,
    area: row.area,
    pincode: row.pincode,
    description: row.description,
    logoUrl: row.logo_url,
    verificationStatus: row.verification_status,
    verificationNote: row.verification_note,
    verifiedAt: row.verified_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSkill(row) {
  if (!row) return null;
  return { id: row.id, name: row.name, category: row.category };
}

/** Maps a job row joined with employer info; skills are attached separately. */
function mapJob(row, skills = []) {
  if (!row) return null;
  return {
    id: row.id,
    employerId: row.employer_id,
    title: row.title,
    description: row.description,
    category: row.category,
    salaryAmount: row.salary_amount,
    salaryPeriod: row.salary_period,
    city: row.location_city,
    area: row.location_area,
    pincode: row.pincode,
    workersRequired: row.workers_required,
    duration: row.duration,
    joiningDate: row.joining_date,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    employer: {
      id: row.employer_id,
      fullName: row.employer_name,
      businessName: row.business_name || row.employer_name,
      logoUrl: row.logo_url || null,
      city: row.employer_city || null,
      area: row.employer_area || null,
      verificationStatus: row.verification_status || 'unverified',
      isVerified: row.verification_status === 'verified',
      phone: row.employer_phone || null,
      rating: row.employer_rating != null ? Number(row.employer_rating) : null,
      reviewCount: row.employer_review_count != null ? Number(row.employer_review_count) : 0,
    },
    skills,
    applicantCount: row.applicant_count != null ? Number(row.applicant_count) : undefined,
    acceptedCount: row.accepted_count != null ? Number(row.accepted_count) : undefined,
    matchScore: row.match_score != null ? Number(row.match_score) : undefined,
  };
}

function mapApplication(row) {
  if (!row) return null;
  const application = {
    id: row.id,
    jobId: row.job_id,
    workerId: row.worker_id,
    coverNote: row.cover_note,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  if (row.job_title !== undefined) {
    application.job = {
      id: row.job_id,
      title: row.job_title,
      category: row.job_category,
      city: row.job_city,
      area: row.job_area,
      salaryAmount: row.job_salary_amount,
      salaryPeriod: row.job_salary_period,
      status: row.job_status,
      employerId: row.job_employer_id,
      businessName: row.business_name || null,
      locationCity: row.job_city,
      locationArea: row.job_area,
      verificationStatus: row.verification_status || 'unverified',
    };
  }

  if (row.worker_name !== undefined) {
    application.worker = {
      id: row.worker_id,
      fullName: row.worker_name,
      email: row.worker_email,
      phone: row.worker_phone,
      avatarUrl: row.worker_avatar || null,
      city: row.worker_city,
      area: row.worker_area,
      experienceYears: row.worker_experience,
      expectedSalary: row.worker_expected_salary,
      salaryPeriod: row.worker_salary_period,
      rating: row.worker_rating != null ? Number(row.worker_rating) : null,
      reviewCount: row.worker_review_count != null ? Number(row.worker_review_count) : 0,
    };
  }

  return application;
}

function mapNotification(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    body: row.body,
    link: row.link,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

function mapReport(row) {
  if (!row) return null;
  return {
    id: row.id,
    reporterId: row.reporter_id,
    reporterName: row.reporter_name || null,
    reporterRole: row.reporter_role || null,
    targetType: row.target_type,
    targetJobId: row.target_job_id,
    targetUserId: row.target_user_id,
    targetJobTitle: row.target_job_title || null,
    targetUserName: row.target_user_name || null,
    reason: row.reason,
    details: row.details,
    status: row.status,
    adminNote: row.admin_note,
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
  };
}

function mapReview(row) {
  if (!row) return null;
  return {
    id: row.id,
    jobId: row.job_id,
    jobTitle: row.job_title || null,
    reviewerId: row.reviewer_id,
    reviewerName: row.reviewer_name || null,
    revieweeId: row.reviewee_id,
    revieweeName: row.reviewee_name || null,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
  };
}

module.exports = {
  mapUser,
  mapWorkerProfile,
  mapEmployerProfile,
  mapSkill,
  mapJob,
  mapApplication,
  mapNotification,
  mapReport,
  mapReview,
};
