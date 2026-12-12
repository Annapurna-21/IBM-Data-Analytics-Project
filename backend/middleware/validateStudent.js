exports.validateStudent = (req, res, next) => {
  const { student_id, name, branch, cgpa, placed } = req.body;
  const validBranches = ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'];

  if (!student_id || typeof student_id !== 'string') {
    return res.status(400).json({ success: false, message: 'Valid Student ID is required.' });
  }
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ success: false, message: 'Student name is required.' });
  }
  if (!validBranches.includes(branch)) {
    return res.status(400).json({ success: false, message: 'Invalid academic branch.' });
  }
  const numCgpa = Number(cgpa);
  if (Number.isNaN(numCgpa) || numCgpa < 0 || numCgpa > 10) {
    return res.status(400).json({ success: false, message: 'CGPA must be between 0.0 and 10.0.' });
  }
  if (!['Yes', 'No'].includes(placed)) {
    return res.status(400).json({ success: false, message: 'Placed status must be Yes or No.' });
  }
  next();
};
