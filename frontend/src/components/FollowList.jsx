
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Users, UserRound, LoaderCircle } from "lucide-react";
import API from "../api/axios";
import "./FollowList.css";

function FollowList({ userId, type, token, onClose }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError("");

        const endpoint =
          type === "followers"
            ? `users/followers/${userId}/`
            : `users/following/${userId}/`;

        const response = await API.get(endpoint, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setUsers(response.data.results || response.data);
      } catch (err) {
        console.error("Error fetching users:", err);
        setError("Unable to load users. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    if (userId && token) {
      fetchUsers();
    }
  }, [userId, type, token]);

  const getUsername = (item) =>
    type === "followers"
      ? item.follower_username
      : item.following_username;

  return (
    <AnimatePresence>
      <motion.div
        className="follow-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="follow-modal"
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="follow-header">
            <div className="follow-heading">
              <Users size={21} />
              <h2>
                {type === "followers" ? "Followers" : "Following"}
              </h2>
            </div>

            <button className="follow-close" onClick={onClose}>
              <X size={20} />
            </button>
          </div>

          <div className="follow-list">
            {loading ? (
              <div className="follow-message">
                <LoaderCircle className="follow-loader" size={28} />
                <p>Loading users...</p>
              </div>
            ) : error ? (
              <div className="follow-message">
                <p>{error}</p>
              </div>
            ) : users.length === 0 ? (
              <div className="follow-message">
                <UserRound size={35} />
                <p>
                  {type === "followers"
                    ? "No followers yet."
                    : "Not following anyone yet."}
                </p>
              </div>
            ) : (
              users.map((item) => {
                const username = getUsername(item);

                return (
                  <motion.div
                    className="follow-user"
                    key={item.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <div className="follow-avatar">
                      {username?.charAt(0).toUpperCase()}
                    </div>

                    <div className="follow-user-info">
                      <strong>{username}</strong>
                      <span>@{username}</span>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default FollowList;
