const API_URL = "http://localhost:3000/api";

function getToken() {
  return localStorage.getItem("token");
}

function getHeaders() {
  return {
    Authorization: `Bearer ${getToken()}`
  };
}

// Ajouter des fichiers
export async function uploadAttachments(taskId, files) {
  const formData = new FormData();

  files.forEach(file => {
    formData.append("attachments", file);
  });

  const response = await fetch(
    `${API_URL}/tasks/${taskId}/attachments`,
    {
      method: "POST",
      headers: getHeaders(),
      body: formData
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Erreur upload");
  }

  return data;
}

// Télécharger un fichier
export async function downloadAttachment(taskId, attachmentId, filename) {
  const response = await fetch(
    `${API_URL}/tasks/${taskId}/attachments/${attachmentId}/download`,
    {
      headers: getHeaders()
    }
  );

  if (!response.ok) {
    throw new Error("Erreur téléchargement");
  }

  const blob = await response.blob();

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();

  link.remove();

  window.URL.revokeObjectURL(url);
}

// Supprimer un fichier
export async function deleteAttachment(taskId, attachmentId) {
  const response = await fetch(
    `${API_URL}/tasks/${taskId}/attachments/${attachmentId}`,
    {
      method: "DELETE",
      headers: getHeaders()
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Erreur suppression");
  }

  return data;
}