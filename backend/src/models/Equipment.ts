import mongoose, { Document, Schema } from 'mongoose';

export interface IEquipment extends Document {
  name: string;
  category: string;
  subcategory: string;
  manufacturer: string;
  modelNumber: string;
  description: string;
  specifications: {
    dimensions: {
      length?: number;
      width?: number;
      height?: number;
      weight?: number;
      unit: string;
    };
    performance: {
      capacity?: number;
      powerConsumption?: number;
      efficiency?: number;
      operatingTemperature?: {
        min: number;
        max: number;
        unit: string;
      };
    };
    technical: Map<string, any>;
  };
  compliance: {
    standards: string[];
    certifications: string[];
    safetyRatings: string[];
  };
  pricing: {
    basePrice?: number;
    currency: string;
    priceRange?: {
      min: number;
      max: number;
    };
    lastUpdated?: Date;
  };
  availability: {
    inStock: boolean;
    leadTime?: number;
    suppliers: string[];
  };
  cadData?: {
    fileId: string;
    fileName: string;
    filePath: string;
    dimensions: any;
    metadata: Map<string, any>;
  };
  aiGenerated: boolean;
  researchMetadata: {
    sources: string[];
    confidence: number;
    lastResearched: Date;
    researchedBy: mongoose.Types.ObjectId;
  };
  tags: string[];
  isActive: boolean;
  createdBy: mongoose.Types.ObjectId;
  updatedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const EquipmentSchema: Schema = new Schema({
  name: {
    type: String,
    required: [true, 'Equipment name is required'],
    trim: true,
    maxlength: [200, 'Name cannot be more than 200 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true,
    index: true
  },
  subcategory: {
    type: String,
    required: [true, 'Subcategory is required'],
    trim: true,
    index: true
  },
  manufacturer: {
    type: String,
    required: [true, 'Manufacturer is required'],
    trim: true,
    index: true
  },
  modelNumber: {
    type: String,
    required: [true, 'Model number is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [2000, 'Description cannot be more than 2000 characters']
  },
  specifications: {
    dimensions: {
      length: { type: Number, min: 0 },
      width: { type: Number, min: 0 },
      height: { type: Number, min: 0 },
      weight: { type: Number, min: 0 },
      unit: { 
        type: String, 
        enum: ['mm', 'cm', 'm', 'in', 'ft'],
        default: 'mm'
      }
    },
    performance: {
      capacity: { type: Number, min: 0 },
      powerConsumption: { type: Number, min: 0 },
      efficiency: { type: Number, min: 0, max: 100 },
      operatingTemperature: {
        min: Number,
        max: Number,
        unit: {
          type: String,
          enum: ['C', 'F', 'K'],
          default: 'C'
        }
      }
    },
    technical: {
      type: Map,
      of: Schema.Types.Mixed
    }
  },
  compliance: {
    standards: [{ type: String, trim: true }],
    certifications: [{ type: String, trim: true }],
    safetyRatings: [{ type: String, trim: true }]
  },
  pricing: {
    basePrice: { type: Number, min: 0 },
    currency: {
      type: String,
      enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'],
      default: 'USD'
    },
    priceRange: {
      min: { type: Number, min: 0 },
      max: { type: Number, min: 0 }
    },
    lastUpdated: { type: Date, default: Date.now }
  },
  availability: {
    inStock: { type: Boolean, default: true },
    leadTime: { type: Number, min: 0 }, // in days
    suppliers: [{ type: String, trim: true }]
  },
  cadData: {
    fileId: String,
    fileName: String,
    filePath: String,
    dimensions: Schema.Types.Mixed,
    metadata: {
      type: Map,
      of: Schema.Types.Mixed
    }
  },
  aiGenerated: {
    type: Boolean,
    default: false
  },
  researchMetadata: {
    sources: [{ type: String, trim: true }],
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0
    },
    lastResearched: {
      type: Date,
      default: Date.now
    },
    researchedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  tags: [{ 
    type: String, 
    trim: true,
    lowercase: true 
  }],
  isActive: {
    type: Boolean,
    default: true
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
  }
}, {
  timestamps: true
});

// Indexes for faster queries
EquipmentSchema.index({ category: 1, subcategory: 1 });
EquipmentSchema.index({ manufacturer: 1 });
EquipmentSchema.index({ tags: 1 });
EquipmentSchema.index({ name: 'text', description: 'text' });
EquipmentSchema.index({ 'researchMetadata.confidence': -1 });
EquipmentSchema.index({ createdAt: -1 });

// Compound index for efficient filtering
EquipmentSchema.index({ 
  category: 1, 
  subcategory: 1, 
  manufacturer: 1, 
  isActive: 1 
});

export default mongoose.model<IEquipment>('Equipment', EquipmentSchema);
