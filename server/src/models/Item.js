const mongoose = require('mongoose');

const categories = [
  'Electronics',
  'ID Cards',
  'Keys',
  'Books',
  'Accessories',
  'Other'
];

const claimSchema = new mongoose.Schema({
  claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  answer: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING',
    required: true
  },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const itemSchema = new mongoose.Schema({
  type: { type: String, enum: ['LOST', 'FOUND'], required: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  category: { type: String, enum: categories, required: true },
  imageUrl: { type: String, default: '' },
  landmark: { type: String, required: true, trim: true, maxlength: 200 },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
      required: true
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator(coordinates) {
          return coordinates.length === 2 &&
            coordinates.every((coordinate) => Number.isFinite(coordinate));
        },
        message: 'Location must contain longitude and latitude'
      }
    }
  },
  verificationQuestion: { type: String, select: false, maxlength: 500 },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['OPEN', 'CLAIMED', 'RESOLVED', 'ARCHIVED'],
    default: 'OPEN',
    required: true
  },
  claims: { type: [claimSchema], select: false, default: [] },
  createdAt: { type: Date, default: Date.now }
});

itemSchema.index({ location: '2dsphere' });
itemSchema.index({ title: 'text', description: 'text', landmark: 'text' });

module.exports = mongoose.model('Item', itemSchema);
module.exports.categories = categories;
