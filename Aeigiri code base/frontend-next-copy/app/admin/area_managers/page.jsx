"use client";

import { useEffect, useState, useMemo } from "react";
import { 
  Users, 
  UserCheck, 
  Clock, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Trash2, 
  Mail, 
  Phone, 
  MapPin, 
  ShieldAlert, 
  RefreshCw,
  User,
  Eye,
  X,
  Briefcase,
  Calendar,
  Building,
  UserX,
  FileText,
  TrendingUp,
  ExternalLink,
  Sparkles,
  Bell
} from "lucide-react";
import Swal from "sweetalert2";
import { API_BASE_URL } from "@/utils/apiBase";
import { authFetch as adminFetch } from "@/contexts/AuthContext";
import { FormattedText } from "@/utils/textFormatter";

const StatusToggleSwitch = ({ isChecked, onChange, disabled }) => {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      disabled={disabled}
      className={`relative inline-flex h-8 w-28 shrink-0 cursor-pointer items-center rounded-full px-1 transition-all duration-300 ease-in-out focus:outline-none shadow-inner border ${
        isChecked 
          ? "bg-emerald-600 border-emerald-700" 
          : "bg-neutral-400 border-neutral-500"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      title={isChecked ? "Account Active (Click to set Inactive)" : "Account Inactive (Click to set Active)"}
    >
      <span className="sr-only">Toggle Account Status</span>
      {isChecked ? (
        <span className="w-full text-center pr-6 text-[11px] font-extrabold uppercase text-white tracking-wider">
          Active
        </span>
      ) : (
        <span className="w-full text-center pl-6 text-[11px] font-extrabold uppercase text-white tracking-wider">
          Inactive
        </span>
      )}
      <span
        className={`absolute h-6 w-6 rounded-full bg-white shadow-md ring-0 transition-transform duration-300 ease-in-out ${
          isChecked ? "translate-x-[72px]" : "translate-x-0"
        }`}
      />
    </button>
  );
};

const getModifiedStatement = (manager, parsed) => {
  if (!parsed) return "";
  const changes = [];
  const clean = (val) => (val || "").toString().trim();

  const addIfDiff = (key, label) => {
    if (parsed[key] !== undefined) {
      const newVal = clean(parsed[key]);
      const oldVal = clean(manager[key]);
      if (newVal !== oldVal) {
        if (!newVal) {
          changes.push(`${label} (Cleared)`);
        } else {
          changes.push(`${label} ("${newVal}")`);
        }
      }
    }
  };

  addIfDiff("fullName", "Full Name");
  addIfDiff("assignedArea", "Assigned Zone");
  addIfDiff("mobileNumber", "Mobile Phone");
  addIfDiff("email", "Email Address");
  addIfDiff("state", "State");
  addIfDiff("district", "District");
  addIfDiff("cityTaluk", "City/Taluk");
  addIfDiff("officeAddress", "Office Address");

  const managerName = manager.fullName || manager.username || "Area Manager";

  if (changes.length === 0) {
    const activeKeys = Object.keys(parsed).filter((k) => clean(parsed[k]) && clean(parsed[k]) !== clean(manager[k]));
    const labelsMap = {
      fullName: "Full Name",
      assignedArea: "Assigned Zone",
      mobileNumber: "Mobile Phone",
      email: "Email Address",
      state: "State",
      district: "District",
      cityTaluk: "City/Taluk",
      officeAddress: "Office Address",
    };
    const activeLabels = activeKeys.map((k) => `${labelsMap[k] || k} ("${parsed[k]}")`);
    if (activeLabels.length > 0) {
      const isPlural = activeLabels.length > 1;
      return `${managerName} requested changes to: ${activeLabels.join(", ")}. Approval requested for ${isPlural ? "these modifications" : "this modification"}.`;
    }
    return `${managerName} submitted profile modifications. Approval requested for this modification.`;
  }

  const isPlural = changes.length > 1;
  return `${managerName} requested changes to: ${changes.join(", ")}. Approval requested for ${isPlural ? "these modifications" : "this modification"}.`;
};

export default function ManageAreaManagersPage() {
  const [areaManagers, setAreaManagers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [selectedManager, setSelectedManager] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);

  const pendingEditsManagers = useMemo(() => {
    return areaManagers.filter((m) => Boolean(m.pendingProfile));
  }, [areaManagers]);

  const fetchAreaManagers = async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/area-managers`);
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Failed to fetch Area Managers.");
      }
      const data = await res.json();
      setAreaManagers(data || []);
    } catch (err) {
      setError(err?.message || "Failed to load Area Managers.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAreaManagers();
  }, []);

  const handleStatusChange = async (id, newStatus) => {
    const isApprove = newStatus.toLowerCase() === "approved" || newStatus.toLowerCase() === "active";

    const confirmResult = await Swal.fire({
      title: isApprove ? "Activate Account?" : "Deactivate Account?",
      text: isApprove
        ? "Are you sure you want to activate this Area Manager account? This user will be able to publish news."
        : "Are you sure you want to deactivate this Area Manager account? This user will not be able to publish news.",
      icon: isApprove ? "question" : "warning",
      showCancelButton: true,
      confirmButtonColor: isApprove ? "#16a34a" : "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: isApprove ? "Yes, Activate" : "Yes, Deactivate",
      cancelButtonText: "No, Cancel",
    });

    if (!confirmResult.isConfirmed) return;

    setUpdatingId(id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/area-managers/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountStatus: newStatus }),
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Failed to update status.");
      }

      setAreaManagers((prev) =>
        prev.map((item) => (item.id === id ? { ...item, accountStatus: newStatus } : item))
      );

      if (selectedManager?.id === id) {
        setSelectedManager((prev) => (prev ? { ...prev, accountStatus: newStatus } : null));
      }

      await Swal.fire({
        title: isApprove ? "Account Activated!" : "Account Deactivated!",
        text: isApprove
          ? "Area Manager account status is now Active."
          : "Area Manager account status is now Inactive.",
        icon: isApprove ? "success" : "info",
        confirmButtonColor: isApprove ? "#16a34a" : "#dc2626",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        title: "Error!",
        text: err?.message || "Failed to update status.",
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id, name) => {
    const result = await Swal.fire({
      title: "Delete Account?",
      text: `Are you sure you want to delete the Area Manager account for "${name || "this user"}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Delete",
    });

    if (!result.isConfirmed) return;

    setUpdatingId(id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/area-managers/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Failed to delete account.");
      }

      setAreaManagers((prev) => prev.filter((item) => item.id !== id));
      if (selectedManager?.id === id) {
        setSelectedManager(null);
      }

      await Swal.fire({
        title: "Deleted!",
        text: "Area Manager account deleted successfully.",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        title: "Error!",
        text: err?.message || "Failed to delete account.",
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleApproveProfile = async (id) => {
    const result = await Swal.fire({
      title: "Approve Profile Edits?",
      text: "Are you sure you want to approve the pending profile changes for this Area Manager?",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#16a34a",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Approve Edits",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    setUpdatingId(id);
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/area-managers/${id}/approve-profile`, {
        method: "PATCH",
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Failed to approve profile edits.");
      }

      const payload = await res.json();
      const updatedUser = payload?.user || {};

      setAreaManagers((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updatedUser, pendingProfile: null } : item))
      );

      if (selectedManager?.id === id) {
        setSelectedManager((prev) => (prev ? { ...prev, ...updatedUser, pendingProfile: null } : null));
      }

      await Swal.fire({
        title: "Profile Edits Approved!",
        text: "The requested profile changes have been applied to the Area Manager profile.",
        icon: "success",
        confirmButtonColor: "#16a34a",
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        title: "Error!",
        text: err?.message || "Failed to approve profile edits.",
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRejectProfile = async (id) => {
    const result = await Swal.fire({
      title: "Reject Profile Edits?",
      text: "Are you sure you want to discard the pending profile edits?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Reject",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    setUpdatingId(id);
    try {
      const res = await adminFetch(`${API_BASE_URL}/admin/area-managers/${id}/pending-profile`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Failed to reject profile edits.");
      }

      setAreaManagers((prev) =>
        prev.map((item) => (item.id === id ? { ...item, pendingProfile: null } : item))
      );

      if (selectedManager?.id === id) {
        setSelectedManager((prev) => (prev ? { ...prev, pendingProfile: null } : null));
      }

      await Swal.fire({
        title: "Edits Rejected",
        text: "Pending profile edits have been discarded.",
        icon: "info",
        confirmButtonColor: "#dc2626",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        title: "Error!",
        text: err?.message || "Failed to reject profile edits.",
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const [previewImage, setPreviewImage] = useState(null);

  const handleViewProfileImage = (photoUrl, name) => {
    if (!photoUrl) {
      Swal.fire({
        title: `${name || "Area Manager"}`,
        text: "No profile image uploaded for this Area Manager yet.",
        icon: "info",
        confirmButtonColor: "#7c3aed",
      });
      return;
    }

    setPreviewImage({ url: photoUrl, name: name || "Area Manager" });
  };

  const filteredManagers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return areaManagers.filter((item) => {
      const statusLower = (item.accountStatus || "pending").toLowerCase();

      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "pending"
          ? statusLower === "pending"
          : statusFilter === "approved"
          ? statusLower === "approved" || statusLower === "active"
          : statusFilter === "rejected"
          ? statusLower === "rejected" || statusLower === "disabled"
          : true;

      if (!matchesStatus) return false;

      if (!query) return true;

      const fullText = `${item.fullName} ${item.username} ${item.email} ${item.employeeId} ${item.assignedArea} ${item.district} ${item.state}`.toLowerCase();
      return fullText.includes(query);
    });
  }, [areaManagers, searchQuery, statusFilter]);

  const totalCount = areaManagers.length;
  const approvedCount = areaManagers.filter((m) => {
    const s = (m.accountStatus || "").toLowerCase();
    return s === "approved" || s === "active";
  }).length;
  const pendingCount = areaManagers.filter((m) => {
    const s = (m.accountStatus || "").toLowerCase();
    return s === "pending" || s === "";
  }).length;
  const rejectedCount = areaManagers.filter((m) => {
    const s = (m.accountStatus || "").toLowerCase();
    return s === "rejected" || s === "disabled";
  }).length;

  return (
    <div className="min-h-screen bg-neutral-50/50 p-4 sm:p-8 space-y-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-neutral-900 flex items-center gap-3">
              <Users className="h-8 w-8 text-purple-700" /> Manage Area Managers
            </h1>
            <p className="text-neutral-500 text-sm mt-1">
              Review registered Area Managers, published articles, and approve or reject pending accounts from PostgreSQL.
            </p>
          </div>
          <div className="flex items-center gap-3 relative">
            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                className={`p-2.5 rounded-xl border transition flex items-center gap-2 relative ${
                  pendingEditsManagers.length > 0
                    ? "bg-purple-50 border-purple-300 text-purple-700 hover:bg-purple-100 shadow-sm"
                    : "bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                }`}
                title="Profile Edit Requests Notification"
              >
                <Bell className="h-5 w-5" />
                {pendingEditsManagers.length > 0 && (
                  <span className="h-5 w-5 rounded-full bg-purple-600 text-white text-[10px] font-black flex items-center justify-center animate-pulse">
                    {pendingEditsManagers.length}
                  </span>
                )}
              </button>

              {/* Real Enterprise Notification Center Popover */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 sm:w-[420px] bg-white rounded-3xl border border-neutral-200/90 shadow-2xl z-50 overflow-hidden divide-y divide-neutral-100 animate-in fade-in slide-in-from-top-2 duration-200">
                  {/* Header */}
                  <div className="p-4 bg-gradient-to-r from-purple-900 via-purple-950 to-indigo-950 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 bg-white/10 rounded-xl backdrop-blur-md">
                        <Bell className="h-4 w-4 text-purple-300" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-xs uppercase tracking-wider text-white">
                          Notification Center
                        </h3>
                        <p className="text-[10px] text-purple-300">
                          {pendingEditsManagers.length > 0
                            ? `${pendingEditsManagers.length} pending profile change request${pendingEditsManagers.length > 1 ? "s" : ""}`
                            : "All requests caught up"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="p-1 text-purple-300 hover:text-white hover:bg-white/10 rounded-lg transition"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* List Content */}
                  <div className="max-h-[380px] overflow-y-auto p-3 space-y-2.5 bg-neutral-50/50">
                    {pendingEditsManagers.length === 0 ? (
                      <div className="text-center py-10 px-4 space-y-2">
                        <div className="h-12 w-12 rounded-full bg-purple-50 text-purple-600 mx-auto flex items-center justify-center">
                          <CheckCircle2 className="h-6 w-6" />
                        </div>
                        <div className="font-bold text-xs text-neutral-800">No Pending Edit Requests</div>
                        <p className="text-[11px] text-neutral-400 max-w-xs mx-auto">
                          When Area Managers submit profile updates, notification cards will appear here.
                        </p>
                      </div>
                    ) : (
                      pendingEditsManagers.map((manager) => {
                        let parsed = {};
                        try {
                          parsed = typeof manager.pendingProfile === "string"
                            ? JSON.parse(manager.pendingProfile)
                            : manager.pendingProfile;
                        } catch {
                          parsed = {};
                        }

                        return (
                          <div
                            key={manager.id}
                            className="bg-white rounded-2xl p-4 border border-neutral-200/80 shadow-sm hover:shadow-md hover:border-purple-200 transition-all space-y-3"
                          >
                            <div className="flex items-start gap-3">
                              {/* Manager Avatar */}
                              <div 
                                onClick={() => handleViewProfileImage(manager.profilePhoto, manager.fullName)}
                                className="relative shrink-0 cursor-pointer group"
                                title="Click to view full photo"
                              >
                                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-600 to-purple-900 text-white flex items-center justify-center font-extrabold text-sm border-2 border-white shadow-sm overflow-hidden group-hover:scale-105 transition">
                                  {manager.profilePhoto ? (
                                    <img src={manager.profilePhoto} alt="" className="h-full w-full object-cover" />
                                  ) : (
                                    (manager.fullName || manager.username || "A").charAt(0).toUpperCase()
                                  )}
                                </div>
                                <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-purple-600 ring-2 ring-white animate-pulse" />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="font-extrabold text-xs text-neutral-900 truncate">
                                    {manager.fullName || manager.username}
                                  </h4>
                                  <span className="text-[9px] font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0 border border-purple-100">
                                    {manager.employeeId || "AM"}
                                  </span>
                                </div>

                                <div className="text-[10px] text-neutral-400 font-semibold mt-0.5">
                                  Requested Profile Updates • <span className="text-purple-700 font-bold">Action Needed</span>
                                </div>

                                {/* Modification Statement */}
                                <div className="mt-2 text-[11px] text-purple-950 font-medium bg-purple-50/80 p-2.5 rounded-xl border border-purple-100/90 leading-relaxed">
                                  "{getModifiedStatement(manager, parsed)}"
                                </div>
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="pt-2 border-t border-neutral-100 flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleApproveProfile(manager.id)}
                                disabled={updatingId === manager.id}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold transition flex items-center gap-1 shadow-sm"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Quick Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedManager(manager);
                                  setShowNotifications(false);
                                }}
                                className="px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-extrabold transition flex items-center gap-1 shadow-sm"
                              >
                                <Eye className="h-3.5 w-3.5" /> View Profile
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={fetchAreaManagers}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-semibold text-neutral-700 hover:bg-neutral-50 shadow-sm"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} /> Refresh List
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {feedback.text && (
          <div
            className={`p-4 rounded-2xl text-sm flex items-center gap-2 ${
              feedback.type === "success"
                ? "bg-green-50 border border-green-200 text-green-700 font-medium"
                : "bg-red-50 border border-red-200 text-red-700 font-medium"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
            ) : (
              <XCircle className="h-5 w-5 shrink-0 text-red-600" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Stats Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-6 border border-neutral-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">Total Registered</p>
              <p className="text-3xl font-extrabold text-neutral-900 mt-1">{totalCount}</p>
            </div>
            <div className="p-3 bg-purple-50 text-purple-700 rounded-xl">
              <Users className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-neutral-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">Approved</p>
              <p className="text-3xl font-extrabold text-green-600 mt-1">{approvedCount}</p>
            </div>
            <div className="p-3 bg-green-50 text-green-700 rounded-xl">
              <UserCheck className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-neutral-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">Pending Approval</p>
              <p className="text-3xl font-extrabold text-amber-600 mt-1">{pendingCount}</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-700 rounded-xl">
              <Clock className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-neutral-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">Rejected</p>
              <p className="text-3xl font-extrabold text-red-600 mt-1">{rejectedCount}</p>
            </div>
            <div className="p-3 bg-red-50 text-red-700 rounded-xl">
              <UserX className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Filter Tabs */}
            <div className="flex items-center gap-2 bg-neutral-100 p-1 rounded-xl w-full sm:w-auto">
              <button
                onClick={() => setStatusFilter("all")}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition ${
                  statusFilter === "all"
                    ? "bg-white text-neutral-900 shadow-sm"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                All ({totalCount})
              </button>
              <button
                onClick={() => setStatusFilter("pending")}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition ${
                  statusFilter === "pending"
                    ? "bg-white text-amber-700 shadow-sm"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                Pending ({pendingCount})
              </button>
              <button
                onClick={() => setStatusFilter("approved")}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition ${
                  statusFilter === "approved"
                    ? "bg-white text-green-700 shadow-sm"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                Approved ({approvedCount})
              </button>
              <button
                onClick={() => setStatusFilter("rejected")}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition ${
                  statusFilter === "rejected"
                    ? "bg-white text-red-700 shadow-sm"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                Rejected ({rejectedCount})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search area managers..."
                className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-neutral-200 text-sm text-neutral-900 outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          {/* Area Managers Table */}
          <div className="overflow-x-auto border border-neutral-100 rounded-2xl">
            <table className="w-full text-left text-sm text-neutral-700">
              <thead className="bg-neutral-50 text-xs font-bold uppercase tracking-wider text-neutral-500 border-b border-neutral-200">
                <tr>
                  <th className="px-6 py-4">Area Manager</th>
                  <th className="px-6 py-4">Contact Info</th>
                  <th className="px-6 py-4">Assigned Area</th>
                  <th className="px-6 py-4">News Added</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-neutral-400">
                      Loading registered Area Managers from PostgreSQL...
                    </td>
                  </tr>
                ) : filteredManagers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-neutral-400">
                      No Area Managers found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredManagers.map((manager) => {
                    const statusLower = (manager.accountStatus || "pending").toLowerCase();
                    const isApproved = statusLower === "approved" || statusLower === "active";
                    const newsCount = manager.publishedCount || manager.publishedArticles?.length || 0;

                    return (
                      <tr key={manager.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div 
                              onClick={() => handleViewProfileImage(manager.profilePhoto, manager.fullName)}
                              className="h-10 w-10 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm shrink-0 border border-purple-200 overflow-hidden cursor-pointer hover:scale-105 transition shadow-sm"
                              title="Click to view profile photo"
                            >
                              {manager.profilePhoto ? (
                                <img src={manager.profilePhoto} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <User className="h-5 w-5" />
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-neutral-900">{manager.fullName || manager.username}</div>
                              <div className="text-xs text-purple-700 font-semibold">{manager.employeeId || "AM-741735"}</div>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="space-y-1 text-xs">
                            <div className="flex items-center gap-1.5 text-neutral-800">
                              <Mail className="h-3.5 w-3.5 text-neutral-400" />
                              <span>{manager.email || manager.username}</span>
                            </div>
                            {manager.mobileNumber && (
                              <div className="flex items-center gap-1.5 text-neutral-500">
                                <Phone className="h-3.5 w-3.5 text-neutral-400" />
                                <span>{manager.mobileNumber}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="space-y-1 text-xs">
                            <div className="flex items-center gap-1.5 font-semibold text-neutral-900">
                              <MapPin className="h-3.5 w-3.5 text-purple-600" />
                              <span>{manager.assignedArea || "Not specified"}</span>
                            </div>
                            <div className="text-neutral-500">
                              {manager.cityTaluk ? `${manager.cityTaluk}, ` : ""}{manager.district}, {manager.state}
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => setSelectedManager(manager)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 font-extrabold text-xs rounded-full border border-purple-200 shadow-sm transition hover:scale-105"
                            title="Click to view news published by this Area Manager"
                          >
                            <FileText className="h-3.5 w-3.5 text-purple-600" />
                            {newsCount} News Added
                          </button>
                        </td>

                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setSelectedManager(manager)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-semibold transition"
                              title="View Full Profile"
                            >
                              <Eye className="h-3.5 w-3.5 text-purple-700" /> Profile
                            </button>

                            <button
                              onClick={() => handleDelete(manager.id, manager.fullName || manager.username)}
                              disabled={updatingId === manager.id}
                              className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                              title="Delete Area Manager"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Full Profile Inspection Modal */}
      {selectedManager && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto border border-neutral-200">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
              <div className="flex items-center gap-3">
                <div 
                  onClick={() => handleViewProfileImage(selectedManager.profilePhoto, selectedManager.fullName)}
                  className="h-12 w-12 rounded-full bg-purple-100 text-purple-800 flex items-center justify-center font-bold text-lg border border-purple-200 overflow-hidden shrink-0 cursor-pointer hover:scale-105 transition shadow-sm"
                  title="Click to view profile photo"
                >
                  {selectedManager.profilePhoto ? (
                    <img src={selectedManager.profilePhoto} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-neutral-900">{selectedManager.fullName || selectedManager.username}</h3>
                  <p className="text-xs text-purple-700 font-semibold">{selectedManager.employeeId} • {selectedManager.designation || "Area Manager"}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedManager(null)}
                className="p-2 text-neutral-400 hover:text-neutral-700 rounded-full hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body with 4 Sections + Published News Section */}
            <div className="space-y-6 text-sm text-neutral-800">
              {/* Section 1: Personal Information */}
              <div className="space-y-3 bg-neutral-50/70 p-4 rounded-2xl border border-neutral-200/70">
                <h4 className="text-xs font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="h-4 w-4 text-purple-700" /> 1. Personal Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div><span className="text-neutral-400 font-semibold">Full Name:</span> <span className="font-bold text-neutral-900">{selectedManager.fullName || "N/A"}</span></div>
                  <div><span className="text-neutral-400 font-semibold">Email Address:</span> <span className="font-semibold text-neutral-900">{selectedManager.email}</span></div>
                  <div><span className="text-neutral-400 font-semibold">Mobile Number:</span> <span className="font-semibold text-neutral-900">{selectedManager.mobileNumber || "N/A"}</span></div>
                  <div><span className="text-neutral-400 font-semibold">Gender:</span> <span className="font-medium text-neutral-900">{selectedManager.gender || "Male"}</span></div>
                  <div><span className="text-neutral-400 font-semibold">Date of Birth:</span> <span className="font-medium text-neutral-900">{selectedManager.dob || "N/A"}</span></div>
                </div>
              </div>

              {/* Section 2: Area Assignment */}
              <div className="space-y-3 bg-neutral-50/70 p-4 rounded-2xl border border-neutral-200/70">
                <h4 className="text-xs font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-purple-700" /> 2. Area Assignment
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div><span className="text-neutral-400 font-semibold">State:</span> <span className="font-semibold text-neutral-900">{selectedManager.state}</span></div>
                  <div><span className="text-neutral-400 font-semibold">District:</span> <span className="font-semibold text-neutral-900">{selectedManager.district}</span></div>
                  <div><span className="text-neutral-400 font-semibold">City / Taluk:</span> <span className="font-semibold text-neutral-900">{selectedManager.cityTaluk || "N/A"}</span></div>
                  <div><span className="text-neutral-400 font-semibold">Assigned Zone:</span> <span className="font-bold text-purple-900">{selectedManager.assignedArea || "N/A"}</span></div>
                </div>
              </div>

              {/* Section 3: Employment Details */}
              <div className="space-y-3 bg-neutral-50/70 p-4 rounded-2xl border border-neutral-200/70">
                <h4 className="text-xs font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-purple-700" /> 3. Employment Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div><span className="text-neutral-400 font-semibold">Employee ID:</span> <span className="font-bold text-neutral-900">{selectedManager.employeeId}</span></div>
                  <div><span className="text-neutral-400 font-semibold">Designation:</span> <span className="font-semibold text-neutral-900">{selectedManager.designation}</span></div>
                  <div><span className="text-neutral-400 font-semibold">Joining Date:</span> <span className="font-semibold text-neutral-900">{selectedManager.joiningDate}</span></div>
                  <div><span className="text-neutral-400 font-semibold">Account Status:</span> <span className="font-bold uppercase text-amber-700">{selectedManager.accountStatus}</span></div>
                </div>
              </div>

              {/* Pending Profile Edits Review Block (If present) */}
              {selectedManager.pendingProfile && (() => {
                let pendingData = {};
                try {
                  pendingData = typeof selectedManager.pendingProfile === "string"
                    ? JSON.parse(selectedManager.pendingProfile)
                    : selectedManager.pendingProfile;
                } catch {
                  pendingData = {};
                }

                const clean = (v) => (v || "").toString().trim();
                const fieldMeta = [
                  { key: "fullName", label: "Full Name" },
                  { key: "assignedArea", label: "Assigned Zone" },
                  { key: "mobileNumber", label: "Mobile Phone" },
                  { key: "email", label: "Email Address" },
                  { key: "state", label: "State" },
                  { key: "district", label: "District" },
                  { key: "cityTaluk", label: "City / Taluk" },
                  { key: "officeAddress", label: "Office Address" },
                ];

                let changedItems = fieldMeta.filter((f) => {
                  return pendingData[f.key] !== undefined && clean(pendingData[f.key]) !== clean(selectedManager[f.key]);
                }).map(f => ({
                  ...f,
                  currentVal: selectedManager[f.key] || "Not set",
                  newVal: pendingData[f.key]
                }));

                if (changedItems.length === 0) {
                  changedItems = fieldMeta.filter(f => pendingData[f.key]).map(f => ({
                    ...f,
                    currentVal: selectedManager[f.key] || "Not set",
                    newVal: pendingData[f.key]
                  }));
                }

                if (changedItems.length === 0) return null;

                return (
                  <div className="space-y-3 bg-purple-50 border-2 border-purple-300 p-4 rounded-2xl shadow-sm">
                    <div className="flex items-center justify-between border-b border-purple-200 pb-2">
                      <h4 className="text-xs font-black text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-purple-700" /> Pending Profile Edit Request ({changedItems.length})
                      </h4>
                      <span className="px-2.5 py-0.5 bg-purple-700 text-white text-[10px] font-bold uppercase rounded-full">
                        Awaiting Approval
                      </span>
                    </div>

                    {/* Modification Statement */}
                    <div className="p-3 bg-white border border-purple-200 rounded-xl text-xs text-purple-950 font-bold leading-relaxed shadow-sm">
                      📢 {getModifiedStatement(selectedManager, pendingData)}
                    </div>

                    {/* Side by Side Comparison Audit Table */}
                    <div className="bg-white rounded-xl border border-purple-200/90 overflow-hidden shadow-sm">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-purple-100/70 text-purple-900 uppercase font-black tracking-wider text-[10px] border-b border-purple-200">
                          <tr>
                            <th className="px-4 py-2.5">Field Name</th>
                            <th className="px-4 py-2.5">Current Active Value</th>
                            <th className="px-4 py-2.5">Requested New Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-purple-100/60 font-medium">
                          {changedItems.map((item) => (
                            <tr key={item.key} className="hover:bg-purple-50/40 transition">
                              <td className="px-4 py-3 font-bold text-neutral-800">{item.label}</td>
                              <td className="px-4 py-3 text-neutral-500">
                                <span className="bg-neutral-100 text-neutral-600 px-2.5 py-1 rounded-md line-through text-[11px] font-mono">
                                  {item.currentVal}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-bold text-emerald-800">
                                <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-md text-[11px] font-mono inline-flex items-center gap-1.5 shadow-2xs">
                                  <span className="text-emerald-600 font-black">→</span> {item.newVal}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleApproveProfile(selectedManager.id)}
                        disabled={updatingId === selectedManager.id}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow transition flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve Profile Edits
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRejectProfile(selectedManager.id)}
                        disabled={updatingId === selectedManager.id}
                        className="px-4 py-2.5 bg-neutral-200 hover:bg-neutral-300 text-neutral-800 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5"
                      >
                        <XCircle className="h-4 w-4" /> Reject Edits
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Section 4: Articles / News Published by Area Manager */}
              <div className="space-y-3 bg-purple-50/50 p-4 rounded-2xl border border-purple-200/70">
                <div className="flex items-center justify-between border-b border-purple-100 pb-2">
                  <h4 className="text-xs font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-purple-700" /> 4. News / Articles Added by this Area Manager
                  </h4>
                  <span className="px-2.5 py-0.5 bg-purple-600 text-white text-xs font-bold rounded-full">
                    {selectedManager.publishedCount || selectedManager.publishedArticles?.length || 0} Total
                  </span>
                </div>

                {(!selectedManager.publishedArticles || selectedManager.publishedArticles.length === 0) ? (
                  <p className="text-xs text-neutral-500 italic py-2">No news articles published by this Area Manager yet.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {selectedManager.publishedArticles.map((art) => (
                      <div key={art.id} className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-purple-100 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {art.imageUrl && (
                            <img src={art.imageUrl} alt="" className="h-8 w-8 object-cover rounded-lg shrink-0 border" />
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-neutral-900 truncate">
                              <FormattedText text={art.title} />
                            </div>
                            <div className="text-[10px] text-neutral-500 flex items-center gap-2">
                              <span>Views: {art.views || 0}</span>
                              {art.author && <span>• Added by: {art.author}</span>}
                            </div>
                          </div>
                        </div>

                        {art.slug && (
                          <a
                            href={`/article/${art.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg shrink-0"
                            title="View News Article"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between border-t border-neutral-100 pt-4">
              {(() => {
                const currentStatus = (selectedManager.accountStatus || "pending").toLowerCase();
                const isPending = currentStatus === "pending" || currentStatus === "";

                if (isPending) {
                  return (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStatusChange(selectedManager.id, "active")}
                        disabled={updatingId === selectedManager.id}
                        className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-extrabold shadow transition flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve Account
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(selectedManager.id, "rejected")}
                        disabled={updatingId === selectedManager.id}
                        className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-extrabold shadow transition flex items-center gap-1.5"
                      >
                        <XCircle className="h-4 w-4" /> Reject Account
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-neutral-600 uppercase tracking-wider">Account Status:</span>
                    <StatusToggleSwitch
                      isChecked={currentStatus === "active" || currentStatus === "approved"}
                      onChange={() => {
                        const isCurrentlyActive = currentStatus === "active" || currentStatus === "approved";
                        handleStatusChange(selectedManager.id, isCurrentlyActive ? "inactive" : "active");
                      }}
                      disabled={updatingId === selectedManager.id}
                    />
                  </div>
                );
              })()}

              <button
                onClick={() => setSelectedManager(null)}
                className="px-5 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-bold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Frameless Profile Photo Lightbox Modal with X Icon */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewImage(null)}
        >
          <div 
            className="relative max-w-2xl max-h-[85vh] rounded-3xl overflow-hidden shadow-2xl border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Right X Symbol */}
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="absolute top-3 right-3 z-10 h-9 w-9 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md border border-white/20 transition shadow-lg"
              title="Close Image"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Full Profile Image */}
            <img
              src={previewImage.url}
              alt={previewImage.name}
              className="w-full h-full object-contain max-h-[80vh] rounded-3xl block"
            />
          </div>
        </div>
      )}
    </div>
  );
}
