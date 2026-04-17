from flask import Flask, request, jsonify
from flask_cors import CORS
from models import db, Task
import os

app = Flask(__name__)
CORS(app)

# Database configuration
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'todo.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

# Create database tables
with app.app_context():
    db.create_all()

@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    status_filter = request.args.get('filter', 'all')
    sort_by = request.args.get('sort', 'date')

    query = Task.query

    if status_filter == 'active':
        query = query.filter_by(completed=False)
    elif status_filter == 'completed':
        query = query.filter_by(completed=True)

    if sort_by == 'priority':
        # Custom priority sorting: high -> medium -> low
        from sqlalchemy import case
        priority_order = case(
            { 'high': 1, 'medium': 2, 'low': 3 },
            value=Task.priority
        )
        tasks = query.order_by(priority_order).all()
    else:
        tasks = query.order_by(Task.created_at.desc()).all()

    return jsonify([task.to_dict() for task in tasks])

@app.route('/api/tasks', methods=['POST'])
def create_task():
    data = request.json
    if not data or 'title' not in data:
        return jsonify({'error': 'Title is required'}), 400
    
    new_task = Task(
        title=data['title'],
        description=data.get('description', ''),
        priority=data.get('priority', 'medium'),
        due_date=data.get('due_date')
    )
    db.session.add(new_task)
    db.session.commit()
    return jsonify(new_task.to_dict()), 201

@app.route('/api/tasks/<int:task_id>', methods=['GET'])
def get_task(task_id):
    task = Task.query.get_or_404(task_id)
    return jsonify(task.to_dict())

@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    task = Task.query.get_or_404(task_id)
    data = request.json
    
    task.title = data.get('title', task.title)
    task.description = data.get('description', task.description)
    task.priority = data.get('priority', task.priority)
    task.due_date = data.get('due_date', task.due_date)
    task.completed = data.get('completed', task.completed)
    
    db.session.commit()
    return jsonify(task.to_dict())

@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    task = Task.query.get_or_404(task_id)
    db.session.delete(task)
    db.session.commit()
    return '', 204

@app.route('/api/tasks/<int:task_id>/toggle', methods=['PATCH'])
def toggle_task(task_id):
    task = Task.query.get_or_404(task_id)
    task.completed = not task.completed
    db.session.commit()
    return jsonify(task.to_dict())

@app.route('/api/tasks/stats', methods=['GET'])
def get_stats():
    total = Task.query.count()
    completed = Task.query.filter_by(completed=True).count()
    pending = total - completed
    
    # Simple overdue check (could be more robust with datetime objects)
    from datetime import date
    today = date.today().isoformat()
    overdue = Task.query.filter(Task.completed == False, Task.due_date < today).count()
    
    return jsonify({
        'total': total,
        'completed': completed,
        'pending': pending,
        'overdue': overdue
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
