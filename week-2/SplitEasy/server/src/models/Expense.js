import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: [true, 'Expense description is required.'],
      trim: true,
      minlength: [1, 'Expense description cannot be empty.'],
      maxlength: [80, 'Description must be 80 characters or fewer.'],
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required.'],
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: 'Amount must be greater than 0.',
      },
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Person',
      required: [true, 'paidBy person ID is required.'],
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        if (ret.paidBy && typeof ret.paidBy === 'object' && ret.paidBy._id) {
          ret.paidByName = ret.paidBy.name;
          ret.paidBy = ret.paidBy._id.toString();
        } else if (ret.paidBy) {
          ret.paidBy = ret.paidBy.toString();
        }
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
