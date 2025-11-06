// server.js - Task Manager Backend (Express + file-based JSON storage)
const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(bodyParser.json());
const DATA_DIR = path.join(__dirname, 'data');
const TASKS_FILE = path.join(DATA_DIR, 'tasks.json');
// Ensure data directory and file exist
if (!fs.existsSync(DATA_DIR)) {
 fs.mkdirSync(DATA_DIR);
}
if (!fs.existsSync(TASKS_FILE)) {
 fs.writeFileSync(TASKS_FILE, JSON.stringify({ tasks: [] }, null, 2));
}
// Helper functions
function readTasks() {
 const raw = fs.readFileSync(TASKS_FILE);
 return JSON.parse(raw).tasks;
}
function writeTasks(tasks) {
 fs.writeFileSync(TASKS_FILE, JSON.stringify({ tasks }, null, 2));
}
// Routes
// Health check
app.get('/', (req, res) => {
 res.json({ ok: true, message: 'Task Manager API is running' });
});
// 1. Add a task with a title and optional description. Also can assign to employee(s).
app.post('/tasks', (req, res) => {
 try {
 const { title, description = '', assignees = [] } = req.body;
 if (!title || typeof title !== 'string' || title.trim() === '') {
 return res.status(400).json({ error: 'Title is required and must be a non-empty string.' });
 }
 const tasks = readTasks();
 const newTask = {
 id: uuidv4(),
 title: title.trim(),
 description: description ? String(description).trim() : '',
 assignees: Array.isArray(assignees) ? assignees.map(a => String(a).trim()) : [],
 completed: false,
 createdAt: new Date().toISOString(),
 updatedAt: new Date().toISOString()
 };
 tasks.push(newTask);
 writeTasks(tasks);
 res.status(201).json(newTask);
 } catch (err) {
 console.error(err);
 res.status(500).json({ error: 'Internal server error' });
 }
});
// 2 & 3. View all tasks with unique ID. Supports query params for searching by assignee name and
completed status.
app.get('/tasks', (req, res) => {
 try {
 const { assignee, completed } = req.query;
 let tasks = readTasks();
 if (assignee) {
 const q = String(assignee).toLowerCase();
 tasks = tasks.filter(t => t.assignees.some(a => a.toLowerCase().includes(q)));
 }
 if (typeof completed !== 'undefined') {
 const c = (completed === 'true' || completed === '1');
 tasks = tasks.filter(t => Boolean(t.completed) === c);
 }
 res.json(tasks);
 } catch (err) {
 console.error(err);
 res.status(500).json({ error: 'Internal server error' });
 }
});
// 4. Search task by Employee Name (single route to get tasks for an employee)
app.get('/tasks/search/:employeeName', (req, res) => {
 try {
 const name = String(req.params.employeeName).toLowerCase();
 const tasks = readTasks();
 const matched = tasks.filter(t => t.assignees.some(a => a.toLowerCase().includes(name)));
 res.json(matched);
 } catch (err) {
 console.error(err);
 res.status(500).json({ error: 'Internal server error' });
 }
});
// 5. Delete a task by ID.
app.delete('/tasks/:id', (req, res) => {
 try {
 const id = req.params.id;
 let tasks = readTasks();
 const initialLength = tasks.length;
 tasks = tasks.filter(t => t.id !== id);
 if (tasks.length === initialLength) {
 return res.status(404).json({ error: 'Task not found' });
 }
 writeTasks(tasks);
 res.json({ ok: true, message: 'Task deleted' });
 } catch (err) {
 console.error(err);
 res.status(500).json({ error: 'Internal server error' });
 }
});
// 6. Mark a task as completed. (PATCH)
app.patch('/tasks/:id/complete', (req, res) => {
 try {
 const id = req.params.id;
 const tasks = readTasks();
 const idx = tasks.findIndex(t => t.id === id);
 if (idx === -1) {
 return res.status(404).json({ error: 'Task not found' });
 }
 tasks[idx].completed = true;
 tasks[idx].updatedAt = new Date().toISOString();
 writeTasks(tasks);
 res.json(tasks[idx]);
 } catch (err) {
 console.error(err);
 res.status(500).json({ error: 'Internal server error' });
 }
});
// Extra: Update a task (title/description/assignees)
app.put('/tasks/:id', (req, res) => {
 try {
 const id = req.params.id;
 const { title, description, assignees } = req.body;
 const tasks = readTasks();
 const idx = tasks.findIndex(t => t.id === id);
 if (idx === -1) return res.status(404).json({ error: 'Task not found' });
 if (title) tasks[idx].title = String(title).trim();
 if (typeof description !== 'undefined') tasks[idx].description = String(description).trim();
 if (Array.isArray(assignees)) tasks[idx].assignees = assignees.map(a => String(a).trim());
 tasks[idx].updatedAt = new Date().toISOString();
 writeTasks(tasks);
 res.json(tasks[idx]);
 } catch (err) {
 console.error(err);
 res.status(500).json({ error: 'Internal server error' });
 }
});
// Get single task by ID
app.get('/tasks/:id', (req, res) => {
 try {
 const id = req.params.id;
 const tasks = readTasks();
 const task = tasks.find(t => t.id === id);
 if (!task) return res.status(404).json({ error: 'Task not found' });
 res.json(task);
 } catch (err) {
 console.error(err);
 res.status(500).json({ error: 'Internal server error' });
 }
});
app.listen(PORT, () => {
 console.log(`Task Manager API listening on port ${PORT}`);
});
