import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: [true, 'Group ID is required.'],
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner ID is required.'],
      index: true,
    },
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
      type: String,
      required: [true, 'paidBy member name is required.'],
      trim: true,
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
        if (ret.group) ret.group = ret.group.toString();
        if (ret.owner) ret.owner = ret.owner.toString();
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
