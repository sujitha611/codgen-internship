import mongoose from 'mongoose';

const personSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Person name is required.'],
      trim: true,
      minlength: [1, 'Person name cannot be empty.'],
      maxlength: [35, 'Person name must be 35 characters or fewer.'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Enforce case-insensitive uniqueness on name at the database level.
personSchema.index(
  { name: 1 },
  {
    unique: true,
    collation: { locale: 'en', strength: 2 },
  }
);

const Person = mongoose.model('Person', personSchema);

export default Person;
