const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'Counter' },
    token: { type: mongoose.Schema.Types.ObjectId, ref: 'Token' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true },
    waitExperience: {
      type: String,
      enum: ['much_better', 'as_expected', 'worse', 'much_worse'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
