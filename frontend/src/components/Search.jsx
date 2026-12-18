
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search as SearchIcon,
  X,
  Users,
  Sparkles,
  LoaderCircle,
  UserPlus,
  UserCheck,
} from "lucide-react";
import API from "../api/axios";
import "./Search.css";

function Search({ token , onOpenProfile  }) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [followLoading, setFollowLoading] = useState({});

  // Search users
  useEffect(() => {
    if (!query.trim()) {
      setUsers([]);
      setLoading(false);
      setError("");
      return;
    }

    let isActive = true;

    const delaySearch = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const response = await API.get(
          `users/search/?username=${encodeURIComponent(query.trim())}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (isActive) {
          setUsers(
            (response.data.results || response.data).map((person) => ({
              ...person,
              is_following: person.is_following ?? false,
            }))
          );
        }
      } catch (err) {
        console.error("User search error:", err);

        if (isActive) {
          setError("Unable to search users. Please try again.");
          setUsers([]);
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }, 400);

    return () => {
      isActive = false;
      clearTimeout(delaySearch);
    };
  }, [query, token]);

  // Profile image URL
  const getImageUrl = (url) => {
    if (!url) return "";

    if (url.startsWith("http")) return url;

    return `${window.location.origin}${url}`;
  };

  // Clear search
  const clearSearch = () => {
    setQuery("");
    setUsers([]);
    setError("");
  };

  // Follow / Unfollow user
  const handleFollow = async (person) => {
    const userId = person.id;

    if (followLoading[userId]) return;

    setFollowLoading((prev) => ({
      ...prev,
      [userId]: true,
    }));

    try {
      if (person.is_following) {
        await API.delete(`users/follow/${userId}/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setUsers((prev) =>
          prev.map((user) =>
            user.id === userId
              ? {
                  ...user,
                  is_following: false,
                  followers_count: Math.max(
                    0,
                    (user.followers_count || 0) - 1
                  ),
                }
              : user
          )
        );
      } else {
        await API.post(
          `users/follow/${userId}/`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setUsers((prev) =>
          prev.map((user) =>
            user.id === userId
              ? {
                  ...user,
                  is_following: true,
                  followers_count: (user.followers_count || 0) + 1,
                }
              : user
          )
        );
      }
    } catch (err) {
      console.error("Follow action error:", err);
      alert(
        err.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setFollowLoading((prev) => ({
        ...prev,
        [userId]: false,
      }));
    }
  };

  return (
    <motion.section
      className="search-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="search-page-heading">
        <span className="search-eyebrow">
          <Sparkles size={14} />
          FIND YOUR PEOPLE
        </span>

        <h2>Discover people</h2>

        <p>Find friends and connect with your community.</p>
      </div>

      <div className="user-search-box">
        <SearchIcon size={22} />

        <input
          type="text"
          placeholder="Search by username..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {query && (
          <button
            className="clear-search-button"
            onClick={clearSearch}
            aria-label="Clear search"
          >
            <X size={19} />
          </button>
        )}
      </div>

      <div className="search-results-heading">
        <h3>{query.trim() ? "Search results" : "Discover"}</h3>

        {users.length > 0 && (
          <span>{users.length} users found</span>
        )}
      </div>

      <div className="search-results">
        {!query.trim() ? (
          <motion.div
            className="search-empty-state"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="search-empty-icon">
              <Users size={32} />
            </div>

            <h3>Find your people!</h3>

            <p>
              Type a username above to discover people on Vibely.
            </p>
          </motion.div>
        ) : loading ? (
          <div className="search-loading">
            <LoaderCircle size={28} />
            <p>Finding people...</p>
          </div>
        ) : error ? (
          <div className="search-empty-state">
            <p>{error}</p>
          </div>
        ) : users.length === 0 ? (
          <div className="search-empty-state">
            <div className="search-empty-icon">
              <SearchIcon size={30} />
            </div>

            <h3>No users found</h3>

            <p>Try searching with another username.</p>
          </div>
        ) : (
          <AnimatePresence>
            {users.map((person, index) => (
              <motion.div
                className="search-user-card"
                key={person.id}
                onClick={() => onOpenProfile?.(person)}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ scale: 1.01 }}
              >
                <div className="search-user-avatar">
                  {person.profile_picture ? (
                    <img
                      src={getImageUrl(person.profile_picture)}
                      alt={person.username}
                    />
                  ) : (
                    <span>
                      {person.username?.charAt(0).toUpperCase() || "U"}
                    </span>
                  )}
                </div>

                <div className="search-user-info">
                  <strong>{person.username}</strong>

                  <span>
                    {person.bio || "Vibely community member"}
                  </span>

                  <small>
                    {person.followers_count ?? 0} followers
                    {" · "}
                    {person.posts_count ?? 0} posts
                  </small>
                </div>

                <motion.button
                  className={`search-follow-button ${
                    person.is_following ? "following" : ""
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFollow(person);
                  }}
                  disabled={followLoading[person.id]}
                  whileTap={{ scale: 0.94 }}
                >
                  {followLoading[person.id] ? (
                    <LoaderCircle size={16} className="follow-spinner" />
                  ) : person.is_following ? (
                    <>
                      <UserCheck size={16} />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} />
                      Follow
                    </>
                  )}
                </motion.button>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </motion.section>
  );
}

export default Search;

