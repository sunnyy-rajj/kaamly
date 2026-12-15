const { db } = require('../database');
const asyncHandler = require('../utils/asyncHandler');
const { JOB_CATEGORIES } = require('../config/constants');
const { getPublicStats } = require('../services/statsService');

const getCategories = asyncHandler(async (req, res) => {
  const rows = await db
    .prepare("SELECT category, COUNT(*) AS total FROM jobs WHERE status = 'open' GROUP BY category")
    .all();
  const counts = new Map(rows.map((row) => [row.category, Number(row.total)]));

  res.json({
    success: true,
    data: {
      categories: JOB_CATEGORIES.map((category) => ({
        ...category,
        openJobs: counts.get(category.name) || 0,
      })),
    },
  });
});

const getSkills = asyncHandler(async (req, res) => {
  const rows = await db
    .prepare('SELECT id, name, category FROM skills ORDER BY category, name')
    .all();

  res.json({ success: true, data: { skills: rows } });
});

const getLocations = asyncHandler(async (req, res) => {
  const rows = await db
    .prepare(
      `SELECT location_city AS city, location_area AS area, COUNT(*) AS total
       FROM jobs
       WHERE location_city IS NOT NULL AND location_city != ''
       GROUP BY location_city, location_area
       ORDER BY total DESC`
    )
    .all();

  const cities = new Map();
  for (const row of rows) {
    if (!cities.has(row.city)) cities.set(row.city, new Set());
    if (row.area) cities.get(row.city).add(row.area);
  }

  res.json({
    success: true,
    data: {
      cities: [...cities.keys()],
      areasByCity: Object.fromEntries(
        [...cities.entries()].map(([city, areas]) => [city, [...areas]])
      ),
    },
  });
});

const getStats = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getPublicStats() });
});

module.exports = { getCategories, getSkills, getLocations, getStats };
