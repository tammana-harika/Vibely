
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home,
  Search,
  Compass,
  Heart,
  MessageCircle,
  Bell,
  PlusSquare,
  User,
  Settings,
  Send,
  MoreHorizontal,
  Sparkles,
  X,
  Pencil,
  Trash2,
} from "lucide-react";

import Auth from "./components/Auth";
import CreatePost from "./components/CreatePost";
import EditPost from "./components/EditPost";
import Profile from "./components/Profile";
import SearchPage from "./components/Search";
import Explore from "./components/Explore";
import PublicProfile from "./components/PublicProfile";
import Notifications from "./components/Notifications";
import Stories from "./components/Stories";
import SettingsPage from "./components/Settings";

import "./App.css";
import API from "./api/axios";

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("access")
  );

  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState("Home");
  const [loadingPosts, setLoadingPosts] = useState(true);

  const [publicProfileUser, setPublicProfileUser] = useState(null);
  const [profileReturnTab, setProfileReturnTab] = useState("Search");

  const [unreadNotificationsCount, setUnreadNotificationsCount] =
    useState(0);

  const [latestNotificationEvent, setLatestNotificationEvent] =
    useState(null);

  const [toastNotification, setToastNotification] = useState(null);

  const [showCreatePost, setShowCreatePost] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [openMenuPostId, setOpenMenuPostId] = useState(null);

  // Comment states
  const [selectedPost, setSelectedPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingText, setEditingText] = useState("");

  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await API.get("users/me/", {
          headers: authHeaders,
        });

        setUser(response.data);
      } catch (error) {
        console.error("Error fetching profile:", error);
      }
    };

    if (token) {
      fetchProfile();
    } else {
      setUser(null);
    }
  }, [token]);

  // Fetch posts
  useEffect(() => {
    const fetchPosts = async () => {
      setLoadingPosts(true);

      try {
        const response = await API.get("posts/", {
          headers: authHeaders,
        });

        const fetchedPosts = response.data.results || [];

        setPosts(
          fetchedPosts.map((post) => ({
            ...post,
            liked: post.liked_by_user ?? false,
          }))
        );
      } catch (error) {
        console.error("Error fetching posts:", error);
      } finally {
        setLoadingPosts(false);
      }
    };

    if (token) {
      fetchPosts();
    } else {
      setPosts([]);
      setLoadingPosts(false);
    }
  }, [token]);

  // Fetch unread notification count
  useEffect(() => {
    if (!token) {
      setUnreadNotificationsCount(0);
      return;
    }

    let isActive = true;

    const fetchUnreadCount = async () => {
      try {
        const response = await API.get(
          "notifications/unread-count/",
          { headers: authHeaders }
        );

        if (isActive) {
          const count =
            response.data.unread_notifications_count ??
            response.data.unread_count ??
            response.data.count ??
            0;

          setUnreadNotificationsCount(count);
        }
      } catch (error) {
        console.error(
          "Error fetching unread notification count:",
          error
        );
      }
    };

    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 30000);

    return () => {
      isActive = false;
      clearInterval(interval);
    };
  }, [token]);

  // REAL-TIME WEBSOCKET NOTIFICATIONS
  useEffect(() => {
    if (!token) return;
    const WS_URL = `${window.location.protocol === "https:" ? "wss" :
    "ws"}://${window.location.host}`;
    const socket = new WebSocket(
      `${WS_URL}/ws/notifications/?token=${encodeURIComponent(token)}`
    );

    socket.onopen = () => {
      console.log("Vibely notification WebSocket connected.");
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "notification" && data.notification) {
          console.log("New real-time notification:", data.notification);

          setLatestNotificationEvent({
            notification: data.notification,
            receivedAt: Date.now(),
          });

          if (!data.notification.is_read) {
            setUnreadNotificationsCount((previous) => previous + 1);
          }
        }
      } catch (error) {
        console.error("Error reading WebSocket notification:", error);
      }
    };

    socket.onerror = (error) => {
      console.error("Notification WebSocket error:", error);
    };

    socket.onclose = () => {
      console.log("Vibely notification WebSocket disconnected.");
    };

    return () => {
      socket.close();
    };
  }, [token]);

  // SHOW ANIMATED TOAST FOR NEW NOTIFICATIONS
  useEffect(() => {
    const notification = latestNotificationEvent?.notification;

    if (!notification) return;

    setToastNotification(notification);

    const timeout = setTimeout(() => {
      setToastNotification(null);
    }, 5000);

    return () => clearTimeout(timeout);
  }, [latestNotificationEvent]);

  // Open notifications page from toast
  const handleToastClick = () => {
    setActiveTab("Notifications");
    setPublicProfileUser(null);
    setToastNotification(null);
  };

  // Open a public profile
  const handleOpenPublicProfile = (person, returnTab = "Search") => {
    setPublicProfileUser(person);
    setProfileReturnTab(returnTab);
    setActiveTab("PublicProfile");
  };

  // Return to the previous page
  const handleBackToSearch = () => {
    setPublicProfileUser(null);
    setActiveTab(profileReturnTab);
  };

  // Close comments
  const closeComments = () => {
    setSelectedPost(null);
    setComments([]);
    setCommentText("");
    setEditingCommentId(null);
    setEditingText("");
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");

    setToken(null);
    setUser(null);
    setPosts([]);
    setPublicProfileUser(null);
    setUnreadNotificationsCount(0);
    setLatestNotificationEvent(null);
    setToastNotification(null);
    setShowCreatePost(false);
    setEditingPost(null);
    setOpenMenuPostId(null);
    closeComments();
    setActiveTab("Home");
  };

  // Open create post popup
  const openCreatePost = () => {
    setShowCreatePost(true);
  };

  // Add newly created post
  const handlePostCreated = (newPost) => {
    setPosts((currentPosts) => [
      {
        ...newPost,
        liked: newPost.liked_by_user ?? false,
      },
      ...currentPosts,
    ]);

    setActiveTab("Home");

    setUser((currentUser) =>
      currentUser
        ? {
            ...currentUser,
            posts_count: (currentUser.posts_count || 0) + 1,
          }
        : currentUser
    );
  };

  // Update edited post
  const handlePostUpdated = (updatedPost) => {
    setPosts((currentPosts) =>
      currentPosts.map((post) =>
        post.id === updatedPost.id
          ? {
              ...updatedPost,
              liked:
                updatedPost.liked_by_user ?? post.liked,
            }
          : post
      )
    );

    setEditingPost(null);
    setOpenMenuPostId(null);
  };

  // Update profile after editing
  const handleProfileUpdated = (updatedUser) => {
    setUser(updatedUser);
  };

  // Delete post
  const handleDeletePost = async (postId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`posts/${postId}/`, {
        headers: authHeaders,
      });

      setPosts((currentPosts) =>
        currentPosts.filter((post) => post.id !== postId)
      );

      setOpenMenuPostId(null);

      setUser((currentUser) =>
        currentUser
          ? {
              ...currentUser,
              posts_count: Math.max(
                0,
                (currentUser.posts_count || 0) - 1
              ),
            }
          : currentUser
      );
    } catch (error) {
      console.error("Error deleting post:", error);

      alert(
        error.response?.data?.detail ||
          "Could not delete the post. Please try again."
      );
    }
  };

  // Like and unlike posts
  const toggleLike = async (id) => {
    const post = posts.find((p) => p.id === id);

    if (!post) return;

    try {
      if (post.liked) {
        await API.delete(`posts/${id}/like/`, {
          headers: authHeaders,
        });
      } else {
        await API.post(
          `posts/${id}/like/`,
          {},
          { headers: authHeaders }
        );
      }

      setPosts((currentPosts) =>
        currentPosts.map((p) =>
          p.id === id
            ? {
                ...p,
                liked: !post.liked,
                like_count:
                  (p.like_count ?? 0) +
                  (post.liked ? -1 : 1),
              }
            : p
        )
      );
    } catch (error) {
      console.error("Error updating like:", error);
    }
  };

  // Fetch comments
  const fetchComments = async (postId) => {
    setLoadingComments(true);

    try {
      const response = await API.get(
        `posts/${postId}/comments/`,
        { headers: authHeaders }
      );

      const fetchedComments =
        response.data.results || response.data;

      setComments(fetchedComments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      setComments([]);
    } finally {
      setLoadingComments(false);
    }
  };

  // Open comments
  const openComments = async (post) => {
    setSelectedPost(post);
    setComments([]);
    setCommentText("");
    setEditingCommentId(null);

    await fetchComments(post.id);
  };

  // Add comment
  const handleAddComment = async (e) => {
    e.preventDefault();

    if (!commentText.trim() || !selectedPost) return;

    setSubmittingComment(true);

    try {
      await API.post(
        `posts/${selectedPost.id}/comments/`,
        { content: commentText.trim() },
        { headers: authHeaders }
      );

      setCommentText("");
      await fetchComments(selectedPost.id);
    } catch (error) {
      console.error("Error adding comment:", error);
      alert("Could not add your comment. Please try again.");
    } finally {
      setSubmittingComment(false);
    }
  };

  // Edit comment
  const startEditingComment = (comment) => {
    setEditingCommentId(comment.id);
    setEditingText(comment.content);
  };

  const handleUpdateComment = async (commentId) => {
    if (!editingText.trim() || !selectedPost) return;

    try {
      await API.patch(
        `posts/comments/${commentId}/`,
        { content: editingText.trim() },
        { headers: authHeaders }
      );

      setEditingCommentId(null);
      setEditingText("");

      await fetchComments(selectedPost.id);
    } catch (error) {
      console.error("Error updating comment:", error);
      alert("Could not update your comment.");
    }
  };

  // Delete comment
  const handleDeleteComment = async (commentId) => {
    if (!selectedPost) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this comment?"
      )
    ) {
      return;
    }

    try {
      await API.delete(
        `posts/comments/${commentId}/`,
        { headers: authHeaders }
      );

      setComments((currentComments) =>
        currentComments.filter(
          (comment) => comment.id !== commentId
        )
      );
    } catch (error) {
      console.error("Error deleting comment:", error);
      alert("Could not delete your comment.");
    }
  };

  if (!token) {
    return <Auth onLogin={setToken} />;
  }

  const navItems = [
    { name: "Home", icon: Home },
    { name: "Search", icon: Search },
    { name: "Explore", icon: Compass },
    { name: "Notifications", icon: Bell },
    { name: "Create Post", icon: PlusSquare },
    { name: "Profile", icon: User },
  ];

  return (
    <div className="app">

      {/* SIDEBAR */}
      <motion.aside
        className="sidebar"
        initial={{ x: -60, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="logo">
          vibe<span>ly.</span>
        </h1>

        <div className="sidebar-profile">
          <div className="profile-avatar">
            {user?.username?.charAt(0).toUpperCase() || "U"}
          </div>

          <div>
            <h3>{user ? user.username : "Loading..."}</h3>
            <p>@{user ? user.username : "user"}</p>
          </div>
        </div>

        <nav className="navigation">
          {navItems.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${
                activeTab === name ? "active" : ""
              }`}
              onClick={() => {
                if (name === "Create Post") {
                  openCreatePost();
                } else {
                  setActiveTab(name);

                  if (name !== "Search") {
                    setPublicProfileUser(null);
                  }
                }
              }}
            >
              <Icon size={21} />
              <span>{name}</span>

              {name === "Notifications" &&
                unreadNotificationsCount > 0 && (
                  <span className="notification-count-badge">
                    {unreadNotificationsCount > 99
                      ? "99+"
                      : unreadNotificationsCount}
                  </span>
                )}
            </button>
          ))}
        </nav>

        <button
          className={`settings-button ${activeTab === "Settings" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("Settings");
            setPublicProfileUser(null);
          }}
        >
          <Settings size={20} />
          Settings
        </button>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Log out
        </button>
      </motion.aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* TOPBAR */}
        <header className="topbar">
          <div>
            <h2>
              {activeTab === "Profile"
                ? "Your Profile 💜"
                : activeTab === "PublicProfile"
                ? `${publicProfileUser?.username || "User"}'s Profile 💜`
                : activeTab === "Search"
                ? "Find your people 🔎"
                : activeTab === "Explore"
                ? "Explore Vibely ✨"
                : activeTab === "Notifications"
                ? "Your Notifications 🔔"
                : activeTab === "Settings"
                ? "Settings ⚙️"
                : `Good morning, ${user?.username || "there"}! 👋`}
            </h2>

            <p>
              {activeTab === "Profile"
                ? "Make your space uniquely yours."
                : activeTab === "PublicProfile"
                ? "Discover their world on Vibely."
                : activeTab === "Search"
                ? "Discover and connect with the Vibely community."
                : activeTab === "Explore"
                ? "Discover posts and find inspiration."
                : activeTab === "Notifications"
                ? "Stay updated with your Vibely community."
                : activeTab === "Settings"
                ? "Manage your account and personalize Vibely."
                : "Let's see what's happening today."}
            </p>
          </div>

          <button
            className="icon-button"
            onClick={() => {
              setActiveTab("Notifications");
              setPublicProfileUser(null);
            }}
            aria-label="Open notifications"
          >
            <Bell size={21} />

            {unreadNotificationsCount > 0 && (
              <span className="top-notification">
                {unreadNotificationsCount > 99
                  ? "99+"
                  : unreadNotificationsCount}
              </span>
            )}
          </button>
        </header>

        {/* PAGE CONTENT */}
        {activeTab === "Profile" ? (
          <Profile
            user={user}
            posts={posts}
            token={token}
            onProfileUpdated={handleProfileUpdated}
          />
        ) : activeTab === "Search" ? (
          <SearchPage
            token={token}
            onOpenProfile={(person) =>
              handleOpenPublicProfile(person, "Search")
            }
          />
        ) : activeTab === "Explore" ? (
          <Explore
            token={token}
            onOpenProfile={(person) =>
              handleOpenPublicProfile(person, "Explore")
            }
          />
        ) : activeTab === "PublicProfile" && publicProfileUser ? (
          <PublicProfile
            profileUser={publicProfileUser}
            token={token}
            onBack={handleBackToSearch}
          />
        ) : activeTab === "Notifications" ? (
          <Notifications
            token={token}
            newNotificationEvent={latestNotificationEvent}
            onUnreadCountChange={setUnreadNotificationsCount}
          />
        ) : activeTab === "Settings" ? (
          <SettingsPage
            user={user}
            onOpenProfile={() => setActiveTab("Profile")}
            onLogout={handleLogout}
          />
        ) : (

          /* HOME PAGE */
          <>
            {/* WELCOME BANNER */}
            <section className="welcome-banner">
              <div>
                <span className="eyebrow">
                  <Sparkles size={14} />
                  YOUR DAILY DOSE OF VIBES
                </span>

                <h2>
                  Share your world.
                  <br />
                  Find your people.
                </h2>

                <p>
                  Every moment deserves to be shared.
                </p>

                <button
                  className="banner-button"
                  onClick={openCreatePost}
                >
                  <PlusSquare size={17} />
                  Create a post
                </button>
              </div>

              <div className="banner-decoration">✦</div>
            </section>

            {/* STORIES */}
            <Stories token={token} userId={user?.id} />

            {/* POST FEED */}
            <section className="feed-section">
              <div className="section-heading">
                <h3>Your feed</h3>
                <span className="feed-label">
                  LATEST POSTS
                </span>
              </div>

              {loadingPosts ? (
                <div className="empty-feed">
                  <Sparkles size={30} />
                  <h3>Loading posts...</h3>
                </div>
              ) : posts.length === 0 ? (
                <div className="empty-feed">
                  <Sparkles size={30} />
                  <h3>No posts yet!</h3>
                  <p>
                    Be the first to share something with your people.
                  </p>
                </div>
              ) : (
                posts.map((post, index) => {
                  const isOwner =
                    user &&
                    String(post.author) === String(user.id);

                  return (
                    <motion.article
                      className="post-card"
                      key={post.id}
                      initial={{ opacity: 0, y: 25 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.15 }}
                    >
                      {/* POST HEADER */}
                      <div className="post-header">
                        <div className="post-avatar">
                          {post.author_username
                            ?.charAt(0)
                            .toUpperCase() || "U"}
                        </div>

                        <div className="post-user">
                          <h4>
                            {post.author_username || "User"}
                          </h4>

                          <p>
                            {post.created_at
                              ? new Date(
                                  post.created_at
                                ).toLocaleDateString()
                              : ""}
                          </p>
                        </div>

                        {isOwner && (
                          <div className="post-menu-wrapper">
                            <button
                              className="more-button"
                              onClick={() =>
                                setOpenMenuPostId(
                                  openMenuPostId === post.id
                                    ? null
                                    : post.id
                                )
                              }
                              aria-label="Post options"
                            >
                              <MoreHorizontal />
                            </button>

                            <AnimatePresence>
                              {openMenuPostId === post.id && (
                                <motion.div
                                  className="post-options-menu"
                                  initial={{
                                    opacity: 0,
                                    y: -8,
                                  }}
                                  animate={{
                                    opacity: 1,
                                    y: 0,
                                  }}
                                  exit={{
                                    opacity: 0,
                                    y: -8,
                                  }}
                                >
                                  <button
                                    onClick={() => {
                                      setEditingPost(post);
                                      setOpenMenuPostId(null);
                                    }}
                                  >
                                    <Pencil size={16} />
                                    Edit post
                                  </button>

                                  <button
                                    className="delete-post-option"
                                    onClick={() =>
                                      handleDeletePost(post.id)
                                    }
                                  >
                                    <Trash2 size={16} />
                                    Delete post
                                  </button>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                      </div>

                      {/* POST CONTENT */}
                      <p className="post-caption">
                        <strong>
                          {post.author_username || "User"}
                        </strong>{" "}
                        {post.content}
                      </p>

                      {/* POST IMAGE */}
                      {post.image && (
                        <img
                          className="post-image"
                          src={post.image}
                          alt="Post"
                        />
                      )}

                      {/* POST ACTIONS */}
                      <div className="post-actions">
                        <div className="action-group">
                          <button
                            className={`action-button ${
                              post.liked ? "liked" : ""
                            }`}
                            onClick={() => toggleLike(post.id)}
                          >
                            <Heart
                              size={23}
                              fill={
                                post.liked
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>

                          <button
                            className="action-button"
                            onClick={() => openComments(post)}
                          >
                            <MessageCircle size={23} />
                          </button>

                          <button className="action-button">
                            <Send size={22} />
                          </button>
                        </div>

                        <button className="action-button">
                          <PlusSquare size={22} />
                        </button>
                      </div>

                      <p className="likes-count">
                        {post.like_count ?? 0} likes
                      </p>

                      <button
                        className="comments-link"
                        onClick={() => openComments(post)}
                      >
                        View all comments
                      </button>
                    </motion.article>
                  );
                })
              )}
            </section>
          </>
        )}
      </main>

      {/* RIGHT PANEL */}
      <aside className="right-panel">
        <div className="right-heading">
          <h3>Trending today</h3>
          <Sparkles size={19} />
        </div>

        <div className="trend-card">
          <span>#1 TRENDING</span>
          <h3>#GoodVibesOnly</h3>
          <p>2.4k posts today</p>
        </div>

        <div className="suggestions">
          <h3>People you may know</h3>

          {["Olivia", "James", "Mia"].map((person) => (
            <div className="suggestion" key={person}>
              <div className="suggestion-avatar">
                {person[0]}
              </div>

              <div className="suggestion-info">
                <h4>{person}</h4>
                <p>Suggested for you</p>
              </div>

              <button className="follow-button">
                Follow
              </button>
            </div>
          ))}
        </div>

        <p className="footer-text">
          About · Help · Privacy · Terms
          <br />
          © 2026 Vibely
        </p>
      </aside>

      {/* CREATE POST POPUP */}
      <AnimatePresence>
        {showCreatePost && (
          <CreatePost
            token={token}
            onClose={() => setShowCreatePost(false)}
            onPostCreated={handlePostCreated}
          />
        )}
      </AnimatePresence>

      {/* EDIT POST POPUP */}
      <AnimatePresence>
        {editingPost && (
          <EditPost
            post={editingPost}
            token={token}
            onClose={() => setEditingPost(null)}
            onPostUpdated={handlePostUpdated}
          />
        )}
      </AnimatePresence>

      {/* COMMENTS POPUP */}
      <AnimatePresence>
        {selectedPost && (
          <motion.div
            className="comments-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeComments}
          >
            <motion.div
              className="comments-modal"
              initial={{
                opacity: 0,
                scale: 0.85,
                y: 35,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.85,
                y: 35,
              }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="comments-modal-header">
                <div>
                  <h2>Comments</h2>
                  <p>Join the conversation 💜</p>
                </div>

                <button
                  className="comments-close"
                  onClick={closeComments}
                  aria-label="Close comments"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="comments-post-preview">
                <div className="post-avatar">
                  {selectedPost.author_username
                    ?.charAt(0)
                    .toUpperCase() || "U"}
                </div>

                <div>
                  <strong>
                    {selectedPost.author_username}
                  </strong>
                  <p>{selectedPost.content}</p>
                </div>
              </div>

              <div className="comments-list">
                {loadingComments ? (
                  <div className="comments-empty">
                    <Sparkles size={25} />
                    <p>Loading comments...</p>
                  </div>
                ) : comments.length === 0 ? (
                  <div className="comments-empty">
                    <MessageCircle size={30} />
                    <h3>No comments yet</h3>
                    <p>
                      Be the first to share your thoughts!
                    </p>
                  </div>
                ) : (
                  comments.map((comment) => {
                    const isCommentOwner =
                      user &&
                      String(comment.user) === String(user.id);

                    return (
                      <div
                        className="comment-item"
                        key={comment.id}
                      >
                        <div className="comment-avatar">
                          {comment.username
                            ?.charAt(0)
                            .toUpperCase() || "U"}
                        </div>

                        <div className="comment-content">
                          <div className="comment-bubble">
                            <strong>
                              {comment.username}
                            </strong>

                            {editingCommentId === comment.id ? (
                              <div className="edit-comment-form">
                                <textarea
                                  value={editingText}
                                  onChange={(e) =>
                                    setEditingText(e.target.value)
                                  }
                                  rows={2}
                                />

                                <div className="edit-comment-actions">
                                  <button
                                    onClick={() =>
                                      handleUpdateComment(comment.id)
                                    }
                                  >
                                    Save
                                  </button>

                                  <button
                                    onClick={() => {
                                      setEditingCommentId(null);
                                      setEditingText("");
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p>{comment.content}</p>
                            )}
                          </div>

                          <div className="comment-meta">
                            <span>
                              {comment.created_at
                                ? new Date(
                                    comment.created_at
                                  ).toLocaleString()
                                : ""}
                            </span>

                            {isCommentOwner &&
                              editingCommentId !== comment.id && (
                                <div className="comment-controls">
                                  <button
                                    onClick={() =>
                                      startEditingComment(comment)
                                    }
                                    title="Edit comment"
                                  >
                                    <Pencil size={14} />
                                  </button>

                                  <button
                                    onClick={() =>
                                      handleDeleteComment(comment.id)
                                    }
                                    title="Delete comment"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                className="add-comment-form"
                onSubmit={handleAddComment}
              >
                <div className="comment-avatar current-user-avatar">
                  {user?.username?.charAt(0).toUpperCase() || "U"}
                </div>

                <input
                  type="text"
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) =>
                    setCommentText(e.target.value)
                  }
                  disabled={submittingComment}
                />

                <button
                  type="submit"
                  disabled={
                    !commentText.trim() || submittingComment
                  }
                >
                  {submittingComment ? (
                    "..."
                  ) : (
                    <Send size={19} />
                  )}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* REAL-TIME NOTIFICATION TOAST */}
      <AnimatePresence>
        {toastNotification && (
          <motion.div
            className="notification-toast"
            role="button"
            tabIndex={0}
            aria-label="Open new notification"
            initial={{ opacity: 0, x: 80, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80, scale: 0.9 }}
            transition={{ duration: 0.3 }}
            onClick={handleToastClick}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleToastClick();
              }
            }}
          >
            <div className="notification-toast-icon">
              {toastNotification.notification_type === "like" ? (
                <Heart size={21} fill="currentColor" />
              ) : toastNotification.notification_type === "comment" ? (
                <MessageCircle size={21} />
              ) : (
                <Bell size={21} />
              )}
            </div>

            <div className="notification-toast-content">
              <strong>New notification</strong>
              <p>
                {toastNotification.message ||
                  `${toastNotification.sender_username || "Someone"} interacted with you.`}
              </p>
              <span>Tap to view</span>
            </div>

            <button
              className="notification-toast-close"
              aria-label="Dismiss notification"
              onClick={(e) => {
                e.stopPropagation();
                setToastNotification(null);
              }}
            >
              <X size={17} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;











