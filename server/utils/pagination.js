/** Normalises ?page= and ?limit= query parameters. */
function parsePagination(query = {}, { defaultLimit = 12, maxLimit = 50 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  let limit = Number.parseInt(query.limit, 10) || defaultLimit;
  limit = Math.min(Math.max(1, limit), maxLimit);

  return { page, limit, offset: (page - 1) * limit };
}

/** Builds the pagination block returned with list endpoints. */
function buildMeta({ page, limit }, total) {
  const numericTotal = Number(total) || 0;
  const totalPages = Math.max(1, Math.ceil(numericTotal / limit));
  return {
    page,
    limit,
    total: numericTotal,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

module.exports = { parsePagination, buildMeta };
