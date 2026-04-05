const express = require('express');
const { z } = require('zod');

const { FinancialRecord, RECORD_TYPES } = require('../models/FinancialRecord');
const { requireAuth, requireRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const cache = require('../utils/cache');

let router = express.Router();

// schema for creating record
let createRecordSchema = z.object({
  body: z.object({
    amount: z.coerce.number().positive(),
    type: z.enum(RECORD_TYPES),
    category: z.string().min(2).max(100),
    date: z.coerce.date(),
    notes: z.string().max(500).optional().default('')
  }),
  params: z.object({}),
  query: z.object({})
});

// schema for listing records
let listRecordSchema = z.object({
  body: z.object({}).optional().default({}),
  params: z.object({}),
  query: z.object({
    type: z.enum(RECORD_TYPES).optional(),
    category: z.string().min(1).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    skip: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
});

// schema for updating record
let recordUpdateSchema = z.object({
  body: z.object({
    amount: z.coerce.number().positive().optional(),
    type: z.enum(RECORD_TYPES).optional(),
    category: z.string().min(2).max(100).optional(),
    date: z.coerce.date().optional(),
    notes: z.string().max(500).optional()
  }).refine(function(val) {
    return Object.keys(val).length > 0;
  }, 'At least one field is required'),
  params: z.object({ id: z.string().min(1) }),
  query: z.object({})
});

// schema for id param
let idParamSchema = z.object({
  body: z.object({}).optional().default({}),
  params: z.object({ id: z.string().min(1) }),
  query: z.object({}).optional().default({})
});

// helper to invalidate dashboard cache when records change
function invalidateDashboardCache() {
  cache.delPattern('dashboard:*');
}

// POST /records - create new record (admin only)
router.post('/', requireAuth, requireRoles('admin'), validate(createRecordSchema), async function(req, res, next) {
  try {
    let recordData = {
      amount: req.body.amount,
      type: req.body.type,
      category: req.body.category.trim(),
      date: req.body.date,
      notes: req.body.notes || '',
      ownerId: req.user._id
    };

    let newRecord = await FinancialRecord.create(recordData);
    
    // invalidate dashboard cache since data changed
    invalidateDashboardCache();
    
    res.status(201).json(newRecord);
  } catch (err) {
    next(err);
  }
});

// GET /records - list records (admin and analyst)
router.get('/', requireAuth, requireRoles('admin', 'analyst'), validate(listRecordSchema), async function(req, res, next) {
  try {
    let { type, category, startDate, endDate, skip, limit } = req.query;

    // validate date range
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      return res.status(400).json({ message: 'startDate cannot be after endDate' });
    }

    // build filter object
    let filter = {};
    
    if (type) {
      filter.type = type;
    }
    
    if (category) {
      filter.category = { $regex: category, $options: 'i' };
    }
    
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        filter.date.$gte = startDate;
      }
      if (endDate) {
        filter.date.$lte = endDate;
      }
    }

    // get total count for pagination metadata
    let totalCount = await FinancialRecord.countDocuments(filter);

    let records = await FinancialRecord.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // return with pagination metadata
    res.status(200).json({
      data: records,
      pagination: {
        total: totalCount,
        skip: skip,
        limit: limit,
        hasMore: skip + records.length < totalCount
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /records/:id - get single record
router.get('/:id', requireAuth, requireRoles('admin', 'analyst'), validate(idParamSchema), async function(req, res, next) {
  try {
    let record = await FinancialRecord.findById(req.params.id).lean();
    if (!record) {
      return res.status(404).json({ message: 'Record not found' });
    }
    res.status(200).json(record);
  } catch (err) {
    next(err);
  }
});

// PUT /records/:id - update record (admin only)
router.put('/:id', requireAuth, requireRoles('admin'), validate(recordUpdateSchema), async function(req, res, next) {
  try {
    let record = await FinancialRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Record not found' });
    }

    // apply updates
    Object.assign(record, req.body);
    if (req.body.category) {
      record.category = req.body.category.trim();
    }

    await record.save();
    
    // invalidate dashboard cache
    invalidateDashboardCache();
    
    res.status(200).json(record);
  } catch (err) {
    next(err);
  }
});

// DELETE /records/:id - delete record (admin only)
router.delete('/:id', requireAuth, requireRoles('admin'), validate(idParamSchema), async function(req, res, next) {
  try {
    let deletedRecord = await FinancialRecord.findByIdAndDelete(req.params.id);
    if (!deletedRecord) {
      return res.status(404).json({ message: 'Record not found' });
    }
    
    // invalidate dashboard cache
    invalidateDashboardCache();
    
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
