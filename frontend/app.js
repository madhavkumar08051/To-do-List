const API_BASE = 'http://localhost:5000/api';

// State Management
let tasks = [];
let currentFilter = 'all';
let currentSort = 'date';

// DOM Elements
const taskForm = document.getElementById('task-form');
const taskList = document.getElementById('task-list');
const filterPills = document.querySelectorAll('.pill');
const sortSelect = document.getElementById('sort-select');
const toastContainer = document.getElementById('toast-container');

// Stats Elements
const statTotal = document.getElementById('stat-total');
const statCompleted = document.getElementById('stat-completed');
const statPending = document.getElementById('stat-pending');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchTasks();
    updateStats();
});

// API Calls
async function fetchTasks() {
    try {
        const response = await fetch(`${API_BASE}/tasks?filter=${currentFilter}&sort=${currentSort}`);
        tasks = await response.json();
        renderTasks();
    } catch (error) {
        showToast('Failed to load tasks. Is the backend running?', 'error');
    }
}

async function addTask(taskData) {
    try {
        const response = await fetch(`${API_BASE}/tasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(taskData)
        });
        const newTask = await response.json();
        tasks.unshift(newTask);
        renderTasks();
        updateStats();
        showToast('Task added successfully!');
    } catch (error) {
        showToast('Error adding task', 'error');
    }
}

async function deleteTask(id) {
    try {
        await fetch(`${API_BASE}/tasks/${id}`, { method: 'DELETE' });
        tasks = tasks.filter(t => t.id !== id);
        renderTasks();
        updateStats();
        showToast('Task deleted');
    } catch (error) {
        showToast('Error deleting task', 'error');
    }
}

async function toggleTask(id) {
    try {
        const response = await fetch(`${API_BASE}/tasks/${id}/toggle`, { method: 'PATCH' });
        const updatedTask = await response.json();
        tasks = tasks.map(t => t.id === id ? updatedTask : t);
        renderTasks();
        updateStats();
    } catch (error) {
        showToast('Error updating task', 'error');
    }
}

async function updateStats() {
    try {
        const response = await fetch(`${API_BASE}/tasks/stats`);
        const stats = await response.json();
        statTotal.textContent = stats.total;
        statCompleted.textContent = stats.completed;
        statPending.textContent = stats.pending;
    } catch (error) {
        console.error('Error fetching stats:', error);
    }
}

// Rendering
function renderTasks() {
    if (tasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-list empty-icon"></i>
                <p>No ${currentFilter === 'all' ? '' : currentFilter} tasks found.</p>
            </div>
        `;
        return;
    }

    taskList.innerHTML = tasks.map(task => `
        <div class="task-card ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <label class="checkbox-container">
                <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask(${task.id})">
                <span class="checkmark"></span>
            </label>
            <div class="task-content">
                <div class="task-title">${task.title}</div>
                <div class="task-meta">
                    <span class="priority-badge badge-${task.priority}">${task.priority}</span>
                    ${task.due_date ? `<span><i class="far fa-calendar"></i> ${task.due_date}</span>` : ''}
                </div>
            </div>
            <div class="task-actions">
                <button class="btn-icon btn-delete" onclick="deleteTask(${task.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// UI Helpers
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Event Listeners
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const taskData = {
        title: document.getElementById('task-title').value,
        description: document.getElementById('task-desc').value,
        priority: document.getElementById('task-priority').value,
        due_date: document.getElementById('task-date').value
    };
    addTask(taskData);
    taskForm.reset();
});

filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        currentFilter = pill.dataset.filter;
        fetchTasks();
    });
});

sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    fetchTasks();
});
