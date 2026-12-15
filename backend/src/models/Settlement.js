const mongoose = require('mongoose');

// A payment between two group members that pays down what one owes the other.
const settlementSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Amount must be positive'],
      validate: { validator: Number.isInteger, message: 'Amount must be whole cents' },
    },
    currency: { type: String, required: true, uppercase: true },
    method: { type: String, trim: true, maxlength: 40 },
    date: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    voidedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

settlementSchema.index({ group: 1, voidedAt: 1, date: -1 });

module.exports = mongoose.model('Settlement', settlementSchema);
