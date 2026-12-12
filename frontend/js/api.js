import { INITIAL_STUDENTS } from './data.js';

const API_BASE = '/api';
const STORAGE_KEY = 'ibm_skillsbuild_placement_students_v1';

class PlacementApiService {
  constructor() {
    this.isBackendConnected = false;
  }

  async checkHealth() {
    try {
      const response = await fetch(`${API_BASE}/health`, { method: 'GET' });
      if (response.ok) {
        this.isBackendConnected = true;
        return true;
      }
    } catch (_) {
      this.isBackendConnected = false;
    }
    return false;
  }

  getLocalStudents() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (_) {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_STUDENTS));
    return [...INITIAL_STUDENTS];
  }

  saveLocalStudents(students) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  }

  async fetchStudents() {
    if (await this.checkHealth()) {
      const res = await fetch(`${API_BASE}/students`);
      if (!res.ok) throw new Error('Failed to fetch students from backend');
      const payload = await res.json();
      return payload.data || payload;
    }
    return this.getLocalStudents();
  }

  async createStudent(studentData) {
    if (this.isBackendConnected) {
      const res = await fetch(`${API_BASE}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add student');
      return data.data;
    }

    const students = this.getLocalStudents();
    if (students.some((s) => s.student_id.toLowerCase() === studentData.student_id.toLowerCase())) {
      throw new Error(`Student ID "${studentData.student_id}" already exists.`);
    }
    const newRecord = { ...studentData, _id: studentData.student_id };
    students.unshift(newRecord);
    this.saveLocalStudents(students);
    return newRecord;
  }

  async updateStudent(id, studentData) {
    if (this.isBackendConnected) {
      const res = await fetch(`${API_BASE}/students/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update student');
      return data.data;
    }

    const students = this.getLocalStudents();
    const index = students.findIndex((s) => s.student_id === id || s._id === id);
    if (index === -1) throw new Error('Student record not found.');
    students[index] = { ...students[index], ...studentData };
    this.saveLocalStudents(students);
    return students[index];
  }

  async deleteStudent(id) {
    if (this.isBackendConnected) {
      const res = await fetch(`${API_BASE}/students/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete student');
      return true;
    }

    const students = this.getLocalStudents();
    const updated = students.filter((s) => s.student_id !== id && s._id !== id);
    this.saveLocalStudents(updated);
    return true;
  }

  async resetDataset() {
    if (this.isBackendConnected) {
      const res = await fetch(`${API_BASE}/students/reset`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        return data.data;
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_STUDENTS));
    return [...INITIAL_STUDENTS];
  }
}

export const apiService = new PlacementApiService();
