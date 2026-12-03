import mongoose from 'mongoose';

const formulaSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    latex: { type: String, required: true },
    description: { type: String, default: '' },
  },
  { _id: false }
);

const cachedSummarySchema = new mongoose.Schema(
  {
    summary: { type: String, default: '' },
    keyConcepts: { type: [String], default: [] },
    formulas: { type: [formulaSchema], default: [] },
    updatedAt: { type: Date },
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  fileName: {
    type: String,
    required: true,
  },
  filePath: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    default: 0,
  },
  summaryCache: {
    exam: { type: cachedSummarySchema, default: undefined },
    beginner: { type: cachedSummarySchema, default: undefined },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Never send the server's file path to the browser (the server still reads doc.filePath internally).
documentSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.filePath;
    return ret;
  },
});

export default mongoose.model('Document', documentSchema);
