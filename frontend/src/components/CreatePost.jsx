
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ImagePlus, Send, Sparkles, Trash2 } from "lucide-react";
import API from "../api/axios";
import "./CreatePost.css";

function CreatePost({ token, onClose, onPostCreated }) {
  const [caption, setCaption] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!image) {
      setPreview(null);
      return;
    }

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
  };

  const handlePublish = async (e) => {
    e.preventDefault();

    if (!caption.trim() && !image) {
      setError("Please write something or select an image.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("content", caption);

      if (image) {
        formData.append("image", image);
      }

      const response = await API.post("posts/", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      onPostCreated(response.data);
      onClose();
    } catch (err) {
      console.error("Error creating post:", err);

      setError(
        err.response?.data?.detail ||
        "Could not publish your post. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="create-post-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="create-post-modal"
          initial={{ opacity: 0, y: 35, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 35, scale: 0.9 }}
          transition={{ duration: 0.25 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="create-post-header">
            <div>
              <h2>Create a post ✨</h2>
              <p>Share something with your people.</p>
            </div>

            <button
              type="button"
              className="create-post-close"
              onClick={onClose}
            >
              <X size={21} />
            </button>
          </div>

          <form onSubmit={handlePublish}>
            <textarea
              className="create-post-caption"
              placeholder="What's happening in your world?"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={4}
              maxLength={2000}
            />

            <div className="caption-counter">
              {caption.length}/2000
            </div>

            {preview && (
              <div className="image-preview-container">
                <img
                  src={preview}
                  alt="Selected preview"
                  className="create-post-preview"
                />

                <button
                  type="button"
                  className="remove-preview"
                  onClick={() => setImage(null)}
                  title="Remove image"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            )}

            <label className="image-upload-button">
              <ImagePlus size={20} />
              Add a photo
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                hidden
              />
            </label>

            {error && (
              <p className="create-post-error">{error}</p>
            )}

            <div className="create-post-footer">
              <span>
                <Sparkles size={16} />
                Share your vibes!
              </span>

              <button
                type="submit"
                className="publish-button"
                disabled={
                  loading || (!caption.trim() && !image)
                }
              >
                {loading ? (
                  "Publishing..."
                ) : (
                  <>
                    Publish <Send size={17} />
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default CreatePost;
