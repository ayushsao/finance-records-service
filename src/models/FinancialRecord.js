const mongoose = require('mongoose');

// types of financial records
const RECORD_TYPES = ['income', 'expense'];

// schema for financial records
let financialRecordSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true,
    min: 0.01
  },
  type: {
    type: String,
    enum: RECORD_TYPES,
    required: true
  },
  category: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  date: {
    type: Date,
    required: true
  },
  notes: {
    type: String,
    default: '',
    maxlength: 500
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

/*
 * Database Indexes for Performance
 * These indexes optimize common query patterns used in the application.
 * - date + type: for filtered listings and dashboard aggregations
 * - category: for category-based filtering
 * - ownerId: for user-specific queries (if needed in future)
 */
financialRecordSchema.index({ date: -1, type: 1 });
financialRecordSchema.index({ category: 1 });
financialRecordSchema.index({ ownerId: 1, date: -1 });

let FinancialRecord = mongoose.model('FinancialRecord', financialRecordSchema);

module.exports = { FinancialRecord, RECORD_TYPES };
