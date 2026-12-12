const mongoose = require('mongoose');
const Student = require('../models/Student');
const seedData = require('../config/seedData');

let memoryStore = [...seedData];
const isDbReady = () => mongoose.connection.readyState === 1;

exports.getStudents = async (req, res, next) => {
  try {
    if (isDbReady()) {
      const count = await Student.countDocuments();
      if (count === 0) await Student.insertMany(seedData);
      const students = await Student.find().sort({ student_id: 1 });
      return res.status(200).json({ success: true, data: students });
    }
    return res.status(200).json({ success: true, data: memoryStore });
  } catch (err) {
    next(err);
  }
};

exports.createStudent = async (req, res, next) => {
  try {
    const payload = req.body;
    if (isDbReady()) {
      const created = await Student.create(payload);
      return res.status(201).json({ success: true, data: created });
    }
    if (memoryStore.some((s) => s.student_id === payload.student_id)) {
      return res.status(409).json({ success: false, message: 'Student ID already exists.' });
    }
    memoryStore.unshift(payload);
    return res.status(201).json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (isDbReady()) {
      const updated = await Student.findOneAndUpdate({ student_id: id }, req.body, {
        new: true,
        runValidators: true
      });
      if (!updated) return res.status(404).json({ success: false, message: 'Student not found.' });
      return res.status(200).json({ success: true, data: updated });
    }
    const idx = memoryStore.findIndex((s) => s.student_id === id);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Student not found.' });
    memoryStore[idx] = { ...memoryStore[idx], ...req.body };
    return res.status(200).json({ success: true, data: memoryStore[idx] });
  } catch (err) {
    next(err);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (isDbReady()) {
      const deleted = await Student.findOneAndDelete({ student_id: id });
      if (!deleted) return res.status(404).json({ success: false, message: 'Student not found.' });
      return res.status(200).json({ success: true, message: 'Deleted successfully.' });
    }
    memoryStore = memoryStore.filter((s) => s.student_id !== id);
    return res.status(200).json({ success: true, message: 'Deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.resetStudents = async (req, res, next) => {
  try {
    if (isDbReady()) {
      await Student.deleteMany({});
      const inserted = await Student.insertMany(seedData);
      return res.status(200).json({ success: true, data: inserted });
    }
    memoryStore = [...seedData];
    return res.status(200).json({ success: true, data: memoryStore });
  } catch (err) {
    next(err);
  }
};
