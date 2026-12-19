const Incident = require('../models/Incident');
const asyncHandler = require('../utils/asyncHandler');

const DAY_MS = 24 * 60 * 60 * 1000;
const TREND_DAYS = 14;
const MTTR_WINDOW_DAYS = 30;
const NOT_RESOLVED = { status: { $ne: 'resolved' } };

/** Accepts an IANA time zone such as "Asia/Kolkata"; falls back to UTC if it is missing or unknown. */
function safeTimeZone(tz) {
  if (!tz) return 'UTC';
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
}

/** The last TREND_DAYS calendar days in the given time zone, oldest first, as YYYY-MM-DD. */
function lastDays(now, tz) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  return Array.from({ length: TREND_DAYS }, (_, i) => fmt.format(new Date(now - (TREND_DAYS - 1 - i) * DAY_MS)));
}

const countBy = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));

// GET /api/stats/overview?tz=Asia/Kolkata
const overview = asyncHandler(async (req, res) => {
  const tz = safeTimeZone(req.query.tz);
  const now = Date.now();
  // One extra day so the oldest bucket is complete whatever the time zone offset.
  const trendStart = new Date(now - (TREND_DAYS + 1) * DAY_MS);
  const mttrStart = new Date(now - MTTR_WINDOW_DAYS * DAY_MS);
  const day = (field) => ({ $dateToString: { format: '%Y-%m-%d', date: `$${field}`, timezone: tz } });
  const durationMs = { $subtract: ['$resolvedAt', '$createdAt'] };

  // $facet runs every sub-pipeline over the same input and returns a single document.
  const [facets] = await Incident.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        openBySeverity: [{ $match: NOT_RESOLVED }, { $group: { _id: '$severity', count: { $sum: 1 } } }],
        unassignedOpen: [{ $match: { ...NOT_RESOLVED, assignee: null } }, { $count: 'count' }],
        mineOpen: [{ $match: { ...NOT_RESOLVED, assignee: req.user._id } }, { $count: 'count' }],
        mttrRecent: [
          { $match: { status: 'resolved', resolvedAt: { $gte: mttrStart } } },
          { $group: { _id: null, avgMs: { $avg: durationMs }, count: { $sum: 1 } } },
        ],
        mttrBySeverity: [
          { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
          { $group: { _id: '$severity', avgMs: { $avg: durationMs }, count: { $sum: 1 } } },
        ],
        reportedDaily: [
          { $match: { createdAt: { $gte: trendStart } } },
          { $group: { _id: day('createdAt'), count: { $sum: 1 } } },
        ],
        resolvedDaily: [
          { $match: { status: 'resolved', resolvedAt: { $gte: trendStart } } },
          { $group: { _id: day('resolvedAt'), count: { $sum: 1 } } },
        ],
        topServices: [
          { $match: NOT_RESOLVED },
          { $group: { _id: '$service', count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
          { $limit: 5 },
          { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
          { $project: { _id: 1, count: 1, name: { $ifNull: [{ $first: '$service.name' }, 'Deleted service'] } } },
        ],
      },
    },
  ]);

  // The latest timeline entries across all incidents.
  const recentActivity = await Incident.aggregate([
    { $unwind: '$timeline' },
    { $sort: { 'timeline.createdAt': -1 } },
    { $limit: 6 },
    { $lookup: { from: 'users', localField: 'timeline.author', foreignField: '_id', as: 'author' } },
    {
      $project: {
        _id: '$timeline._id',
        incidentId: '$_id',
        incidentTitle: '$title',
        type: '$timeline.type',
        message: '$timeline.message',
        createdAt: '$timeline.createdAt',
        authorName: { $ifNull: [{ $first: '$author.name' }, 'Deleted user'] },
      },
    },
  ]);

  const byStatus = countBy(facets.byStatus);
  const openBySeverity = countBy(facets.openBySeverity);
  const reported = countBy(facets.reportedDaily);
  const resolved = countBy(facets.resolvedDaily);
  const mttrBySeverity = Object.fromEntries(facets.mttrBySeverity.map((r) => [r._id, r]));

  res.json({
    success: true,
    data: {
      totals: {
        open: (byStatus.open || 0) + (byStatus.investigating || 0),
        investigating: byStatus.investigating || 0,
        resolved: byStatus.resolved || 0,
        openCritical: openBySeverity.P1 || 0,
        unassignedOpen: facets.unassignedOpen[0]?.count || 0,
        assignedToMe: facets.mineOpen[0]?.count || 0,
      },
      mttr: {
        windowDays: MTTR_WINDOW_DAYS,
        avgMs: facets.mttrRecent[0]?.avgMs ?? null,
        resolvedCount: facets.mttrRecent[0]?.count || 0,
        bySeverity: Incident.SEVERITIES.map((s) => ({
          severity: s,
          avgMs: mttrBySeverity[s]?.avgMs ?? null,
          count: mttrBySeverity[s]?.count || 0,
        })),
      },
      openBySeverity: Incident.SEVERITIES.map((s) => ({ severity: s, count: openBySeverity[s] || 0 })),
      trend: lastDays(now, tz).map((date) => ({ date, reported: reported[date] || 0, resolved: resolved[date] || 0 })),
      topServices: facets.topServices.map((s) => ({ serviceId: s._id, name: s.name, count: s.count })),
      recentActivity,
      timeZone: tz,
    },
  });
});

module.exports = { overview };
