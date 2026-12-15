const mongoose = require('mongoose');

// One shared cost in a group's ledger. Amounts are integer minor units (cents);
// `participants[].owed` always sums to `amount`. Corrections void and re-enter.
const expenseSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 140 },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Amount must be positive'],
      validate: { validator: Number.isInteger, message: 'Amount must be whole cents' },
    },
    currency: { type: String, required: true, uppercase: true },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    splitType: { type: String, enum: ['equal', 'exact'], default: 'equal' },
    participants: [
      {
        _id: false,
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        owed: { type: Number, required: true, min: 0 },
      },
    ],
    category: { type: String, trim: true, maxlength: 40 },
    date: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    voidedAt: { type: Date, default: null },
    voidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

expenseSchema.index({ group: 1, voidedAt: 1, date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
