import mongoose from 'mongoose';

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Group name is required.'],
      trim: true,
      minlength: [1, 'Group name cannot be empty.'],
      maxlength: [60, 'Group name must be 60 characters or fewer.'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    members: {
      type: [String],
      required: true,
      validate: {
        validator(members) {
          if (!Array.isArray(members) || members.length < 2 || members.length > 6) {
            return false;
          }
          const seen = new Set();
          for (const raw of members) {
            if (typeof raw !== 'string') return false;
            const trimmed = raw.trim();
            if (!trimmed || trimmed.length > 35) return false;
            const key = trimmed.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
          }
          return true;
        },
        message: 'Group must have 2 to 6 unique non-empty member names.',
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        if (ret.owner && typeof ret.owner === 'object' && ret.owner._id) {
          ret.owner = ret.owner._id.toString();
        } else if (ret.owner) {
          ret.owner = ret.owner.toString();
        }
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Group = mongoose.model('Group', groupSchema);

export default Group;
