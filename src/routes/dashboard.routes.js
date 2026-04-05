const express = require('express');
const { z } = require('zod');

const { FinancialRecord } = require('../models/FinancialRecord');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const cache = require('../utils/cache');

let router = express.Router();

// cache TTL in seconds (5 minutes for dashboard data)
const CACHE_TTL = 300;

// schema for summary query params
let summarySchema = z.object({
  body: z.object({}).optional().default({}),
  params: z.object({}),
  query: z.object({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional()
  })
});

// generate cache key based on query params
function getCacheKey(startDate, endDate) {
  let start = startDate ? startDate.toISOString() : 'all';
  let end = endDate ? endDate.toISOString() : 'all';
  return 'dashboard:summary:' + start + ':' + end;
}

// GET /dashboard/summary - get financial summary
router.get('/summary', requireAuth, validate(summarySchema), async function(req, res, next) {
  try {
    let { startDate, endDate } = req.query;

    // validate date range
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      return res.status(400).json({ message: 'startDate cannot be after endDate' });
    }

    // check cache first
    let cacheKey = getCacheKey(startDate, endDate);
    let cachedResult = cache.get(cacheKey);
    
    if (cachedResult) {
      res.setHeader('X-Cache', 'HIT');
      return res.status(200).json(cachedResult);
    }
    
    res.setHeader('X-Cache', 'MISS');

    // build match filter for aggregation
    let matchFilter = {};
    if (startDate || endDate) {
      matchFilter.date = {};
      if (startDate) {
        matchFilter.date.$gte = new Date(startDate);
      }
      if (endDate) {
        matchFilter.date.$lte = new Date(endDate);
      }
    }

    // run all aggregations in parallel for better performance
    let [totalsResult, categoryTotals, recentActivity, monthlyTrends] = await Promise.all([
      // get total income and expenses
      FinancialRecord.aggregate([
        { $match: matchFilter },
        {
          $group: {
            _id: null,
            totalIncome: {
              $sum: {
                $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0]
              }
            },
            totalExpenses: {
              $sum: {
                $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0]
              }
            }
          }
        }
      ]),
      
      // get totals by category
      FinancialRecord.aggregate([
        { $match: matchFilter },
        {
          $group: {
            _id: '$category',
            total: { $sum: '$amount' }
          }
        },
        { $project: { _id: 0, category: '$_id', total: 1 } },
        { $sort: { total: -1 } }
      ]),
      
      // get recent activity (last 5 records)
      FinancialRecord.find(matchFilter)
        .sort({ date: -1, createdAt: -1 })
        .limit(5)
        .lean(),
      
      // get monthly trends
      FinancialRecord.aggregate([
        { $match: matchFilter },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' }
            },
            income: {
              $sum: {
                $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0]
              }
            },
            expense: {
              $sum: {
                $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0]
              }
            }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        {
          $project: {
            _id: 0,
            period: {
              $concat: [
                { $toString: '$_id.year' },
                '-',
                {
                  $cond: [
                    { $lt: ['$_id.month', 10] },
                    { $concat: ['0', { $toString: '$_id.month' }] },
                    { $toString: '$_id.month' }
                  ]
                }
              ]
            },
            income: 1,
            expense: 1
          }
        }
      ])
    ]);

    // prepare response
    let totals = totalsResult[0];
    let totalIncome = totals ? totals.totalIncome : 0;
    let totalExpenses = totals ? totals.totalExpenses : 0;
    let netBalance = totalIncome - totalExpenses;

    let result = {
      totalIncome: totalIncome,
      totalExpenses: totalExpenses,
      netBalance: netBalance,
      categoryTotals: categoryTotals,
      recentActivity: recentActivity,
      monthlyTrends: monthlyTrends
    };
    
    // store in cache
    cache.set(cacheKey, result, CACHE_TTL);

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

// endpoint to invalidate dashboard cache (admin only)
router.delete('/cache', requireAuth, function(req, res) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin only' });
  }
  
  cache.delPattern('dashboard:*');
  res.status(200).json({ message: 'Dashboard cache cleared' });
});

module.exports = router;
