import React, { useRef, useState } from "react";

import {
  uploadAttachments,
  downloadAttachment,
  deleteAttachment
} from "../services/attachmentService";

import "./Attachments.css";

function Attachments({ task, onUpdated }) {
  const inputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const attachments = task.attachments || [];

  const handleUpload = async (event) => {
    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    setError("");

    const validFiles = files.filter(file => {
      const validType =
        file.type.startsWith("image/") ||
        file.type === "application/pdf";

      return validType && file.size <= 10 * 1024 * 1024;
    });

    if (validFiles.length !== files.length) {
      setError("Formats autorisés : images et PDF (10 Mo maximum).");
      event.target.value = "";
      return;
    }

    if (attachments.length + files.length > 5) {
      setError("Maximum 5 fichiers par tâche.");
      event.target.value = "";
      return;
    }

    try {
      setLoading(true);

      const updatedTask = await uploadAttachments(
        task._id,
        files
      );

      onUpdated(updatedTask);

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
      event.target.value = "";
    }
  };

  const handleDownload = async (attachment) => {
    try {
      setError("");

      await downloadAttachment(
        task._id,
        attachment._id,
        attachment.originalName
      );

    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (attachmentId) => {
    const confirmed = window.confirm(
      "Voulez-vous supprimer ce fichier ?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setLoading(true);

      const result = await deleteAttachment(
        task._id,
        attachmentId
      );

      onUpdated(result.task);

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="attachments">

      <div className="attachments-header">
        <h3>📎 Pièces jointes</h3>

        <button
          type="button"
          onClick={() => inputRef.current.click()}
          disabled={loading || attachments.length >= 5}
        >
          {loading ? "Chargement..." : "+ Ajouter"}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
        onChange={handleUpload}
        hidden
      />

      {error && (
        <p className="attachment-error">
          {error}
        </p>
      )}

      {attachments.length === 0 ? (
        <p className="no-attachments">
          Aucun fichier joint.
        </p>
      ) : (
        <div className="attachment-list">

          {attachments.map(file => (
            <div
              className="attachment-item"
              key={file._id}
            >
              <div className="attachment-info">

                <span className="attachment-icon">
                  {file.mimeType === "application/pdf"
                    ? "📄"
                    : "🖼️"}
                </span>

                <div>
                  <strong>{file.originalName}</strong>

                  <small>
                    {(file.size / 1024).toFixed(1)} KB
                  </small>
                </div>

              </div>

              <div className="attachment-actions">

                <button
                  type="button"
                  onClick={() => handleDownload(file)}
                  disabled={loading}
                >
                  Télécharger
                </button>

                <button
                  type="button"
                  className="delete-attachment"
                  onClick={() => handleDelete(file._id)}
                  disabled={loading}
                >
                  Supprimer
                </button>

              </div>
            </div>
          ))}

        </div>
      )}

    </div>
  );
}

export default Attachments;