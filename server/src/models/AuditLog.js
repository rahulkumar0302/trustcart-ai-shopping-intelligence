import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    actorEmail: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    actorRole: {
      type: String,
      default: 'anonymous',
      trim: true,
      maxlength: 40,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    targetType: {
      type: String,
      default: '',
      trim: true,
      maxlength: 60,
    },
    targetId: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100,
    },
    userAgent: {
      type: String,
      default: '',
      trim: true,
      maxlength: 250,
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'info',
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ severity: 1, createdAt: -1 });

// Enforce append-only semantics on AuditLog records
const appendOnlyError = new Error('AuditLog entries are append-only and cannot be modified or deleted');
auditLogSchema.pre('save', function blockExistingDocUpdate(next) {
  if (!this.isNew) {
    return next(appendOnlyError);
  }
  return next();
});
auditLogSchema.pre('deleteOne', { document: true, query: false }, function blockDocumentDelete(next) {
  return next(appendOnlyError);
});
for (const hook of [
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'replaceOne',
  'findOneAndReplace',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
]) {
  auditLogSchema.pre(hook, function blockMutation() {
    throw appendOnlyError;
  });
}

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
