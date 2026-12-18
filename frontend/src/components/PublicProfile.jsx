
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Grid3X3,
  UserPlus,
  UserCheck,
  Sparkles,
  LoaderCircle,
  Heart,
  MessageCircle,
  Send,
  X,
  Ban,
  ShieldCheck,
} from "lucide-react";
import API from "../api/axios";
import "./PublicProfile.css";

function PublicProfile({ profileUser, token, onBack }) {
  const [profile, setProfile] = useState(profileUser);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);

  // Block / unblock state
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);

  // Post popup state
  const [selectedPost, setSelectedPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const [commentsError, setCommentsError] = useState("");

  useEffect(() => {
    setProfile(profileUser);
    setIsBlocked(false);
  }, [profileUser]);

  // Check whether the current user has blocked this profile
  useEffect(() => {
    let isActive = true;

    const checkBlockStatus = async () => {
      try {
        const response = await API.get("users/blocked/", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const blockedUsers = response.data.results || response.data;

        const alreadyBlocked = blockedUsers.some(
          (item) => String(item.blocked) === String(profileUser.id)
        );

        if (isActive) {
          setIsBlocked(alreadyBlocked);
        }
      } catch (error) {
        console.error("Could not check block status:", error);
      }
    };

    if (profileUser?.id && token) {
      checkBlockStatus();
    }

    return () => {
      isActive = false;
    };
  }, [profileUser?.id, token]);

  // Fetch this user's posts
  useEffect(() => {
    let isActive = true;

    const fetchUserPosts = async () => {
      if (isBlocked) {
        setPosts([]);
        setLoadingPosts(false);
        return;
      }

      setLoadingPosts(true);

      try {
        let url = "posts/";
        let allPosts = [];

        while (url) {
          const response = await API.get(url, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          const pagePosts = response.data.results || response.data;
          allPosts = [...allPosts, ...pagePosts];
          url = response.data.next || null;
        }

        if (isActive) {
          setPosts(
            allPosts
              .filter(
                (post) =>
                  String(post.author) === String(profileUser.id)
              )
              .map((post) => ({
                ...post,
                liked: post.liked_by_user ?? false,
              }))
          );
        }
      } catch (error) {
        console.error("Error fetching user posts:", error);
      } finally {
        if (isActive) {
          setLoadingPosts(false);
        }
      }
    };

    if (profileUser?.id && token) {
      fetchUserPosts();
    }

    return () => {
      isActive = false;
    };
  }, [profileUser?.id, token, isBlocked]);

  // Image URL helper
  const getImageUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${window.location.origin}${url}`;
  };

  // Follow / Unfollow
  const handleFollow = async () => {
    if (followLoading || !profile || isBlocked) return;

    setFollowLoading(true);

    try {
      if (profile.is_following) {
        await API.delete(`users/follow/${profile.id}/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setProfile((current) => ({
          ...current,
          is_following: false,
          followers_count: Math.max(
            0,
            (current.followers_count || 0) - 1
          ),
        }));
      } else {
        await API.post(
          `users/follow/${profile.id}/`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setProfile((current) => ({
          ...current,
          is_following: true,
          followers_count: (current.followers_count || 0) + 1,
        }));
      }
    } catch (error) {
      console.error("Follow error:", error);
      alert(
        error.response?.data?.message ||
          "Could not update follow status. Please try again."
      );
    } finally {
      setFollowLoading(false);
    }
  };

  // Block / Unblock user
  const handleBlock = async () => {
    if (!profile || blockLoading) return;

    if (isBlocked) {
      const confirmed = window.confirm(
        `Are you sure you want to unblock ${profile.username}?`
      );

      if (!confirmed) return;
    } else {
      const confirmed = window.confirm(
        `Are you sure you want to block ${profile.username}? They will no longer be able to see your posts or stories, and you won't see theirs.`
      );

      if (!confirmed) return;
    }

    setBlockLoading(true);

    try {
      if (isBlocked) {
        await API.delete(`users/block/${profile.id}/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setIsBlocked(false);
        alert(`${profile.username} has been unblocked.`);
      } else {
        await API.post(
          `users/block/${profile.id}/`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setIsBlocked(true);

        // Blocking also removes the existing follow relationship.
        setProfile((current) => ({
          ...current,
          is_following: false,
          followers_count: current.is_following
            ? Math.max(0, (current.followers_count || 0) - 1)
            : current.followers_count,
        }));

        setPosts([]);
        setSelectedPost(null);
        setComments([]);
        alert(`${profile.username} has been blocked.`);
      }
    } catch (error) {
      console.error("Block / unblock error:", error);
      alert(
        error.response?.data?.message ||
          "Could not update block status. Please try again."
      );
    } finally {
      setBlockLoading(false);
    }
  };

  // Open a post and fetch its comments
  const handleOpenPost = async (post) => {
    if (isBlocked) return;

    setSelectedPost({
      ...post,
      liked: post.liked_by_user ?? post.liked ?? false,
    });
    setComments([]);
    setCommentsError("");
    setCommentText("");
    setCommentsLoading(true);

    try {
      const response = await API.get(`posts/${post.id}/comments/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setComments(response.data.results || response.data);
    } catch (error) {
      console.error("Error fetching comments:", error);
      setCommentsError("Could not load comments. Please try again.");
    } finally {
      setCommentsLoading(false);
    }
  };

  // Close post popup
  const handleClosePost = () => {
    setSelectedPost(null);
    setComments([]);
    setCommentText("");
    setCommentsError("");
  };

  // Like / Unlike post
  const handleLike = async () => {
    if (!selectedPost || likeLoading || isBlocked) return;

    setLikeLoading(true);

    const wasLiked = selectedPost.liked;

    try {
      if (wasLiked) {
        await API.delete(`posts/${selectedPost.id}/like/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } else {
        await API.post(
          `posts/${selectedPost.id}/like/`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
      }

      const updatedPost = {
        ...selectedPost,
        liked: !wasLiked,
        liked_by_user: !wasLiked,
        likes_count: Math.max(
          0,
          (selectedPost.likes_count ?? selectedPost.like_count ?? 0) +
            (wasLiked ? -1 : 1)
        ),
      };

      setSelectedPost(updatedPost);

      setPosts((previousPosts) =>
        previousPosts.map((post) =>
          post.id === updatedPost.id
            ? { ...post, ...updatedPost }
            : post
        )
      );
    } catch (error) {
      console.error("Like error:", error);
      alert("Could not update like. Please try again.");
    } finally {
      setLikeLoading(false);
    }
  };

  // Add a comment
  const handleAddComment = async (event) => {
    event.preventDefault();

    if (!commentText.trim() || !selectedPost || commentSubmitting) {
      return;
    }

    setCommentSubmitting(true);

    try {
      const response = await API.post(
        `posts/${selectedPost.id}/comments/`,
        { content: commentText.trim() },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setComments((previousComments) => [
        ...previousComments,
        response.data,
      ]);

      setCommentText("");

      setSelectedPost((current) => ({
        ...current,
        comments_count: (current.comments_count || 0) + 1,
      }));
    } catch (error) {
      console.error("Add comment error:", error);
      alert(
        error.response?.data?.content?.[0] ||
          "Could not add your comment. Please try again."
      );
    } finally {
      setCommentSubmitting(false);
    }
  };

  if (!profile) return null;

  const getCommentUsername = (comment) =>
    comment.author_username ||
    comment.username ||
    comment.author?.username ||
    (typeof comment.author === "string" ? comment.author : "User");

  const getLikeCount = (post) =>
    post.likes_count ?? post.like_count ?? 0;

  return (
    <motion.section
      className="public-profile-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <button className="public-back-button" onClick={onBack}>
        <ArrowLeft size={19} />
        Back to Search
      </button>

      <div className="public-profile-card">
        <div className="public-profile-cover">
          <div className="public-cover-decoration">✦</div>
        </div>

        <div className="public-profile-main">
          <div className="public-profile-avatar">
            {profile.profile_picture ? (
              <img
                src={getImageUrl(profile.profile_picture)}
                alt={profile.username}
              />
            ) : (
              <span>
                {profile.username?.charAt(0).toUpperCase() || "U"}
              </span>
            )}
          </div>

          <div className="public-profile-details">
            <div className="public-profile-title">
              <div>
                <h2>{profile.username}</h2>
                <p>@{profile.username}</p>
              </div>

              <div className="public-profile-actions">
                <motion.button
                  className={`public-follow-button ${
                    profile.is_following ? "following" : ""
                  }`}
                  onClick={handleFollow}
                  disabled={followLoading || isBlocked}
                  whileTap={{ scale: 0.94 }}
                >
                  {followLoading ? (
                    <LoaderCircle size={17} className="public-spinner" />
                  ) : profile.is_following ? (
                    <>
                      <UserCheck size={17} />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus size={17} />
                      Follow
                    </>
                  )}
                </motion.button>

                <motion.button
                  className={`public-block-button ${
                    isBlocked ? "unblock" : ""
                  }`}
                  onClick={handleBlock}
                  disabled={blockLoading}
                  whileTap={{ scale: 0.94 }}
                >
                  {blockLoading ? (
                    <LoaderCircle
                      size={17}
                      className="public-spinner"
                    />
                  ) : isBlocked ? (
                    <>
                      <ShieldCheck size={17} />
                      Unblock
                    </>
                  ) : (
                    <>
                      <Ban size={17} />
                      Block
                    </>
                  )}
                </motion.button>
              </div>
            </div>

            {isBlocked ? (
              <div className="public-blocked-message">
                <ShieldCheck size={22} />
                <h3>You blocked this user</h3>
                <p>
                  You won't see their posts or stories while this account
                  remains blocked.
                </p>
              </div>
            ) : (
              <>
                <p className="public-profile-bio">
                  {profile.bio || "Living life, sharing moments 💜"}
                </p>

                <div className="public-profile-stats">
                  <div>
                    <strong>{profile.posts_count ?? posts.length}</strong>
                    <span>Posts</span>
                  </div>

                  <div>
                    <strong>{profile.followers_count ?? 0}</strong>
                    <span>Followers</span>
                  </div>

                  <div>
                    <strong>{profile.following_count ?? 0}</strong>
                    <span>Following</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {!isBlocked && (
        <>
          <div className="public-posts-heading">
            <h3>
              <Grid3X3 size={19} />
              Posts
            </h3>
            <span>{posts.length} posts loaded</span>
          </div>

          {loadingPosts ? (
            <div className="public-posts-message">
              <LoaderCircle size={28} className="public-spinner" />
              <p>Loading posts...</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="public-posts-empty">
              <div className="public-empty-icon">
                <Sparkles size={30} />
              </div>
              <h3>No posts yet</h3>
              <p>
                When {profile.username} shares something, it will appear
                here.
              </p>
            </div>
          ) : (
            <div className="public-posts-grid">
              {posts.map((post) => (
                <motion.div
                  className="public-post-item"
                  key={post.id}
                  whileHover={{ scale: 1.025 }}
                  onClick={() => handleOpenPost(post)}
                >
                  {post.image ? (
                    <img src={getImageUrl(post.image)} alt="User post" />
                  ) : (
                    <div className="public-text-post">
                      <Sparkles size={22} />
                      <p>{post.content}</p>
                    </div>
                  )}
                  <div className="public-post-hover">
                    <Heart size={19} />
                    <span>{getLikeCount(post)}</span>
                    <MessageCircle size={19} />
                    <span>{post.comments_count ?? 0}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Post detail popup */}
      <AnimatePresence>
        {selectedPost && !isBlocked && (
          <motion.div
            className="public-post-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClosePost}
          >
            <motion.div
              className="public-post-modal"
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ duration: 0.25 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="public-post-modal-close"
                onClick={handleClosePost}
                aria-label="Close post"
              >
                <X size={21} />
              </button>

              <div className="public-post-modal-image">
                {selectedPost.image ? (
                  <img
                    src={getImageUrl(selectedPost.image)}
                    alt="Post"
                  />
                ) : (
                  <div className="public-post-modal-text">
                    <Sparkles size={30} />
                    <p>{selectedPost.content}</p>
                  </div>
                )}
              </div>

              <div className="public-post-modal-content">
                <div className="public-modal-author">
                  <div className="public-modal-avatar">
                    {profile.profile_picture ? (
                      <img
                        src={getImageUrl(profile.profile_picture)}
                        alt={profile.username}
                      />
                    ) : (
                      profile.username?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <strong>{profile.username}</strong>
                </div>

                {selectedPost.image && (
                  <p className="public-modal-caption">
                    {selectedPost.content}
                  </p>
                )}

                <div className="public-modal-actions">
                  <button
                    className={`public-modal-like ${
                      selectedPost.liked ? "liked" : ""
                    }`}
                    onClick={handleLike}
                    disabled={likeLoading}
                  >
                    {likeLoading ? (
                      <LoaderCircle
                        size={23}
                        className="public-spinner"
                      />
                    ) : (
                      <Heart
                        size={23}
                        fill={selectedPost.liked ? "currentColor" : "none"}
                      />
                    )}
                  </button>

                  <MessageCircle size={23} />
                  <span>{getLikeCount(selectedPost)} likes</span>
                </div>

                <div className="public-modal-comments">
                  <h4>Comments</h4>

                  {commentsLoading ? (
                    <div className="public-comments-loading">
                      <LoaderCircle
                        size={22}
                        className="public-spinner"
                      />
                      <span>Loading comments...</span>
                    </div>
                  ) : commentsError ? (
                    <p className="public-comments-error">
                      {commentsError}
                    </p>
                  ) : comments.length === 0 ? (
                    <p className="public-no-comments">
                      No comments yet. Be the first to comment!
                    </p>
                  ) : (
                    <div className="public-comments-list">
                      {comments.map((comment) => (
                        <div
                          className="public-comment-item"
                          key={comment.id}
                        >
                          <div className="public-comment-avatar">
                            {getCommentUsername(comment)
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                          <div>
                            <strong>
                              {getCommentUsername(comment)}
                            </strong>
                            <p>{comment.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <form
                  className="public-add-comment"
                  onSubmit={handleAddComment}
                >
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    value={commentText}
                    onChange={(event) =>
                      setCommentText(event.target.value)
                    }
                  />
                  <button
                    type="submit"
                    disabled={
                      !commentText.trim() || commentSubmitting
                    }
                  >
                    {commentSubmitting ? (
                      <LoaderCircle
                        size={19}
                        className="public-spinner"
                      />
                    ) : (
                      <Send size={19} />
                    )}
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

export default PublicProfile;
