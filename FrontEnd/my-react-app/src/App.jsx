import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = "http://localhost:3000/api/tasks";

function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");

  const getTasks = async () => {
    const res = await axios.get(API);
    setTasks(res.data);
  };

  useEffect(() => {
    getTasks();
  }, []);

  const addTask = async (e) => {
    e.preventDefault();

    if (!title.trim()) return;

    await axios.post(API, { title });
    setTitle("");
    getTasks();
  };

  const toggleTask = async (task) => {
    await axios.put(`${API}/${task._id}`, {
      completed: !task.completed
    });
    getTasks();
  };

  const deleteTask = async (id) => {
    await axios.delete(`${API}/${id}`);
    getTasks();
  };

  return (
    <div className="container">
      <h1>My Task Manager</h1>

      <form onSubmit={addTask}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nouvelle tâche..."
        />
        <button type="submit">Ajouter</button>
      </form>

      {tasks.map(task => (
        <div className="task" key={task._id}>
          <span
            onClick={() => toggleTask(task)}
            style={{
              textDecoration: task.completed
                ? "line-through"
                : "none"
            }}
          >
            {task.title}
          </span>

          <button onClick={() => deleteTask(task._id)}>
            Supprimer
          </button>
        </div>
      ))}
    </div>
  );
}

export default App;