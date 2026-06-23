const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// --- MIDDLEWARE ---
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serves index.html, style.css, etc.

// --- MONGODB CONNECTION ---
// Added a safety fallback URI in case process.env.MONGO_URI is missing
const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/schoolManagement';

mongoose.connect(mongoURI)
    .then(() => console.log('✅ Successfully connected to MongoDB'))
    .catch(err => {
        console.error('❌ MongoDB Connection Error:', err.message);
        process.exit(1); // Force exit if database connection fails
    });

// --- STUDENT SCHEMA & MODEL ---
const studentSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    grade: { type: String, required: true, trim: true }
}, { timestamps: true }); // Automatically adds createdAt and updatedAt fields

const Student = mongoose.model('Student', studentSchema);

// --- REST API ROUTES ---

// 1. CREATE: Add a new student
app.post('/api/students', async (req, res) => {
    try {
        const { name, email, grade } = req.body;
        
        // Simple server-side validation
        if (!name || !email || !grade) {
            return res.status(400).json({ message: "All fields (name, email, grade) are required" });
        }

        const newStudent = new Student({ name, email, grade });
        const savedStudent = await newStudent.save();
        res.status(201).json(savedStudent);
    } catch (error) {
        // Handle duplicate email errors elegantly
        if (error.code === 11000) {
            return res.status(400).json({ message: "A student with this email already exists." });
        }
        res.status(400).json({ message: error.message });
    }
});

// 2. READ: Get all students
app.get('/api/students', async (req, res) => {
    try {
        const students = await Student.find().sort({ createdAt: -1 }); // Newest students first
        res.json(students);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 3. DELETE: Remove a student by ID
app.delete('/api/students/:id', async (req, res) => {
    try {
        // Safety check for valid MongoDB ObjectIDs to avoid server crashes
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid Student ID format" });
        }

        const deletedStudent = await Student.findByIdAndDelete(req.params.id);
        if (!deletedStudent) {
            return res.status(404).json({ message: "Student not found" });
        }
        res.json({ message: "Student deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// --- START SERVER ---
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
// 4. UPDATE: Modify an existing student details by ID
app.put('/api/students/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, grade } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid Student ID format" });
        }

        // Find the record, apply variations, apply schema validation, and return updated object variables
        const updatedStudent = await Student.findByIdAndUpdate(
            id,
            { name, email, grade },
            { new: true, runValidators: true }
        );

        if (!updatedStudent) {
            return res.status(404).json({ message: "Student not found" });
        }

        res.json(updatedStudent);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: "A student with this email already exists." });
        }
        res.status(400).json({ message: error.message });
    }
});