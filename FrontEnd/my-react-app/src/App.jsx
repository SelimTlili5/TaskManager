import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000/api"
).replace(/\/$/, "");

const AUTH_API = `${API_URL}/auth`;
const TOKEN_KEY = "taskmanager_token";
const USER_KEY = "taskmanager_user";

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

function getErrorMessage(error) {
  if (error.code === "ECONNABORTED") {
    return "Le serveur met trop de temps à répondre.";
  }

  if (!error.response) {
    return "Impossible de contacter le serveur. Vérifiez que le Backend est démarré.";
  }

  return error.response.data?.message || "Une erreur est survenue. Réessayez.";
}


async function uploadTaskFiles(taskId, files) {
  if (!files || files.length === 0) return null;
  const formData = new FormData();
  Array.from(files).forEach((file) => formData.append("attachments", file));
  const response = await api.post(`/tasks/${taskId}/attachments`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

function App() {
  const [token, setToken] = useState(() =>
    localStorage.getItem(TOKEN_KEY)
  );

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      return null;
    }
  });

  const [authMode, setAuthMode] = useState("login");

  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [taskTags, setTaskTags] = useState("");
  const [taskFiles, setTaskFiles] = useState([]);
  const [editingFiles, setEditingFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [editingTags, setEditingTags] = useState("");

  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");

  const persistSession = (data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));

    setToken(data.token);
    setUser(data.user);
  };

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    setToken(null);
    setUser(null);
    setTasks([]);
    setPageError("");
    setNotice("");
  }, []);

  const loadTasks = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;

    setLoading(true);
    setPageError("");

    try {
      const response = await api.get("/tasks");

      setTasks(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
      } else {
        setPageError(getErrorMessage(error));
      }
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      loadTasks();
    }
  }, [token, loadTasks]);

  const handleAuthChange = (event) => {
    setAuthForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();

    setAuthError("");
    setAuthLoading(true);

    try {
      if (authMode === "register") {
        await axios.post(`${AUTH_API}/register`, {
          name: authForm.name.trim(),
          email: authForm.email.trim(),
          password: authForm.password,
        });

        setAuthMode("login");

        setAuthForm((current) => ({
          ...current,
          password: "",
        }));

        setNotice(
          "Compte créé avec succès. Connectez-vous maintenant."
        );
      } else {
        const response = await axios.post(`${AUTH_API}/login`, {
          email: authForm.email.trim(),
          password: authForm.password,
        });

        persistSession(response.data);

        setAuthForm({
          name: "",
          email: "",
          password: "",
        });

        setNotice("Bienvenue ! Vous êtes connecté.");
      }
    } catch (error) {
      setAuthError(getErrorMessage(error));
    } finally {
      setAuthLoading(false);
    }
  };

  // ADD TASK
  const addTask = async (event) => {
    event.preventDefault();

    const cleanTitle = title.trim();

    if (!cleanTitle) return;

    setSaving(true);
    setPageError("");

    try {
      let response = await api.post("/tasks", {
        title: cleanTitle,
        tags: taskTags.split(",").map((tag) => tag.trim()).filter(Boolean),
      });
      let createdTask = response.data;
      if (taskFiles.length) {
        createdTask = await uploadTaskFiles(createdTask._id, taskFiles);
      }
      setTasks((current) => [createdTask, ...current]);
      setTitle("");
      setTaskTags("");
      setTaskFiles([]);
      setNotice("Tâche ajoutée.");
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
      } else {
        setPageError(getErrorMessage(error));
      }
    } finally {
      setSaving(false);
    }
  };

  // COMPLETE / INCOMPLETE TASK
  const toggleTask = async (task) => {
    setPageError("");

    try {
      const response = await api.put(
        `/tasks/${task._id}`,
        {
          completed: !task.completed,
        }
      );

      setTasks((current) =>
        current.map((item) =>
          item._id === task._id ? response.data : item
        )
      );
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
      } else {
        setPageError(getErrorMessage(error));
      }
    }
  };

  // DELETE TASK
  const deleteTask = async (id) => {
    setPageError("");

    try {
      await api.delete(`/tasks/${id}`);

      setTasks((current) =>
        current.filter((task) => task._id !== id)
      );

      setNotice("Tâche supprimée.");
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
      } else {
        setPageError(getErrorMessage(error));
      }
    }
  };

  // START EDIT
  const startEdit = (task) => {
    setEditingId(task._id);
    setEditingTitle(task.title);
    setEditingTags((task.tags || []).join(", "));
    setEditingFiles([]);
  };

  // SAVE EDIT
  const saveEdit = async (event, task) => {
    event.preventDefault();

    const cleanTitle = editingTitle.trim();

    if (!cleanTitle) return;

    try {
      const response = await api.put(
        `/tasks/${task._id}`,
        {
          title: cleanTitle,
          tags: editingTags.split(",").map((tag) => tag.trim()).filter(Boolean),
          completed: task.completed,
        }
      );
      const updatedTask = editingFiles.length
        ? await uploadTaskFiles(task._id, editingFiles)
        : response.data;

      setTasks((current) =>
        current.map((item) =>
          item._id === task._id ? updatedTask : item
        )
      );

      setEditingId(null);
      setEditingTitle("");
      setEditingTags("");
      setEditingFiles([]);

      setNotice("Tâche modifiée.");
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
      } else {
        setPageError(getErrorMessage(error));
      }
    }
  };

  const downloadAttachment = async (task, attachment) => {
    try {
      const response = await api.get(
        `/tasks/${task._id}/attachments/${attachment._id}/download`,
        { responseType: "blob" }
      );
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = attachment.originalName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setPageError(getErrorMessage(error));
    }
  };

  const deleteAttachment = async (task, attachment) => {
    try {
      const response = await api.delete(
        `/tasks/${task._id}/attachments/${attachment._id}`
      );
      setTasks((current) => current.map((item) =>
        item._id === task._id ? response.data : item
      ));
      setNotice("Pièce jointe supprimée.");
    } catch (error) {
      setPageError(getErrorMessage(error));
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  };

  // FILTER TASKS
  const availableTags = useMemo(
    () => [...new Set(tasks.flatMap((task) => task.tags || []))].sort((a, b) => a.localeCompare(b)),
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
    return tasks.filter((task) => {
      const matchesStatus =
        filter === "active" ? !task.completed :
        filter === "completed" ? task.completed : true;
      const matchesTitle = !normalizedSearch ||
        task.title.toLocaleLowerCase().includes(normalizedSearch);
      const matchesTag = !tagFilter || (task.tags || []).includes(tagFilter);
      return matchesStatus && matchesTitle && matchesTag;
    });
  }, [tasks, filter, searchQuery, tagFilter]);

  const completedCount = tasks.filter(
    (task) => task.completed
  ).length;

  const activeCount = tasks.length - completedCount;

  const completion = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0;

  // LOGIN / REGISTER PAGE
  if (!token) {
    return (
      <main className="auth-page">

        <section className="auth-visual">
          <div className="brand brand-light">
            <span className="brand-mark">✓</span>
            TaskFlow
          </div>

          <div className="visual-copy">
            <span className="eyebrow">
              ORGANISEZ VOTRE QUOTIDIEN
            </span>

            <h1>
              Chaque tâche
              <br />
              <em>à sa place.</em>
            </h1>

            <p>
              Un espace simple pour organiser vos idées,
              suivre vos progrès et avancer sereinement.
            </p>

            <div className="visual-checks">
              <span>✓ Simple et intuitif</span>
              <span>✓ Vos tâches restent privées</span>
            </div>
          </div>

          <div className="visual-footer">
            VOTRE ESPACE. VOTRE RYTHME.
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-card">

            <div className="mobile-brand brand">
              <span className="brand-mark">✓</span>
              TaskFlow
            </div>

            <div className="auth-heading">
              <span className="eyebrow">
                {authMode === "login"
                  ? "HEUREUX DE VOUS REVOIR"
                  : "BIENVENUE"}
              </span>

              <h2>
                {authMode === "login"
                  ? "Connexion"
                  : "Créer un compte"}
              </h2>

              <p>
                {authMode === "login"
                  ? "Connectez-vous pour retrouver vos tâches."
                  : "Quelques informations pour commencer."}
              </p>
            </div>

            {notice && (
              <div className="alert success" role="status">
                {notice}
              </div>
            )}

            {authError && (
              <div className="alert error" role="alert">
                {authError}
              </div>
            )}

            <form
              className="auth-form"
              onSubmit={handleAuthSubmit}
            >

              {authMode === "register" && (
                <label>
                  Nom complet

                  <input
                    name="name"
                    value={authForm.name}
                    onChange={handleAuthChange}
                    placeholder="Votre nom"
                    autoComplete="name"
                    required
                  />
                </label>
              )}

              <label>
                Adresse e-mail

                <input
                  name="email"
                  type="email"
                  value={authForm.email}
                  onChange={handleAuthChange}
                  placeholder="nom@exemple.com"
                  autoComplete="email"
                  required
                />
              </label>

              <label>
                Mot de passe

                <input
                  name="password"
                  type="password"
                  value={authForm.password}
                  onChange={handleAuthChange}
                  placeholder="8 caractères minimum"
                  minLength={8}
                  autoComplete={
                    authMode === "login"
                      ? "current-password"
                      : "new-password"
                  }
                  required
                />
              </label>

              <button
                className="primary-btn auth-submit"
                type="submit"
                disabled={authLoading}
              >
                {authLoading
                  ? "Veuillez patienter…"
                  : authMode === "login"
                    ? "Se connecter"
                    : "Créer mon compte"}

                <span>→</span>
              </button>

            </form>

            <p className="auth-switch">
              {authMode === "login"
                ? "Vous n'avez pas encore de compte ?"
                : "Vous avez déjà un compte ?"}

              {" "}

              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  setAuthMode(
                    authMode === "login"
                      ? "register"
                      : "login"
                  );

                  setAuthError("");
                  setNotice("");
                }}
              >
                {authMode === "login"
                  ? "S'inscrire"
                  : "Se connecter"}
              </button>
            </p>

            <p className="secure-note">
              <span>♢</span>
              Vos données sont protégées et privées.
            </p>

          </div>
        </section>

      </main>
    );
  }

  // DASHBOARD
  return (
    <main className="app-shell">

      <aside className="sidebar">

        <a className="brand" href="#top">
          <span className="brand-mark">✓</span>
          TaskFlow
        </a>

        <div className="side-label">
          ESPACE DE TRAVAIL
        </div>

        <button
          className={`nav-item ${
            filter === "all" ? "selected" : ""
          }`}
          onClick={() => setFilter("all")}
        >
          <span>▦</span>
          Toutes les tâches
          <b>{tasks.length}</b>
        </button>

        <button
          className={`nav-item ${
            filter === "active" ? "selected" : ""
          }`}
          onClick={() => setFilter("active")}
        >
          <span>◷</span>
          À faire
          <b>{activeCount}</b>
        </button>

        <button
          className={`nav-item ${
            filter === "completed" ? "selected" : ""
          }`}
          onClick={() => setFilter("completed")}
        >
          <span>✓</span>
          Terminées
          <b>{completedCount}</b>
        </button>

        <div className="sidebar-bottom">

          <div className="tip-card">
            <span className="tip-icon">✦</span>

            <strong>Petit conseil</strong>

            <p>
              Divisez les grands projets en petites tâches
              pour avancer plus facilement.
            </p>
          </div>

          <div className="profile-row">

            <div className="avatar">
              {(user?.name || user?.email || "U")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="profile-info">
              <strong>{user?.name || "Utilisateur"}</strong>
              <span>{user?.email || ""}</span>
            </div>

            <button
              className="logout-btn"
              onClick={logout}
              title="Déconnexion"
              aria-label="Déconnexion"
            >
              ↪
            </button>

          </div>

        </div>
      </aside>

      <section className="main-content" id="top">

        <header className="topbar">

          <div>
            <span className="eyebrow">
              VOTRE ORGANISATION
            </span>

            <h1>
              Bonjour{user?.name
                ? `, ${user.name.split(" ")[0]}`
                : ""} <span>✦</span>
            </h1>

            <p>
              Voici un aperçu de votre progression aujourd'hui.
            </p>
          </div>

          <div className="today-pill">
            ● <span>{new Date().toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}</span>
          </div>

        </header>

        {pageError && (
          <div className="alert error" role="alert">
            {pageError}
          </div>
        )}

        {notice && (
          <div className="alert success" role="status">
            {notice}
          </div>
        )}

        <section className="overview-grid">

          <div className="overview-card">
            <span className="card-icon">▦</span>
            <span className="metric-label">Total des tâches</span>
            <strong>{tasks.length}</strong>
            <small>Toutes vos tâches</small>
          </div>

          <div className="overview-card active-card">
            <span className="card-icon">◷</span>
            <span className="metric-label">À faire</span>
            <strong>{activeCount}</strong>
            <small>Tâches en attente</small>
          </div>

          <div className="overview-card done-card">
            <span className="card-icon">✓</span>
            <span className="metric-label">Terminées</span>
            <strong>{completedCount}</strong>
            <small>Tâches accomplies</small>
          </div>

          <div className="overview-card progress-card">
            <div className="progress-top">
              <span className="metric-label">Progression</span>
              <strong>{completion}%</strong>
            </div>

            <div className="progress-track">
              <span style={{ width: `${completion}%` }} />
            </div>

            <small>Votre progression globale</small>
          </div>

        </section>

        <section className="task-section">

          <div className="section-heading">
            <div>
              <span className="eyebrow">
                RESTEZ ORGANISÉ
              </span>

              <h2>Mes tâches</h2>
            </div>

            <span className="task-count">
              {filteredTasks.length} tâche(s)
            </span>
          </div>

          <form
            className="add-task-form"
            onSubmit={addTask}
          >
            <span className="plus-icon">＋</span>

            <input
              type="text"
              placeholder="Quelle est votre prochaine tâche ?"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />

            <input
              type="text"
              className="tag-entry"
              placeholder="Tags (ex. Work, Urgent)"
              value={taskTags}
              onChange={(event) => setTaskTags(event.target.value)}
              aria-label="Tags de la tâche, séparés par des virgules"
            />

            <label className="file-picker">
              📎 Joindre
              <input
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
                multiple
                onChange={(event) => setTaskFiles(Array.from(event.target.files || []))}
              />
            </label>

            <button
              type="submit"
              className="primary-btn"
              disabled={saving}
            >
              {saving ? "Ajout..." : "Ajouter une tâche"}
              <span>→</span>
            </button>
          </form>

          {taskFiles.length > 0 && (
            <p className="selected-files">Fichiers sélectionnés : {taskFiles.map((file) => file.name).join(", ")}</p>
          )}

          <div className="task-search-row">
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Rechercher une tâche par titre..."
              aria-label="Rechercher une tâche par titre"
            />
            <select
              value={tagFilter}
              onChange={(event) => setTagFilter(event.target.value)}
              aria-label="Filtrer par tag"
            >
              <option value="">Tous les tags</option>
              {availableTags.map((tag) => (
                <option value={tag} key={tag}>{tag}</option>
              ))}
            </select>
          </div>

          <div className="filter-row">
            <span>VOTRE LISTE</span>

            <div className="filter-buttons">

              <button
                className={filter === "all" ? "filter-active" : ""}
                onClick={() => setFilter("all")}
                type="button"
              >
                Toutes
              </button>

              <button
                className={filter === "active" ? "filter-active" : ""}
                onClick={() => setFilter("active")}
                type="button"
              >
                À faire
              </button>

              <button
                className={filter === "completed" ? "filter-active" : ""}
                onClick={() => setFilter("completed")}
                type="button"
              >
                Terminées
              </button>

            </div>
          </div>

          <div className="task-list">

            {loading ? (
              <div className="empty-state">
                <span className="loader" />
                Chargement des tâches...
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">✧</span>
                <strong>Aucune tâche pour le moment</strong>
                <p>Ajoutez une tâche pour commencer votre journée.</p>
              </div>
            ) : (
              filteredTasks.map((task) => (
                <article
                  className={`task-item ${
                    task.completed ? "is-completed" : ""
                  }`}
                  key={task._id}
                >

                  <button
                    className={`task-check ${
                      task.completed ? "checked" : ""
                    }`}
                    onClick={() => toggleTask(task)}
                    type="button"
                    aria-label="Changer le statut"
                  >
                    {task.completed ? "✓" : ""}
                  </button>

                  {editingId === task._id ? (
                    <form
                      className="edit-form"
                      onSubmit={(event) => saveEdit(event, task)}
                    >
                      <input
                        value={editingTitle}
                        onChange={(event) =>
                          setEditingTitle(event.target.value)
                        }
                        autoFocus
                        required
                      />

                      <input
                        value={editingTags}
                        onChange={(event) => setEditingTags(event.target.value)}
                        placeholder="Tags séparés par des virgules"
                        aria-label="Modifier les tags"
                      />

                      <label className="edit-file-picker">
                        Ajouter des fichiers
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
                          multiple
                          onChange={(event) => setEditingFiles(Array.from(event.target.files || []))}
                        />
                      </label>
                      <button className="save-edit" type="submit">
                        Enregistrer
                      </button>

                      <button
                        className="cancel-edit"
                        type="button"
                        onClick={() => setEditingId(null)}
                      >
                        Annuler
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="task-copy">
                        <strong>{task.title}</strong>

                        <span>
                          {task.completed
                            ? "Tâche terminée"
                            : "En attente"}
                        </span>
                        {(task.tags || []).length > 0 && (
                          <div className="task-tags">
                            {task.tags.map((tag) => (
                              <span className="tag-chip" key={tag}>{tag}</span>
                            ))}
                          </div>
                        )}
                        {(task.attachments || []).length > 0 && (
                          <div className="attachments-list">
                            <span className="attachments-title">📎 Pièces jointes ({task.attachments.length})</span>
                            {task.attachments.map((attachment) => (
                              <div className="attachment-row" key={attachment._id}>
                                <span className="attachment-name" title={attachment.originalName}>
                                  {attachment.mimeType === "application/pdf" ? "📄" : "🖼️"} {attachment.originalName}
                                  <small>{formatFileSize(attachment.size)}</small>
                                </span>
                                <button type="button" onClick={() => downloadAttachment(task, attachment)} title="Télécharger">↓</button>
                                <button type="button" className="remove-action" onClick={() => deleteAttachment(task, attachment)} title="Supprimer la pièce jointe">×</button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="task-actions">

                        <button
                          type="button"
                          onClick={() => startEdit(task)}
                          title="Modifier"
                          aria-label="Modifier la tâche"
                        >
                          ✎
                        </button>

                        <button
                          type="button"
                          className="remove-action"
                          onClick={() => deleteTask(task._id)}
                          title="Supprimer"
                          aria-label="Supprimer la tâche"
                        >
                          ×
                        </button>

                      </div>
                    </>
                  )}

                </article>
              ))
            )}

          </div>

        </section>

        <footer className="app-footer">
          Fait avec <span>♥</span> pour une meilleure organisation.
        </footer>

      </section>

    </main>
  );
}

export default App;