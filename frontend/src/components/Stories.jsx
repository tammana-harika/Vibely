import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import API from "../api/axios";
import "./Stories.css";

const BACKEND_URL = "http://127.0.0.1:8000";

function getMediaUrl(url) {
  if (!url) return "";
  return url.startsWith("http") ? url : `${BACKEND_URL}${url}`;
}

function Stories({ token, userId }) {
  const [stories, setStories] = useState([]);
  const [selectedStory, setSelectedStory] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [media, setMedia] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const fetchStories = async () => {
    try {
      const response = await API.get("stories/", { headers });
      const data = response.data.results || response.data;
      setStories(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      console.error("Error fetching stories:", err);
      setError("Unable to load stories. Please refresh and try again.");
    }
  };

  useEffect(() => {
    if (token) fetchStories();
    // Fetch stories when the signed-in account changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Create and clean up the local preview URL whenever the selected file changes.
  useEffect(() => {
    if (!media) {
      setPreviewUrl("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(media);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [media]);

  const handleMediaChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (
      !file.type.startsWith("image/") &&
      !file.type.startsWith("video/")
    ) {
      setError("Please select an image or video.");
      event.target.value = "";
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError("File size must be 50 MB or smaller.");
      event.target.value = "";
      return;
    }

    setError("");
    setMedia(file);
  };

  const closeCreateModal = () => {
    if (loading) return;
    setShowCreate(false);
    setMedia(null);
    setCaption("");
    setError("");
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!media) {
      setError("Please select a photo or video.");
      return;
    }

    const formData = new FormData();
    formData.append("media", media);
    formData.append(
      "media_type",
      media.type.startsWith("video/") ? "video" : "image"
    );
    formData.append("caption", caption.trim());

    try {
      setLoading(true);
      setError("");

      await API.post("stories/", formData, { headers });

      setMedia(null);
      setCaption("");
      setShowCreate(false);
      await fetchStories();
    } catch (err) {
      console.error("Story upload failed:", err.response?.data || err);
      const responseData = err.response?.data;
      setError(
        responseData?.media?.[0] ||
          responseData?.detail ||
          responseData?.non_field_errors?.[0] ||
          "Story upload failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const openStory = (story) => {
    setSelectedStory(story);
    setProgress(0);
  };

  // Update the progress bar and automatically move to the next story.
  useEffect(() => {
    if (!selectedStory) return undefined;

    const duration = selectedStory.media_type === "video" ? 15000 : 5000;
    const startedAt = Date.now();

    const progressTimer = setInterval(() => {
      const percentage = Math.min(
        ((Date.now() - startedAt) / duration) * 100,
        100
      );
      setProgress(percentage);
    }, 50);

    const advanceTimer = setTimeout(() => {
      const currentIndex = stories.findIndex(
        (story) => story.id === selectedStory.id
      );
      const nextStory = stories[currentIndex + 1];

      if (nextStory) {
        setSelectedStory(nextStory);
        setProgress(0);
      } else {
        setSelectedStory(null);
      }
    }, duration);

    return () => {
      clearInterval(progressTimer);
      clearTimeout(advanceTimer);
    };
  }, [selectedStory, stories]);

  const changeStory = (direction) => {
    if (!selectedStory) return;

    const index = stories.findIndex(
      (story) => story.id === selectedStory.id
    );
    const nextIndex = index + direction;

    if (nextIndex >= 0 && nextIndex < stories.length) {
      setSelectedStory(stories[nextIndex]);
      setProgress(0);
    } else {
      setSelectedStory(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedStory || deleting) return;
    if (!window.confirm("Delete this story?")) return;

    try {
      setDeleting(true);
      await API.delete(`stories/${selectedStory.id}/`, { headers });

      setStories((previous) =>
        previous.filter((story) => story.id !== selectedStory.id)
      );
      setSelectedStory(null);
      setProgress(0);
      setError("");
    } catch (err) {
      console.error("Story deletion failed:", err.response?.data || err);
      setError(
        err.response?.data?.detail || "Unable to delete this story."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="stories-section">
      <div className="stories-heading">
        <div>
          <h3>Your Stories</h3>
          <p>Share a moment with your people ✨</p>
        </div>

        <button
          className="add-story-button"
          type="button"
          onClick={() => {
            setError("");
            setShowCreate(true);
          }}
        >
          <Plus size={17} /> Add Story
        </button>
      </div>

      <div className="stories-list">
        <button
          className="story-item add-story-item"
          type="button"
          onClick={() => {
            setError("");
            setShowCreate(true);
          }}
        >
          <div className="story-avatar add-story-avatar">
            <Plus size={25} />
          </div>
          <span>Your story</span>
        </button>

        {stories.map((story) => (
          <button
            className="story-item"
            key={story.id}
            type="button"
            onClick={() => openStory(story)}
          >
            <div className="story-avatar">
              {story.media_type === "image" ? (
                <img src={getMediaUrl(story.media)} alt="" />
              ) : (
                <video src={getMediaUrl(story.media)} muted />
              )}
            </div>
            <span>@{story.username}</span>
          </button>
        ))}
      </div>

      {error && !showCreate && (
        <p className="stories-error">{error}</p>
      )}

      <AnimatePresence>
        {showCreate && (
          <motion.div
            className="story-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCreateModal}
          >
            <motion.form
              className="story-create-modal"
              onSubmit={handleUpload}
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="story-close"
                onClick={closeCreateModal}
                disabled={loading}
                aria-label="Close story creator"
              >
                <X />
              </button>

              <h2>Create a Story ✨</h2>
              <p>Share your favourite moment.</p>

              <label className="story-upload-area">
                <ImagePlus size={35} />
                <span>
                  {media ? media.name : "Choose a photo or video"}
                </span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleMediaChange}
                  hidden
                />
              </label>

              {previewUrl && media && (
                <div className="story-preview">
                  {media.type.startsWith("image/") ? (
                    <img src={previewUrl} alt="Story preview" />
                  ) : (
                    <video src={previewUrl} controls />
                  )}
                </div>
              )}

              <textarea
                placeholder="Write a caption..."
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                maxLength={250}
              />

              {error && <p className="stories-error">{error}</p>}

              <button
                type="submit"
                className="story-submit-button"
                disabled={loading || !media}
              >
                {loading ? (
                  <>
                    <LoaderCircle className="spin" size={18} />
                    Uploading...
                  </>
                ) : (
                  "Share Story"
                )}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedStory && (
          <motion.div
            className="story-viewer-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedStory(null)}
          >
            <motion.div
              className="story-viewer"
              onClick={(event) => event.stopPropagation()}
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
            >
              <div className="story-progress-track">
                <div
                  className="story-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="story-viewer-header">
                <strong>@{selectedStory.username}</strong>

                <div className="story-viewer-actions">
                  {String(selectedStory.user) === String(userId) && (
                    <button
                      type="button"
                      onClick={handleDelete}
                      title="Delete story"
                      aria-label="Delete story"
                      disabled={deleting}
                    >
                      {deleting ? (
                        <LoaderCircle className="spin" size={18} />
                      ) : (
                        <Trash2 size={18} />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedStory(null)}
                    aria-label="Close story"
                  >
                    <X />
                  </button>
                </div>
              </div>

              {selectedStory.media_type === "video" ? (
                <video
                  src={getMediaUrl(selectedStory.media)}
                  autoPlay
                  playsInline
                  controls
                />
              ) : (
                <img
                  src={getMediaUrl(selectedStory.media)}
                  alt="Story"
                />
              )}

              {selectedStory.caption && (
                <p className="story-caption">
                  {selectedStory.caption}
                </p>
              )}

              <button
                className="story-navigation story-previous"
                type="button"
                onClick={() => changeStory(-1)}
                aria-label="Previous story"
              >
                <ChevronLeft />
              </button>

              <button
                className="story-navigation story-next"
                type="button"
                onClick={() => changeStory(1)}
                aria-label="Next story"
              >
                <ChevronRight />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Stories;
