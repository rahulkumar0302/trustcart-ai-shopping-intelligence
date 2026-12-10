import mongoose from 'mongoose';

const securityLockSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    owner: {
      type: String,
      default: null,
    },
    acquiredAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    versionKey: false,
  }
);

export const SecurityLock = mongoose.model('SecurityLock', securityLockSchema);
