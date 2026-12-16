
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  Heart,
  MessageCircle,
  Compass,
  LoaderCircle,
} from "lucide-react";
import API from "../api/axios";
import "./Explore.css";

function Explore({ token, onOpenProfile }) {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedPost, setSelectedPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await API.get("posts/", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = response.data.results || response.data;
        setPosts(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Explore posts error:", err);
        setError("Unable to load posts. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchPosts();
  }, [token]);

  const filteredPosts = posts.filter((post) => {
    const query = search.toLowerCase();
    const username = String(
      post.author_username || post.username || ""
    ).toLowerCase();
    const caption = String(post.caption || post.content || "").toLowerCase();

    return username.includes(query) || caption.includes(query);
  });

  const getImageUrl = (url) => {
    if (!url) return "";
    return url.startsWith("http")
      ? url
      : `http://127.0.0.1:8000${url}`;
  };

  const handleOpenCreator = (post) => {
    if (!post.author || !post.author_username) {
      console.error("Creator details missing:", post);
      return;
    }

    if (!onOpenProfile) {
      console.error("onOpenProfile was not passed from App.jsx");
      return;
    }

    setSelectedPost(null);

    onOpenProfile({
      id: post.author,
      username: post.author_username,
    });
  };

  return (
    <div className="explore-page">
      <div className="explore-header">
        <div>
          <span className="explore-label">DISCOVER SOMETHING NEW</span>
          <h1>Explore</h1>
          <p>Find inspiration and discover amazing creators.</p>
        </div>

        <div className="explore-heading-icon">
          <Compass size={30} />
        </div>
      </div>

      <div className="explore-search">
        <Search size={20} />
        <input
          type="text"
          placeholder="Search posts, captions or creators..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button onClick={() => setSearch("")} aria-label="Clear search">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="explore-section-heading">
        <div>
          <h2>Discover posts</h2>
          <p>Explore what's happening on Vibely</p>
        </div>
        <span>{filteredPosts.length} posts</span>
      </div>

      {loading ? (
        <div className="explore-message">
          <LoaderCircle className="explore-loader" size={30} />
          <p>Discovering amazing posts...</p>
        </div>
      ) : error ? (
        <div className="explore-message">{error}</div>
      ) : filteredPosts.length === 0 ? (
        <div className="explore-message">
          <Compass size={35} />
          <h3>No posts found</h3>
          <p>Try another search or check back later.</p>
        </div>
      ) : (
        <div className="explore-grid">
          {filteredPosts.map((post, index) => (
            <motion.div
              key={post.id}
              className="explore-post"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.04, 0.4) }}
              onClick={() => setSelectedPost(post)}
            >
              {post.image ? (
                <img
                  src={getImageUrl(post.image)}
                  alt="Post"
                  loading="lazy"
                />
              ) : (
                <div className="explore-text-post">
                  <p>{post.caption || post.content || "A Vibely moment ✨"}</p>
                </div>
              )}

              <div className="explore-post-overlay">
                <span>
                  <Heart size={19} fill="currentColor" />
                  {post.likes_count ?? 0}
                </span>
                <span>
                  <MessageCircle size={19} />
                  {post.comments_count ?? 0}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {selectedPost && (
          <motion.div
            className="explore-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPost(null)}
          >
            <motion.div
              className="explore-modal"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="explore-modal-close"
                onClick={() => setSelectedPost(null)}
                aria-label="Close post"
              >
                <X size={21} />
              </button>

              {selectedPost.image && (
                <img
                  className="explore-modal-image"
                  src={getImageUrl(selectedPost.image)}
                  alt="Selected post"
                />
              )}

              <div className="explore-modal-details">
                <button
                  type="button"
                  className="explore-creator-link"
                  onClick={() => handleOpenCreator(selectedPost)}
                >
                  @{selectedPost.author_username ||
                    selectedPost.username ||
                    "Vibely user"}
                </button>

                <p>{selectedPost.caption || selectedPost.content}</p>

                <div className="explore-modal-stats">
                  <span>
                    <Heart size={17} />
                    {selectedPost.likes_count ?? 0} likes
                  </span>
                  <span>
                    <MessageCircle size={17} />
                    {selectedPost.comments_count ?? 0} comments
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Explore;

