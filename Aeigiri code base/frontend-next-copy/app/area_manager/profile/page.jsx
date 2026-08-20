"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { 
  User, 
  Save, 
  CheckCircle2, 
  Edit3, 
  X, 
  ChevronRight, 
  Camera,
  FileText,
  Plus,
  Eye,
  Calendar,
  ExternalLink
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useArticles } from "@/hooks/useArticles";
import { formatDate } from "@/utils/formatDate";
import { getCategoryLabel } from "@/utils/categoryLabel";
import { STATES_LIST, getDistrictsForState, getCitiesForDistrict } from "@/utils/locationData";
import { API_BASE_URL } from "@/utils/apiBase";
import Swal from "sweetalert2";

const getArticleImage = (art) => {
  const src = art?.image || art?.imageUrl || art?.thumbnail || art?.image_url;
  if (!src) return null;
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) return src;
  if (src.startsWith("/")) return `${API_BASE_URL}${src}`;
  return `${API_BASE_URL}/${src}`;
};

export default function AreaManagerProfilePage() {
  const { user, updateProfile, refreshSession } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const fileInputRef = useRef(null);

  const articleOptions = useMemo(() => {
    if (user) {
      return {
        createdById: user.id,
        author: user.fullName || user.username || user.email,
        myArticlesOnly: "true",
      };
    }
    return { myArticlesOnly: "true" };
  }, [user]);

  const { articles: myArticles, isLoading: articlesLoading } = useArticles(articleOptions);

  const [username, setUsername] = useState(user?.username || "");
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || "");
  const [gender, setGender] = useState(user?.gender || "Male");
  const [dob, setDob] = useState(user?.dob || "");

  const [state, setState] = useState(user?.state || "");
  const [district, setDistrict] = useState(user?.district || "");
  const [cityTaluk, setCityTaluk] = useState(user?.cityTaluk || "");
  const [assignedArea, setAssignedArea] = useState(user?.assignedArea || "");

  const [employeeId] = useState(user?.employeeId || "");
  const [designation] = useState(user?.designation || "Area Manager");
  const [joiningDate, setJoiningDate] = useState(user?.joiningDate || "");
  const [accountStatus, setAccountStatus] = useState(user?.accountStatus || "Active");
  const [officeAddress, setOfficeAddress] = useState(user?.officeAddress || "");
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (refreshSession) refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (user) {
      setUsername(user.username || "");
      setFullName(user.fullName || "");
      setEmail(user.email || "");
      setMobileNumber(user.mobileNumber || "");
      setGender(user.gender || "Male");
      setDob(user.dob || "");
      setState(user.state || "");
      setDistrict(user.district || "");
      setCityTaluk(user.cityTaluk || "");
      setAssignedArea(user.assignedArea || "");
      setJoiningDate(user.joiningDate || "");
      setAccountStatus(user.accountStatus || "Active");
      setOfficeAddress(user.officeAddress || "");
      setProfilePhoto(user.profilePhoto || "");
    }
  }, [user]);

  const districtOptions = getDistrictsForState(state);
  const cityTalukOptions = getCitiesForDistrict(state, district);

  const handleStateChange = (newState) => {
    setState(newState);
    const newDistricts = getDistrictsForState(newState);
    const firstDistrict = newDistricts[0] || "";
    setDistrict(firstDistrict);
    const newCities = getCitiesForDistrict(newState, firstDistrict);
    setCityTaluk(newCities[0] || "");
  };

  const handleDistrictChange = (newDistrict) => {
    setDistrict(newDistrict);
    const newCities = getCitiesForDistrict(state, newDistrict);
    setCityTaluk(newCities[0] || "");
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      Swal.fire({
        title: "Invalid File",
        text: "Please select an image file (JPEG, PNG, WEBP).",
        icon: "error",
        confirmButtonColor: "#7c3aed",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      setProfilePhoto(dataUrl);
      try {
        await updateProfile({ profilePhoto: dataUrl });
        Swal.fire({
          title: "Profile Photo Updated!",
          text: "Your profile picture has been saved.",
          icon: "success",
          confirmButtonColor: "#7c3aed",
          timer: 1600,
          showConfirmButton: false,
        });
      } catch (err) {
        Swal.fire({
          title: "Upload Failed",
          text: err?.message || "Failed to update profile photo.",
          icon: "error",
          confirmButtonColor: "#7c3aed",
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (newPassword) {
      if (!currentPassword) {
        Swal.fire({
          title: "Password Error",
          text: "Please enter your current password to change your password.",
          icon: "error",
          confirmButtonColor: "#7c3aed",
        });
        return;
      }
      if (newPassword !== confirmPassword) {
        Swal.fire({
          title: "Password Mismatch",
          text: "New passwords do not match.",
          icon: "error",
          confirmButtonColor: "#7c3aed",
        });
        return;
      }
      if (newPassword.length < 4) {
        Swal.fire({
          title: "Weak Password",
          text: "New password must be at least 4 characters long.",
          icon: "error",
          confirmButtonColor: "#7c3aed",
        });
        return;
      }
    }

    setSubmitting(true);

    try {
      await updateProfile({
        username: username !== user?.username ? username : undefined,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
        fullName,
        email,
        mobileNumber,
        gender,
        dob,
        state,
        district,
        cityTaluk,
        assignedArea,
        officeAddress,
      });

      Swal.fire({
        title: "Submitted for Approval!",
        text: "Your requested profile edits have been sent to the Administrator. Changes will take effect once approved.",
        icon: "info",
        confirmButtonColor: "#7c3aed",
        timer: 3000,
        showConfirmButton: true,
      });

      setIsEditing(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      Swal.fire({
        title: "Update Failed",
        text: err?.message || "Failed to update profile.",
        icon: "error",
        confirmButtonColor: "#7c3aed",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isActive = (accountStatus || "").toLowerCase() === "active" || (accountStatus || "").toLowerCase() === "approved";

  return (
    <div className="min-h-screen bg-neutral-50/60 p-3 sm:p-5 space-y-4">
      {/* Top Header */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 pb-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-700 mb-0.5">
            <span>Aeigiri News</span>
            <ChevronRight className="h-3 w-3" />
            <span>Area Manager Portal</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight">
            Area Manager Profile
          </h1>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
            isEditing 
              ? "bg-neutral-200 text-neutral-800 hover:bg-neutral-300" 
              : "bg-purple-700 hover:bg-purple-800 text-white shadow-sm"
          }`}
        >
          {isEditing ? (
            <>
              <X className="h-3.5 w-3.5" /> Cancel
            </>
          ) : (
            <>
              <Edit3 className="h-3.5 w-3.5" /> Edit Profile
            </>
          )}
        </button>
      </div>

      {user?.pendingProfile && (
        <div className="max-w-7xl mx-auto bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs text-amber-900 shadow-sm">
          <div className="flex items-center gap-2.5 font-bold">
            <span className="h-3 w-3 rounded-full bg-amber-500 animate-ping shrink-0" />
            <span>
              Pending Approval: You have submitted profile edits that are currently awaiting Administrator review. Once approved, your new profile details will be active.
            </span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-4">
        {/* MAIN TOP SECTION: Left Profile Card + Right Purple Badge Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left Main Profile Card (Span 2) */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-purple-100 p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
              {/* Hidden File Input */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageSelect}
                accept="image/*"
                className="hidden"
              />

              <div 
                onClick={() => fileInputRef.current?.click()}
                className="relative shrink-0 cursor-pointer group"
                title="Click to upload profile photo"
              >
                <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-gradient-to-br from-purple-600 to-purple-900 text-white flex items-center justify-center font-black text-2xl sm:text-3xl shadow-sm border-2 border-white overflow-hidden relative">
                  {profilePhoto || user?.profilePhoto ? (
                    <img src={profilePhoto || user.profilePhoto} alt="" className="h-full w-full object-cover" />
                  ) : (
                    fullName.charAt(0).toUpperCase() || "A"
                  )}
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-[9px] font-bold">
                    <Camera className="h-5 w-5" />
                  </div>
                </div>
                <div className={`absolute bottom-0 right-0 h-5 w-5 rounded-full border-2 border-white flex items-center justify-center text-white ${
                  isActive ? "bg-emerald-500" : "bg-amber-500"
                }`}>
                  <Camera className="h-2.5 w-2.5" />
                </div>
              </div>

              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 truncate">
                    {fullName || username || "Area Manager"}
                  </h2>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isActive 
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200" 
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
                    {isActive ? "Verified Active Partner" : "Pending Activation"}
                  </span>
                </div>

                <div className="text-xs font-bold text-purple-800 uppercase tracking-wider">
                  {designation} • {employeeId}
                </div>

                {/* Compact Info Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 pt-2.5 text-xs border-t border-neutral-100">
                  <div>
                    <span className="text-neutral-400 block text-[10px] uppercase tracking-wider">Joined:</span>
                    <span className="font-bold text-neutral-800">{joiningDate || "Active"}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px] uppercase tracking-wider">City/State:</span>
                    <span className="font-bold text-neutral-800">{cityTaluk ? `${cityTaluk}, ` : ""}{state}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px] uppercase tracking-wider">Email:</span>
                    <span className="font-bold text-neutral-800 truncate block max-w-[160px]">{email || username}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px] uppercase tracking-wider">Phone:</span>
                    <span className="font-bold text-neutral-800">{mobileNumber || "Not specified"}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px] uppercase tracking-wider">Assigned Zone:</span>
                    <span className="font-bold text-purple-900">{assignedArea || "Not specified"}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px] uppercase tracking-wider">District:</span>
                    <span className="font-bold text-neutral-800">{district || "Not specified"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: OFFICIAL PURPLE CARD (Credit Card Style) */}
          <div className="lg:col-span-1">
            <div className="bg-gradient-to-br from-purple-800 via-purple-900 to-indigo-950 text-white rounded-2xl p-5 shadow-md relative overflow-hidden border border-purple-700/50 space-y-4 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-widest text-purple-300">
                      AEIGIRI NEWS NETWORK
                    </div>
                    <div className="text-xs font-extrabold uppercase text-white">
                      OFFICIAL AREA MANAGER BADGE
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-white/10 backdrop-blur-md rounded text-[9px] font-bold tracking-wider text-purple-200 uppercase border border-white/10">
                    VERIFIED
                  </span>
                </div>

                <div className="space-y-0.5 my-3">
                  <div className="text-lg font-black tracking-widest text-purple-100 font-mono">
                    {employeeId || "AM-741735"}
                  </div>
                  <div className="text-xs font-bold text-purple-300 uppercase tracking-wider truncate">
                    {fullName || username || "AREA MANAGER"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-purple-700/60">
                <div>
                  <div className="text-[9px] text-purple-300 uppercase">Assigned Zone</div>
                  <div className="font-bold text-white truncate">{assignedArea || "Not specified"}</div>
                </div>
                <div>
                  <div className="text-[9px] text-purple-300 uppercase">District/State</div>
                  <div className="font-bold text-white truncate">{district}, {state}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: Verification Credentials + Status Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Verification Credentials */}
          <div className="bg-white rounded-2xl border border-purple-100 p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-900 border-b border-neutral-100 pb-2">
              Verification & Designation Credentials
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-neutral-50 rounded-xl p-3.5 border border-neutral-200/80 space-y-0.5">
                <div className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">Official Designation</div>
                <div className="text-sm font-extrabold text-neutral-900">{designation}</div>
                <div className="text-xs text-purple-700 font-semibold">{employeeId}</div>
              </div>

              <div className="bg-neutral-50 rounded-xl p-3.5 border border-neutral-200/80 space-y-0.5">
                <div className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">Assigned Territory</div>
                <div className="text-sm font-extrabold text-purple-950">{assignedArea || district}</div>
                <div className="text-xs text-neutral-500">{district}, {state}</div>
              </div>
            </div>
          </div>

          {/* Active Status Timeline */}
          <div className="bg-white rounded-2xl border border-purple-100 p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-900 border-b border-neutral-100 pb-2">
              Account Status Timeline & Verification
            </h3>

            <div className="space-y-4 relative pl-5 before:absolute before:left-1.5 before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-purple-100">
              <div className="relative">
                <div className="absolute -left-5 top-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-emerald-100 flex items-center justify-center text-white text-[7px] font-bold">
                  ✓
                </div>
                <div className="text-xs font-extrabold text-neutral-900 uppercase">
                  AREA MANAGER ACCOUNT ACTIVE
                </div>
                <p className="text-[11px] text-neutral-500">
                  Authorized to publish news articles live for {assignedArea || district}.
                </p>
              </div>

              <div className="relative">
                <div className="absolute -left-5 top-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-emerald-100 flex items-center justify-center text-white text-[7px] font-bold">
                  ✓
                </div>
                <div className="text-xs font-extrabold text-neutral-900 uppercase">
                  TERRITORY & LOCATION CONFIRMED
                </div>
                <p className="text-[11px] text-neutral-500">
                  Configured for {cityTaluk || district}, {district}, {state}.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* EDIT FORM DRAWER */}
        {isEditing && (
          <div className="bg-white rounded-2xl border-2 border-purple-300 p-5 sm:p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between border-b border-purple-100 pb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-900">
                Edit Profile & Security Details
              </h3>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-neutral-400 hover:text-neutral-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-purple-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-purple-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-purple-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">State</label>
                  <select
                    value={state}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-2.5 py-2 text-xs font-medium focus:ring-2 focus:ring-purple-600 outline-none"
                  >
                    <option value="">Select State</option>
                    {STATES_LIST.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">District</label>
                  <select
                    value={district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-2.5 py-2 text-xs font-medium focus:ring-2 focus:ring-purple-600 outline-none"
                  >
                    <option value="">Select District</option>
                    {districtOptions.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">City / Taluk</label>
                  <select
                    value={cityTaluk}
                    onChange={(e) => setCityTaluk(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-2.5 py-2 text-xs font-medium focus:ring-2 focus:ring-purple-600 outline-none"
                  >
                    <option value="">Select City / Taluk</option>
                    {cityTalukOptions.map((ct) => (
                      <option key={ct} value={ct}>{ct}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Assigned Zone</label>
                  <input
                    type="text"
                    value={assignedArea}
                    onChange={(e) => setAssignedArea(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-purple-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs focus:ring-2 focus:ring-purple-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs focus:ring-2 focus:ring-purple-600 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-neutral-100 text-neutral-700 font-bold rounded-lg text-xs hover:bg-neutral-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-6 py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-lg shadow-sm text-xs disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {submitting ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Published Articles by this Area Manager */}
        <div className="bg-white rounded-2xl border border-purple-100 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-purple-50 text-purple-700 rounded-xl">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-neutral-900">
                  Published News & Articles
                </h3>
                <p className="text-xs text-neutral-400">
                  News articles created and published by {fullName || username || "you"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-purple-50 text-purple-700 rounded-full font-bold text-xs border border-purple-200">
                {myArticles.length} Published
              </span>
            </div>
          </div>

          {articlesLoading ? (
            <div className="text-center py-8 text-xs text-neutral-400 font-medium animate-pulse">
              Loading published articles...
            </div>
          ) : myArticles.length === 0 ? (
            <div className="text-center py-10 px-4 space-y-3 bg-purple-50/40 rounded-2xl border border-dashed border-purple-200">
              <div className="h-10 w-10 rounded-full bg-purple-100 text-purple-600 mx-auto flex items-center justify-center">
                <FileText className="h-5 w-5" />
              </div>
              <div className="font-extrabold text-xs text-neutral-800">No News Articles Published Yet</div>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                Articles you add will appear here and live on Aeigiri News Network.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {myArticles.map((article) => {
                const imageSrc = getArticleImage(article);
                return (
                  <Link
                    key={article.id}
                    href={`/article/${article.slug || article.id}`}
                    target="_blank"
                    className="group bg-neutral-50/70 hover:bg-white rounded-2xl border border-neutral-200/80 hover:border-purple-300 p-3.5 transition-all shadow-2xs hover:shadow-md flex flex-col justify-between cursor-pointer"
                  >
                    <div className="space-y-2.5">
                      {/* Thumbnail */}
                      <div className="h-36 w-full rounded-xl bg-purple-100 overflow-hidden relative border border-neutral-200/60">
                        {imageSrc ? (
                          <img
                            src={imageSrc}
                            alt={article.title || "News"}
                            className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-purple-400 font-bold text-xs">
                            No Image
                          </div>
                        )}
                        <span className="absolute top-2 right-2 px-2 py-0.5 bg-black/60 backdrop-blur-md text-white text-[9px] font-bold rounded-md uppercase">
                          {getCategoryLabel(article.category)}
                        </span>
                      </div>

                      {/* Title */}
                      <h4 className="font-extrabold text-xs text-neutral-900 line-clamp-2 leading-snug group-hover:text-purple-900 transition flex items-start justify-between gap-1">
                        <span>{article.title}</span>
                        <ExternalLink className="h-3.5 w-3.5 text-purple-600 opacity-0 group-hover:opacity-100 transition shrink-0 mt-0.5" />
                      </h4>
                    </div>

                    {/* Footer Stats & Date */}
                    <div className="pt-3 mt-3 border-t border-neutral-200/60 flex items-center justify-between text-[10px] text-neutral-500 font-semibold">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-neutral-400" />
                        {formatDate(article.date)}
                      </span>
                      <span className="flex items-center gap-1 text-purple-700 font-bold">
                        <Eye className="h-3 w-3" />
                        {article.views || 0} views
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
