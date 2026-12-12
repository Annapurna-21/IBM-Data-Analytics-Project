const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    student_id: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    branch: { type: String, required: true, enum: ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'] },
    cgpa: { type: Number, required: true, min: 0, max: 10 },
    placed: { type: String, required: true, enum: ['Yes', 'No'] },
    company: { type: String, default: '-', trim: true },
    package_lpa: { type: Number, default: 0, min: 0 },
    offer_type: { type: String, enum: ['On-Campus', 'Off-Campus', 'None'], default: 'None' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Student', studentSchema);
