
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  Pencil,
  X,
  Grid3X3,
  Image as ImageIcon,
  Sparkles,
} from "lucide-react";
import API from "../api/axios";
import FollowList from "./FollowList";
import "./Profile.css";

function Profile({ user, posts, token, onProfileUpdated }) {
  const [showEdit, setShowEdit] = useState(false);
  const [bio, setBio] = useState(user?.bio || "");
  const [picture, setPicture] = useState(null);
  const [preview, setPreview] = useState(
    user?.profile_picture || ""
  );
  const [saving, setSaving] = useState(false);

  const [showFollowList, setShowFollowList] = useState(false);
  const [followType, setFollowType] = useState("followers");

  useEffect(() => {
    setBio(user?.bio || "");
    setPreview(user?.profile_picture || "");
  }, [user]);

  const getImageUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${window.location.origin}${url}`;
  };

  const userPosts = posts.filter(
    (post) => String(post.author) === String(user?.id)
  );

  const openFollowList = (type) => {
    setFollowType(type);
    setShowFollowList(true);
  };

  const handlePictureChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setPicture(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append("bio", bio);

      if (picture) {
        formData.append("profile_picture", picture);
      }

      const response = await API.patch(
        "users/me/",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      onProfileUpdated(response.data);
      setShowEdit(false);
      setPicture(null);
    } catch (error) {
      console.error("Profile update error:", error);
      alert(
        error.response?.data?.detail ||
        "Could not update your profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.section
      className="profile-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="profile-page-heading">
        <div>
          <span className="profile-eyebrow">
            <Sparkles size={14} /> YOUR SPACE
          </span>
          <h2>My Profile</h2>
          <p>Your little corner of Vibely.</p>
        </div>
      </div>

      <div className="profile-card">
        <div className="profile-cover">
          <div className="cover-decoration">✦</div>
        </div>

        <div className="profile-details">
          <div className="profile-main-info">
            <div className="large-profile-avatar">
              {preview ? (
                <img
                  src={getImageUrl(preview)}
                  alt="Profile"
                />
              ) : (
                <span>
                  {user?.username?.charAt(0).toUpperCase() || "U"}
                </span>
              )}
            </div>

            <div className="profile-user-info">
              <h2>{user?.username || "User"}</h2>
              <p>@{user?.username || "user"}</p>
            </div>

            <button
              className="edit-profile-button"
              onClick={() => setShowEdit(true)}
            >
              <Pencil size={16} />
              Edit profile
            </button>
          </div>

          <p className="profile-bio">
            {user?.bio || "No bio yet. Tell people a little about yourself! ✨"}
          </p>

          <div className="profile-stats">
            <div>
              <strong>{user?.posts_count ?? userPosts.length}</strong>
              <span>Posts</span>
            </div>

            <button
              type="button"
              className="profile-stat-button"
              onClick={() => openFollowList("followers")}
            >
              <strong>{user?.followers_count ?? 0}</strong>
              <span>Followers</span>
            </button>

            <button
              type="button"
              className="profile-stat-button"
              onClick={() => openFollowList("following")}
            >
              <strong>{user?.following_count ?? 0}</strong>
              <span>Following</span>
            </button>
          </div>
        </div>
      </div>

      <div className="profile-posts-section">
        <div className="profile-posts-heading">
          <h3>
            <Grid3X3 size={19} />
            Your posts
          </h3>
          <span>{userPosts.length} posts shown</span>
        </div>

        {userPosts.length === 0 ? (
          <div className="profile-empty">
            <div className="profile-empty-icon">
              <ImageIcon size={30} />
            </div>
            <h3>Your gallery is waiting!</h3>
            <p>Share your first post and it will appear here.</p>
          </div>
        ) : (
          <div className="profile-post-grid">
            {userPosts.map((post, index) => (
              <motion.div
                className="profile-post-tile"
                key={post.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.06 }}
                whileHover={{ scale: 1.025 }}
              >
                {post.image ? (
                  <img
                    src={getImageUrl(post.image)}
                    alt="Your post"
                  />
                ) : (
                  <div className="profile-text-post">
                    <Sparkles size={22} />
                    <p>{post.content}</p>
                  </div>
                )}

                <div className="profile-post-overlay">
                  <span>♥ {post.like_count ?? 0}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showEdit && (
          <motion.div
            className="profile-edit-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowEdit(false)}
          >
            <motion.form
              className="profile-edit-modal"
              initial={{ opacity: 0, scale: 0.9, y: 25 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 25 }}
              onSubmit={handleSaveProfile}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="profile-edit-header">
                <div>
                  <h2>Edit profile</h2>
                  <p>Make your profile feel like you.</p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowEdit(false)}
                >
                  <X size={21} />
                </button>
              </div>

              <label className="profile-picture-upload">
                <div className="edit-avatar-preview">
                  {preview ? (
                    <img
                      src={getImageUrl(preview)}
                      alt="Preview"
                    />
                  ) : (
                    <span>
                      {user?.username?.charAt(0).toUpperCase() || "U"}
                    </span>
                  )}
                </div>

                <div>
                  <strong>Change profile picture</strong>
                  <p>Choose a picture from your device</p>
                </div>

                <Camera size={21} />

                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePictureChange}
                  hidden
                />
              </label>

              <label className="profile-form-label">
                Username
                <input
                  type="text"
                  value={user?.username || ""}
                  disabled
                />
              </label>

              <label className="profile-form-label">
                Bio
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write something about yourself..."
                  rows={4}
                  maxLength={300}
                />
              </label>

              <div className="profile-edit-actions">
                <button
                  type="button"
                  className="profile-cancel-button"
                  onClick={() => setShowEdit(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="profile-save-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {showFollowList && (
        <FollowList
          userId={user?.id}
          type={followType}
          token={token}
          onClose={() => setShowFollowList(false)}
        />
      )}
    </motion.section>
  );
}

export default Profile;

