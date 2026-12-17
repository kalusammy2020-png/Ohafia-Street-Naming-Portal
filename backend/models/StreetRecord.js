const mongoose = require('mongoose');

const streetRecordSchema = new mongoose.Schema(
  {
    uin: {
      type: String,
      required: [true, 'Unique serial number (UIN) is required'],
      unique: true,
      trim: true,
    },
    applicantName: {
      type: String,
      required: [true, 'Person or beneficiary name is required'],
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
    },
    streetName: {
      type: String,
      required: [true, 'Approved street name is required'],
      trim: true,
    },
    description: {
      type: String,
      default: 'Official street registered under municipal ordinance.',
      trim: true,
    },
    community: {
      type: String,
      default: 'Ohafia LGA',
      trim: true,
    },
    ward: {
      type: String,
      trim: true,
    },
    receiptNo: {
      type: String,
      required: [true, 'Receipt number is required'],
      unique: true,
      trim: true,
    },
    amountPaid: {
      type: Number,
      required: [true, 'Amount paid is required'],
      min: 0,
    },
    status: {
      type: String,
      enum: ['Active', 'Pending Renewal', 'Overdue'],
      default: 'Active',
    },
    registeredDate: {
      type: String,
    },
    renewalDate: {
      type: String,
    },
  },
  {
    timestamps: true,
    strict: false,
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('StreetRecord', streetRecordSchema);