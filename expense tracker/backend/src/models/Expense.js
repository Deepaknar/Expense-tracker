import mongoose from 'mongoose';

const ExpenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['expense', 'income'],
      default: 'expense',
      index: true
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    merchant: {
      type: String,
      required: true,
      trim: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true
    },
    date: {
      type: Date,
      required: true,
      index: true
    },
    note: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

ExpenseSchema.index({ user: 1, date: -1 });
ExpenseSchema.index({ user: 1, category: 1, date: -1 });
ExpenseSchema.index({ type: 1, date: -1 });

export const Expense = mongoose.model('Expense', ExpenseSchema);
