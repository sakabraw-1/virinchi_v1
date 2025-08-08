import mongoose, { Document, Schema } from 'mongoose';

export interface IReport extends Document {
  title: string;
  description: string;
  templateId: string;
  equipmentIds: mongoose.Types.ObjectId[];
  content: {
    sections: {
      sectionId: string;
      title: string;
      content: string;
      equipmentData?: any;
      charts?: any[];
      images?: string[];
    }[];
    metadata: Map<string, any>;
  };
  generatedContent: {
    aiGenerated: boolean;
    prompt?: string;
    confidence?: number;
    sources?: string[];
  };
  status: 'draft' | 'review' | 'approved' | 'published';
  version: number;
  tags: string[];
  exportFormats: {
    pdf?: {
      filePath: string;
      generatedAt: Date;
    };
    word?: {
      filePath: string;
      generatedAt: Date;
    };
    excel?: {
      filePath: string;
      generatedAt: Date;
    };
  };
  sharing: {
    isPublic: boolean;
    sharedWith: {
      userId: mongoose.Types.ObjectId;
      permission: 'view' | 'edit';
      sharedAt: Date;
    }[];
  };
  createdBy: mongoose.Types.ObjectId;
  updatedBy: mongoose.Types.ObjectId;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ReportSchema: Schema = new Schema({
  title: {
    type: String,
    required: [true, 'Report title is required'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  templateId: {
    type: String,
    required: [true, 'Template ID is required'],
    trim: true
  },
  equipmentIds: [{
    type: Schema.Types.ObjectId,
    ref: 'Equipment'
  }],
  content: {
    sections: [{
      sectionId: {
        type: String,
        required: true,
        trim: true
      },
      title: {
        type: String,
        required: true,
        trim: true
      },
      content: {
        type: String,
        required: true
      },
      equipmentData: Schema.Types.Mixed,
      charts: [Schema.Types.Mixed],
      images: [{ type: String, trim: true }]
    }],
    metadata: {
      type: Map,
      of: Schema.Types.Mixed
    }
  },
  generatedContent: {
    aiGenerated: {
      type: Boolean,
      default: false
    },
    prompt: {
      type: String,
      trim: true
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1
    },
    sources: [{ type: String, trim: true }]
  },
  status: {
    type: String,
    enum: ['draft', 'review', 'approved', 'published'],
    default: 'draft'
  },
  version: {
    type: Number,
    default: 1,
    min: 1
  },
  tags: [{ 
    type: String, 
    trim: true,
    lowercase: true 
  }],
  exportFormats: {
    pdf: {
      filePath: String,
      generatedAt: Date
    },
    word: {
      filePath: String,
      generatedAt: Date
    },
    excel: {
      filePath: String,
      generatedAt: Date
    }
  },
  sharing: {
    isPublic: {
      type: Boolean,
      default: false
    },
    sharedWith: [{
      userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      permission: {
        type: String,
        enum: ['view', 'edit'],
        default: 'view'
      },
      sharedAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  approvedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: Date
}, {
  timestamps: true
});

// Indexes for faster queries
ReportSchema.index({ createdBy: 1 });
ReportSchema.index({ status: 1 });
ReportSchema.index({ tags: 1 });
ReportSchema.index({ templateId: 1 });
ReportSchema.index({ title: 'text', description: 'text' });
ReportSchema.index({ createdAt: -1 });

// Compound index for user reports
ReportSchema.index({ 
  createdBy: 1, 
  status: 1, 
  createdAt: -1 
});

export default mongoose.model<IReport>('Report', ReportSchema);
