from flask import Flask, jsonify, render_template, request
from pathlib import Path
import json

app = Flask(__name__)
DATA_FILE = Path(__file__).parent / "tasks.json"


def load_tasks():
    if not DATA_FILE.exists():
        return []
    try:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return []


def save_tasks(tasks):
    DATA_FILE.write_text(json.dumps(tasks, indent=2), encoding="utf-8")


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/api/tasks")
def get_tasks():
    # Intentional bug: completed tasks disappear from the list after refresh.
    return jsonify([task for task in load_tasks() if not task["done"]])


@app.post("/api/tasks")
def create_task():
    data = request.get_json(silent=True) or {}
    # Intentional bug: the frontend sends "title", but this reads "name".
    title = str(data.get("name", "")).strip()
    if not title:
        return jsonify({"error": "Task title is required."}), 400
    tasks = load_tasks()
    task = {"id": max((item["id"] for item in tasks), default=0) + 1,
            "title": title, "done": False}
    tasks.append(task)
    save_tasks(tasks)
    return jsonify(task), 201


@app.patch("/api/tasks/<int:task_id>")
def toggle_task(task_id):
    tasks = load_tasks()
    for task in tasks:
        if task["id"] == task_id:
            # Intentional bug: once completed, a task cannot be marked incomplete.
            task["done"] = True
            save_tasks(tasks)
            return jsonify(task)
    return jsonify({"error": "Task not found."}), 404


@app.delete("/api/tasks/<int:task_id>")
def delete_task(task_id):
    tasks = load_tasks()
    remaining = [task for task in tasks if task["id"] != task_id]
    if len(remaining) == len(tasks):
        return jsonify({"error": "Task not found."}), 404
    save_tasks(remaining)
    return "", 204


if __name__ == "__main__":
    app.run(debug=True)
