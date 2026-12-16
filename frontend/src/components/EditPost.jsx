
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X, ImagePlus, Save, Trash2 } from "lucide-react";
import API from "../api/axios";
import "./EditPost.css";

function EditPost({ post, token, onClose, onPostUpdated }) {
  const [caption, setCaption] = useState(post.content || "");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(post.image || null);
  const [removeImage, setRemoveImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!image) return;

    const imageUrl = URL.createObjectURL(image);
    setPreview(imageUrl);

    return () => URL.revokeObjectURL(imageUrl);
  }, [image]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    setError("");
    setImage(file);
    setRemoveImage(false);
  };

  const handleRemoveImage = () => {
    setImage(null);
    setPreview(null);
    setRemoveImage(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!caption.trim() && !preview) {
      setError("A post must contain text or an image.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("content", caption);

      if (image) {
        formData.append("image", image);
      } else if (removeImage) {
        formData.append("image", "");
      }

      const response = await API.patch(
        `posts/${post.id}/`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      onPostUpdated(response.data);
      onClose();
    } catch (err) {
      console.error("Error updating post:", err);

      setError(
        err.response?.data?.detail ||
          "Could not update your post. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="edit-post-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="edit-post-modal"
        initial={{ opacity: 0, y: 30, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.9 }}
        transition={{ duration: 0.25 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="edit-post-header">
          <div>
            <h2>Edit your post ✨</h2>
            <p>Make your post just right.</p>
          </div>

          <button
            type="button"
            className="edit-post-close"
            onClick={onClose}
          >
            <X size={21} />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <textarea
            className="edit-post-caption"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write something..."
            rows={4}
            maxLength={2000}
          />

          <div className="edit-image-preview">
            {preview ? (
              <>
                <img src={preview} alt="Post preview" />

                <button
                  type="button"
                  onClick={handleRemoveImage}
                  title="Remove image"
                >
                  <Trash2 size={17} />
                  Remove image
                </button>
              </>
            ) : (
              <label className="edit-image-upload">
                <ImagePlus size={23} />
                Add a photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  hidden
                />
              </label>
            )}
          </div>

          {error && (
            <p className="edit-post-error">{error}</p>
          )}

          <div className="edit-post-footer">
            <span>Update your vibes 💜</span>

            <button
              type="submit"
              className="edit-post-save"
              disabled={loading}
            >
              {loading ? (
                "Saving..."
              ) : (
                <>
                  Save Changes <Save size={17} />
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

export default EditPost;
