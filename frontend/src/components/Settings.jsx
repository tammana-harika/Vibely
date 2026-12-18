import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User, Shield, Lock, Bell, Palette, ChevronRight,
  Camera, LogOut, Settings as SettingsIcon, Sparkles,
  Eye, EyeOff, X, CheckCircle, AlertCircle, Ban,
  RefreshCw, UserX, Heart, MessageCircle, UserPlus,
  BellRing, LoaderCircle, Eye as PublicIcon, UserRoundPlus,
} from "lucide-react";

import API from "../api/axios";
import "./Settings.css";

function Settings({ user, onOpenProfile, onLogout }) {
  const token = localStorage.getItem("access");

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [passwordForm, setPasswordForm] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [blockedUsers, setBlockedUsers] = useState([]);
  const [loadingBlockedUsers, setLoadingBlockedUsers] = useState(true);
  const [blockedUsersError, setBlockedUsersError] = useState("");
  const [unblockingUserId, setUnblockingUserId] = useState(null);

  // Notification preferences
  const [showNotificationPreferences, setShowNotificationPreferences] =
    useState(false);
  const [preferences, setPreferences] = useState({
    likes_enabled: true,
    comments_enabled: true,
    follows_enabled: true,
  });
  const [loadingPreferences, setLoadingPreferences] = useState(false);
  const [preferencesError, setPreferencesError] = useState("");
  const [savingPreference, setSavingPreference] = useState("");

  // Privacy settings
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.is_private));
  const [loadingPrivacy, setLoadingPrivacy] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyError, setPrivacyError] = useState("");
  const [privacyMessage, setPrivacyMessage] = useState("");

  // Follow requests
  const [showFollowRequests, setShowFollowRequests] = useState(false);
  const [followRequests, setFollowRequests] = useState([]);
  const [loadingFollowRequests, setLoadingFollowRequests] = useState(false);
  const [followRequestsError, setFollowRequestsError] = useState("");
  const [processingRequestId, setProcessingRequestId] = useState(null);

  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  // ----------------------------------
  // BLOCKED ACCOUNTS
  // ----------------------------------

  const fetchBlockedUsers = async () => {
    setLoadingBlockedUsers(true);
    setBlockedUsersError("");

    try {
      const response = await API.get("users/blocked/", {
        headers: authHeaders,
      });

      setBlockedUsers(response.data.results || response.data);
    } catch (error) {
      console.error("Error fetching blocked users:", error);
      setBlockedUsersError(
        "Could not load blocked accounts. Please try again."
      );
    } finally {
      setLoadingBlockedUsers(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchBlockedUsers();
    } else {
      setLoadingBlockedUsers(false);
      setBlockedUsersError("Please log in to view blocked accounts.");
    }
  }, []);

  // ----------------------------------
  // NOTIFICATION PREFERENCES
  // ----------------------------------

  const fetchPreferences = async () => {
    if (!token) return;

    setLoadingPreferences(true);
    setPreferencesError("");

    try {
      const response = await API.get("notifications/preferences/", {
        headers: authHeaders,
      });

      setPreferences({
        likes_enabled: response.data.likes_enabled,
        comments_enabled: response.data.comments_enabled,
        follows_enabled: response.data.follows_enabled,
      });
    } catch (error) {
      console.error("Error fetching notification preferences:", error);
      setPreferencesError(
        "Could not load notification preferences. Please try again."
      );
    } finally {
      setLoadingPreferences(false);
    }
  };

  const openNotificationPreferences = () => {
    const next = !showNotificationPreferences;
    setShowNotificationPreferences(next);

    if (next) fetchPreferences();
  };

  const handlePreferenceChange = async (name) => {
    if (savingPreference || !token) return;

    const previousValue = preferences[name];
    const newValue = !previousValue;

    setPreferences((previous) => ({
      ...previous,
      [name]: newValue,
    }));

    setSavingPreference(name);
    setPreferencesError("");

    try {
      const response = await API.patch(
        "notifications/preferences/",
        { [name]: newValue },
        { headers: authHeaders }
      );

      setPreferences({
        likes_enabled: response.data.likes_enabled,
        comments_enabled: response.data.comments_enabled,
        follows_enabled: response.data.follows_enabled,
      });
    } catch (error) {
      console.error("Error saving notification preference:", error);

      setPreferences((previous) => ({
        ...previous,
        [name]: previousValue,
      }));

      setPreferencesError(
        error.response?.data?.detail ||
          "Could not save your preference. Please try again."
      );
    } finally {
      setSavingPreference("");
    }
  };

  // ----------------------------------
  // PRIVACY SETTINGS
  // ----------------------------------

  const fetchPrivacySettings = async () => {
    if (!token) return;

    setLoadingPrivacy(true);
    setPrivacyError("");
    setPrivacyMessage("");

    try {
      const response = await API.get("users/privacy/", {
        headers: authHeaders,
      });

      setIsPrivate(Boolean(response.data.is_private));
    } catch (error) {
      console.error("Error fetching privacy settings:", error);
      setPrivacyError(
        error.response?.data?.detail ||
          "Could not load your privacy settings. Please try again."
      );
    } finally {
      setLoadingPrivacy(false);
    }
  };

  const openPrivacySettings = () => {
    const next = !showPrivacySettings;
    setShowPrivacySettings(next);

    if (next) fetchPrivacySettings();
  };

  const handlePrivacyChange = async () => {
    if (savingPrivacy || loadingPrivacy || !token) return;

    const previousValue = isPrivate;
    const newValue = !previousValue;

    setIsPrivate(newValue);
    setSavingPrivacy(true);
    setPrivacyError("");
    setPrivacyMessage("");

    try {
      const response = await API.patch(
        "users/privacy/",
        { is_private: newValue },
        { headers: authHeaders }
      );

      setIsPrivate(Boolean(response.data.is_private));
      setPrivacyMessage(
        response.data.message ||
          (newValue
            ? "Your account is now private."
            : "Your account is now public.")
      );
    } catch (error) {
      console.error("Error updating privacy settings:", error);
      setIsPrivate(previousValue);
      setPrivacyError(
        error.response?.data?.detail ||
          "Could not update your privacy settings. Please try again."
      );
    } finally {
      setSavingPrivacy(false);
    }
  };

  // ----------------------------------
  // FOLLOW REQUESTS
  // ----------------------------------

  const fetchFollowRequests = async () => {
    if (!token) return;

    setLoadingFollowRequests(true);
    setFollowRequestsError("");

    try {
      const response = await API.get("users/follow-requests/", {
        headers: authHeaders,
      });

      setFollowRequests(response.data.results || response.data);
    } catch (error) {
      console.error("Error fetching follow requests:", error);
      setFollowRequestsError(
        error.response?.data?.detail ||
          "Could not load follow requests. Please try again."
      );
    } finally {
      setLoadingFollowRequests(false);
    }
  };

  const openFollowRequests = () => {
    const next = !showFollowRequests;
    setShowFollowRequests(next);

    if (next) fetchFollowRequests();
  };

  const handleFollowRequest = async (requestId, action) => {
    if (processingRequestId || !token) return;

    setProcessingRequestId(requestId);
    setFollowRequestsError("");

    try {
      await API.post(
        `users/follow-requests/${requestId}/${action}/`,
        {},
        { headers: authHeaders }
      );

      setFollowRequests((previous) =>
        previous.filter((request) => request.id !== requestId)
      );
    } catch (error) {
      console.error(`Error ${action}ing follow request:`, error);
      setFollowRequestsError(
        error.response?.data?.detail ||
          `Could not ${action} this request. Please try again.`
      );
    } finally {
      setProcessingRequestId(null);
    }
  };

  // ----------------------------------
  // UNBLOCK USER
  // ----------------------------------

  const handleUnblock = async (blockedUser) => {
    const confirmed = window.confirm(
      `Are you sure you want to unblock ${blockedUser.blocked_username}?`
    );

    if (!confirmed) return;

    setUnblockingUserId(blockedUser.blocked);

    try {
      await API.delete(`users/block/${blockedUser.blocked}/`, {
        headers: authHeaders,
      });

      setBlockedUsers((previous) =>
        previous.filter(
          (item) => String(item.blocked) !== String(blockedUser.blocked)
        )
      );

      alert(`${blockedUser.blocked_username} has been unblocked.`);
    } catch (error) {
      console.error("Error unblocking user:", error);
      alert(
        error.response?.data?.detail ||
          "Could not unblock this account. Please try again."
      );
    } finally {
      setUnblockingUserId(null);
    }
  };

  // ----------------------------------
  // PASSWORD SETTINGS
  // ----------------------------------

  const openPasswordModal = () => {
    setPasswordForm({
      old_password: "",
      new_password: "",
      confirm_password: "",
    });

    setPasswordMessage("");
    setPasswordError("");
    setShowPasswordModal(true);
  };

  const closePasswordModal = () => {
    if (changingPassword) return;

    setShowPasswordModal(false);
    setPasswordMessage("");
    setPasswordError("");
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswordForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage("");
    setPasswordError("");

    if (
      !passwordForm.old_password ||
      !passwordForm.new_password ||
      !passwordForm.confirm_password
    ) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (passwordForm.new_password.length < 8) {
      setPasswordError(
        "Your new password must contain at least 8 characters."
      );
      return;
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    if (passwordForm.old_password === passwordForm.new_password) {
      setPasswordError(
        "Your new password must be different from your current password."
      );
      return;
    }

    if (!token) {
      setPasswordError("Your session has expired. Please log in again.");
      return;
    }

    try {
      setChangingPassword(true);

      const response = await API.post(
        "users/change-password/",
        {
          old_password: passwordForm.old_password,
          new_password: passwordForm.new_password,
        },
        { headers: authHeaders }
      );

      setPasswordMessage(
        response.data?.message || "Password changed successfully!"
      );

      setPasswordForm({
        old_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (error) {
      const data = error.response?.data;
      let message = "Unable to change your password. Please try again.";

      if (data?.detail) {
        message = data.detail;
      } else if (data && typeof data === "object") {
        const firstError = Object.values(data).flat()[0];
        if (firstError) message = String(firstError);
      } else if (error.request) {
        message =
          "Cannot connect to the server. Please check that Django is running.";
      }

      setPasswordError(message);
    } finally {
      setChangingPassword(false);
    }
  };

  // ----------------------------------
  // HELPERS
  // ----------------------------------

  const getImageUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${window.location.origin}${url}`;
  };

  // ----------------------------------
  // SETTINGS GROUPS
  // ----------------------------------

  const settingsGroups = [
    {
      title: "Account",
      description: "Manage your personal information",
      icon: User,
      color: "#b58aff",
      items: [
        {
          title: "Edit Profile",
          description: "Update your profile picture, bio and details",
          icon: Camera,
          action: onOpenProfile,
        },
      ],
    },
    {
      title: "Privacy",
      description: "Control who can see and follow you",
      icon: Shield,
      color: "#8c9eff",
      items: [
        {
          title: "Privacy Settings",
          description: "Manage your private account settings",
          icon: Shield,
          action: openPrivacySettings,
        },
        {
          title: "Follow Requests",
          description: "Review people who want to follow you",
          icon: UserRoundPlus,
          action: openFollowRequests,
        },
      ],
    },
    {
      title: "Security",
      description: "Keep your account safe",
      icon: Shield,
      color: "#8c9eff",
      items: [
        {
          title: "Password & Security",
          description: "Manage your password and account security",
          icon: Lock,
          action: openPasswordModal,
        },
      ],
    },
    {
      title: "Notifications",
      description: "Manage your notification preferences",
      icon: Bell,
      color: "#ff9acb",
      items: [
        {
          title: "Notification Preferences",
          description: "Control how you receive updates",
          icon: Bell,
          action: openNotificationPreferences,
        },
      ],
    },
    {
      title: "Appearance",
      description: "Customize your Vibely experience",
      icon: Palette,
      color: "#ffc078",
      items: [
        {
          title: "Display Settings",
          description: "Customize your app appearance",
          icon: Palette,
          action: () => alert("Appearance settings coming next!"),
        },
      ],
    },
  ];

  const preferenceOptions = [
    {
      key: "likes_enabled",
      title: "Likes",
      description: "When someone likes your post",
      icon: Heart,
      color: "#ff779e",
    },
    {
      key: "comments_enabled",
      title: "Comments",
      description: "When someone comments on your post",
      icon: MessageCircle,
      color: "#b58aff",
    },
    {
      key: "follows_enabled",
      title: "New followers",
      description: "When someone starts following you",
      icon: UserPlus,
      color: "#8c9eff",
    },
  ];

  return (
    <motion.div
      className="settings-page"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* HEADER */}
      <div className="settings-header">
        <div>
          <span className="settings-eyebrow">
            <Sparkles size={14} /> PERSONALIZE YOUR EXPERIENCE
          </span>
          <h1>Settings</h1>
          <p>Manage your account and customize your Vibely experience.</p>
        </div>

        <div className="settings-header-icon">
          <SettingsIcon size={30} />
        </div>
      </div>

      {/* ACCOUNT CARD */}
      <div className="settings-account-card">
        <div className="settings-avatar">
          {user?.profile_picture ? (
            <img src={getImageUrl(user.profile_picture)} alt="Profile" />
          ) : (
            user?.username?.charAt(0).toUpperCase() || "V"
          )}
        </div>

        <div className="settings-account-info">
          <h3>{user?.username || "Vibely User"}</h3>
          <p>{user?.email || "No email available"}</p>
          <span>YOUR VIBELY ACCOUNT</span>
        </div>

        <button className="settings-edit-button" onClick={onOpenProfile}>
          Edit Profile
        </button>
      </div>

      {/* SETTINGS GROUPS */}
      <div className="settings-groups">
        {settingsGroups.map((group, index) => {
          const GroupIcon = group.icon;

          return (
            <motion.section
              className="settings-group"
              key={group.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
            >
              <div className="settings-group-heading">
                <div
                  className="settings-group-icon"
                  style={{ color: group.color }}
                >
                  <GroupIcon size={20} />
                </div>

                <div>
                  <h2>{group.title}</h2>
                  <p>{group.description}</p>
                </div>
              </div>

              {group.items.map((item) => {
                const ItemIcon = item.icon;

                return (
                  <button
                    className="settings-option"
                    key={item.title}
                    onClick={item.action}
                  >
                    <div className="settings-option-icon">
                      <ItemIcon size={19} />
                    </div>

                    <div className="settings-option-text">
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>

                    <ChevronRight size={19} className="settings-chevron" />
                  </button>
                );
              })}
            </motion.section>
          );
        })}
      </div>

      {/* PRIVACY SETTINGS PANEL */}
      <AnimatePresence>
        {showPrivacySettings && (
          <motion.section
            className="settings-group preferences-panel"
            initial={{ opacity: 0, y: 15, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: 10, height: 0 }}
          >
            <div className="settings-group-heading">
              <div
                className="settings-group-icon"
                style={{ color: "#8c9eff" }}
              >
                <Shield size={20} />
              </div>

              <div className="preferences-heading-text">
                <h2>Privacy Settings</h2>
                <p>Choose who can follow and view your account.</p>
              </div>

              <button
                className="preferences-close"
                onClick={() => setShowPrivacySettings(false)}
                aria-label="Close privacy settings"
              >
                <X size={18} />
              </button>
            </div>

            {loadingPrivacy ? (
              <div className="preferences-state">
                <LoaderCircle className="preferences-spinner" size={24} />
                <span>Loading your privacy settings...</span>
              </div>
            ) : (
              <>
                <div className="preference-row">
                  <div
                    className="preference-icon"
                    style={{ color: "#8c9eff" }}
                  >
                    {isPrivate ? <Lock size={20} /> : <PublicIcon size={20} />}
                  </div>

                  <div className="preference-copy">
                    <h3>Private Account</h3>
                    <p>
                      {isPrivate
                        ? "Only approved followers can see your posts and stories."
                        : "Anyone can follow you and see your public content."}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPrivate}
                    aria-label="Private account"
                    className={`preference-switch ${
                      isPrivate ? "active" : ""
                    }`}
                    onClick={handlePrivacyChange}
                    disabled={savingPrivacy || loadingPrivacy}
                  >
                    <span />
                  </button>
                </div>

                <div className="privacy-information">
                  <div className="privacy-information-icon">
                    <Shield size={18} />
                  </div>

                  <div>
                    <h3>
                      {isPrivate
                        ? "Your account is private"
                        : "Your account is public"}
                    </h3>
                    <p>
                      {isPrivate
                        ? "New followers will need to send you a follow request. You can approve or reject their requests."
                        : "People can follow you without waiting for approval."}
                    </p>
                  </div>
                </div>

                {privacyError && (
                  <div className="preferences-error">
                    <AlertCircle size={17} />
                    <span>{privacyError}</span>
                  </div>
                )}

                {privacyMessage && (
                  <div className="preferences-save-status">
                    <CheckCircle size={15} />
                    <span>{privacyMessage}</span>
                  </div>
                )}

                {savingPrivacy && (
                  <div className="preferences-save-status">
                    <LoaderCircle
                      size={15}
                      className="preferences-spinner"
                    />
                    Saving privacy settings...
                  </div>
                )}
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* FOLLOW REQUESTS PANEL */}
      <AnimatePresence>
        {showFollowRequests && (
          <motion.section
            className="settings-group preferences-panel"
            initial={{ opacity: 0, y: 15, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: 10, height: 0 }}
          >
            <div className="settings-group-heading">
              <div
                className="settings-group-icon"
                style={{ color: "#b58aff" }}
              >
                <UserRoundPlus size={20} />
              </div>

              <div className="preferences-heading-text">
                <h2>Follow Requests</h2>
                <p>Review people who want to follow you.</p>
              </div>

              <button
                type="button"
                className="blocked-refresh-button"
                onClick={fetchFollowRequests}
                disabled={loadingFollowRequests}
                title="Refresh requests"
              >
                <RefreshCw
                  size={17}
                  className={
                    loadingFollowRequests ? "blocked-spinning" : ""
                  }
                />
              </button>

              <button
                type="button"
                className="preferences-close"
                onClick={() => setShowFollowRequests(false)}
                aria-label="Close follow requests"
              >
                <X size={18} />
              </button>
            </div>

            {loadingFollowRequests ? (
              <div className="preferences-state">
                <LoaderCircle
                  className="preferences-spinner"
                  size={24}
                />
                <span>Loading follow requests...</span>
              </div>
            ) : followRequestsError ? (
              <div className="preferences-error">
                <AlertCircle size={17} />
                <span>{followRequestsError}</span>
                <button type="button" onClick={fetchFollowRequests}>
                  Try Again
                </button>
              </div>
            ) : followRequests.length === 0 ? (
              <div className="blocked-empty-state">
                <UserRoundPlus size={30} />
                <h3>No pending requests</h3>
                <p>
                  When someone requests to follow your private account,
                  their request will appear here.
                </p>
              </div>
            ) : (
              <div className="blocked-users-list">
                {followRequests.map((request) => (
                  <motion.div
                    className="blocked-user-card"
                    key={request.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -15 }}
                  >
                    <div className="blocked-user-avatar">
                      {request.requester_profile_picture ? (
                        <img
                          src={getImageUrl(
                            request.requester_profile_picture
                          )}
                          alt={request.requester_username}
                        />
                      ) : (
                        request.requester_username
                          ?.charAt(0)
                          .toUpperCase() || "U"
                      )}
                    </div>

                    <div className="blocked-user-info">
                      <h3>{request.requester_username}</h3>
                      <p>
                        Requested{" "}
                        {request.created_at
                          ? new Date(
                              request.created_at
                            ).toLocaleDateString()
                          : "recently"}
                      </p>
                    </div>

                    <div className="follow-request-actions">
                      <button
                        type="button"
                        className="follow-accept-button"
                        onClick={() =>
                          handleFollowRequest(request.id, "accept")
                        }
                        disabled={processingRequestId !== null}
                      >
                        {processingRequestId === request.id
                          ? "Processing..."
                          : "Accept"}
                      </button>

                      <button
                        type="button"
                        className="follow-reject-button"
                        onClick={() =>
                          handleFollowRequest(request.id, "reject")
                        }
                        disabled={processingRequestId !== null}
                      >
                        Reject
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* NOTIFICATION PREFERENCES PANEL */}
      <AnimatePresence>
        {showNotificationPreferences && (
          <motion.section
            className="settings-group preferences-panel"
            initial={{ opacity: 0, y: 15, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: 10, height: 0 }}
          >
            <div className="settings-group-heading">
              <div
                className="settings-group-icon"
                style={{ color: "#ff9acb" }}
              >
                <BellRing size={20} />
              </div>

              <div className="preferences-heading-text">
                <h2>Notification Preferences</h2>
                <p>Choose which activities notify you.</p>
              </div>

              <button
                className="preferences-close"
                onClick={() => setShowNotificationPreferences(false)}
                aria-label="Close notification preferences"
              >
                <X size={18} />
              </button>
            </div>

            {loadingPreferences ? (
              <div className="preferences-state">
                <LoaderCircle className="preferences-spinner" size={24} />
                <span>Loading your preferences...</span>
              </div>
            ) : (
              <>
                <div className="preferences-list">
                  {preferenceOptions.map((option) => {
                    const OptionIcon = option.icon;
                    const enabled = preferences[option.key];

                    return (
                      <div className="preference-row" key={option.key}>
                        <div
                          className="preference-icon"
                          style={{ color: option.color }}
                        >
                          <OptionIcon size={20} />
                        </div>

                        <div className="preference-copy">
                          <h3>{option.title}</h3>
                          <p>{option.description}</p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(enabled)}
                          aria-label={`${option.title} notifications`}
                          className={`preference-switch ${
                            enabled ? "active" : ""
                          }`}
                          onClick={() =>
                            handlePreferenceChange(option.key)
                          }
                          disabled={
                            Boolean(savingPreference) ||
                            loadingPreferences
                          }
                        >
                          <span />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {preferencesError && (
                  <div className="preferences-error">
                    <AlertCircle size={17} />
                    <span>{preferencesError}</span>
                  </div>
                )}

                <div className="preferences-save-status">
                  {savingPreference ? (
                    <>
                      <LoaderCircle
                        size={15}
                        className="preferences-spinner"
                      />
                      Saving your preference...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={15} />
                      Your preferences are up to date.
                    </>
                  )}
                </div>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* BLOCKED ACCOUNTS */}
      <motion.section
        className="settings-group blocked-accounts-section"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32 }}
      >
        <div className="settings-group-heading">
          <div
            className="settings-group-icon"
            style={{ color: "#ff819b" }}
          >
            <Ban size={20} />
          </div>

          <div>
            <h2>Blocked Accounts</h2>
            <p>Manage accounts you've blocked on Vibely.</p>
          </div>

          <button
            type="button"
            className="blocked-refresh-button"
            onClick={fetchBlockedUsers}
            disabled={loadingBlockedUsers}
            title="Refresh blocked accounts"
          >
            <RefreshCw
              size={17}
              className={loadingBlockedUsers ? "blocked-spinning" : ""}
            />
          </button>
        </div>

        {loadingBlockedUsers ? (
          <div className="blocked-empty-state">
            <RefreshCw size={25} className="blocked-spinning" />
            <p>Loading blocked accounts...</p>
          </div>
        ) : blockedUsersError ? (
          <div className="blocked-error-state">
            <AlertCircle size={20} />
            <p>{blockedUsersError}</p>
            <button onClick={fetchBlockedUsers}>Try Again</button>
          </div>
        ) : blockedUsers.length === 0 ? (
          <div className="blocked-empty-state">
            <UserX size={30} />
            <h3>No blocked accounts</h3>
            <p>
              Accounts you block will appear here. You can unblock them
              whenever you want.
            </p>
          </div>
        ) : (
          <div className="blocked-users-list">
            {blockedUsers.map((blockedUser) => (
              <motion.div
                className="blocked-user-card"
                key={blockedUser.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -15 }}
              >
                <div className="blocked-user-avatar">
                  {blockedUser.blocked_profile_picture ? (
                    <img
                      src={getImageUrl(blockedUser.blocked_profile_picture)}
                      alt={blockedUser.blocked_username}
                    />
                  ) : (
                    blockedUser.blocked_username?.charAt(0).toUpperCase() ||
                    "U"
                  )}
                </div>

                <div className="blocked-user-info">
                  <h3>{blockedUser.blocked_username}</h3>
                  <p>Blocked account</p>
                </div>

                <button
                  type="button"
                  className="blocked-unblock-button"
                  onClick={() => handleUnblock(blockedUser)}
                  disabled={
                    unblockingUserId === blockedUser.blocked
                  }
                >
                  {unblockingUserId === blockedUser.blocked
                    ? "Unblocking..."
                    : "Unblock"}
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </motion.section>

      {/* LOG OUT */}
      <motion.button
        className="settings-logout-button"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        onClick={onLogout}
      >
        <LogOut size={19} />
        <span>Log Out</span>
      </motion.button>

      <p className="settings-footer">
        Made with 💜 for the Vibely community · 2026
      </p>

      {/* PASSWORD MODAL */}
      <AnimatePresence>
        {showPasswordModal && (
          <motion.div
            className="password-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closePasswordModal}
          >
            <motion.div
              className="password-modal"
              initial={{ opacity: 0, y: 25, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="password-modal-close"
                onClick={closePasswordModal}
                disabled={changingPassword}
                aria-label="Close"
              >
                <X size={20} />
              </button>

              <div className="password-modal-heading">
                <div className="password-modal-icon">
                  <Lock size={23} />
                </div>

                <h2>Password & Security</h2>
                <p>
                  Choose a strong password to keep your account secure.
                </p>
              </div>

              <form onSubmit={handleChangePassword}>
                <label htmlFor="old_password">Current password</label>

                <div className="password-input-wrapper">
                  <input
                    id="old_password"
                    name="old_password"
                    type={showPasswords ? "text" : "password"}
                    placeholder="Enter your current password"
                    value={passwordForm.old_password}
                    onChange={handlePasswordChange}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords((value) => !value)
                    }
                    aria-label={
                      showPasswords ? "Hide passwords" : "Show passwords"
                    }
                  >
                    {showPasswords ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                <label htmlFor="new_password">New password</label>

                <input
                  id="new_password"
                  name="new_password"
                  type={showPasswords ? "text" : "password"}
                  placeholder="Enter your new password"
                  value={passwordForm.new_password}
                  onChange={handlePasswordChange}
                  autoComplete="new-password"
                  required
                />

                <label htmlFor="confirm_password">
                  Confirm new password
                </label>

                <input
                  id="confirm_password"
                  name="confirm_password"
                  type={showPasswords ? "text" : "password"}
                  placeholder="Enter your new password again"
                  value={passwordForm.confirm_password}
                  onChange={handlePasswordChange}
                  autoComplete="new-password"
                  required
                />

                <p className="password-hint">
                  Use at least 8 characters. Your password must also
                  satisfy your server's password rules.
                </p>

                {passwordError && (
                  <div className="password-feedback error">
                    <AlertCircle size={17} />
                    <span>{passwordError}</span>
                  </div>
                )}

                {passwordMessage && (
                  <div className="password-feedback success">
                    <CheckCircle size={17} />
                    <span>{passwordMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="password-submit-button"
                  disabled={changingPassword}
                >
                  {changingPassword
                    ? "Updating password..."
                    : "Update Password"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default Settings;

