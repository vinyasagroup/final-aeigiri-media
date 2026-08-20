"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { 
  User, 
  Lock, 
  Mail, 
  Phone, 
  Calendar, 
  MapPin, 
  Briefcase, 
  Upload, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2 
} from "lucide-react";
import Logo from "@/components/common/Logo";
import { useAuth } from "@/contexts/AuthContext";
import { STATES_LIST, getDistrictsForState, getCitiesForDistrict } from "@/utils/locationData";
import Swal from "sweetalert2";

function AreaManagerRegisterForm() {
  const router = useRouter();
  const { register, isAreaManagerAuthenticated, isLoading } = useAuth();
  const fileInputRef = useRef(null);

  // Form State
  const [profilePhoto, setProfilePhoto] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [gender, setGender] = useState("Male");
  const [dob, setDob] = useState("");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [state, setState] = useState("Karnataka");
  const [district, setDistrict] = useState("Bengaluru Urban");
  const [cityTaluk, setCityTaluk] = useState("Bengaluru North");
  const [assignedArea, setAssignedArea] = useState("");

  const [employeeId] = useState(`AM-${Math.floor(100000 + Math.random() * 900000)}`);
  const [designation] = useState("Area Manager");
  const [joiningDate, setJoiningDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [accountStatus] = useState("Pending");
  const [officeAddress, setOfficeAddress] = useState("");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [registeredSuccess, setRegisteredSuccess] = useState(false);

  useEffect(() => {
    if (!isLoading && isAreaManagerAuthenticated) {
      router.replace("/area_manager");
    }
  }, [isLoading, isAreaManagerAuthenticated, router]);

  // Derived location dropdown options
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

  // Validation Checks
  const isFullNameValid = fullName.trim().length >= 2;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isMobileValid = mobileNumber.trim().replace(/\D/g, "").length === 10;
  const isGenderValid = Boolean(gender);
  const isDobValid = Boolean(dob);
  const isUsernameValid = username.trim().length >= 3;
  const isPasswordValid = password.length >= 4;
  const isConfirmPasswordValid = confirmPassword.length >= 4 && confirmPassword === password;
  const isStateValid = Boolean(state);
  const isDistrictValid = Boolean(district);
  const isCityTalukValid = Boolean(cityTaluk);
  const isAssignedAreaValid = assignedArea.trim().length >= 2;
  const isOfficeAddressValid = officeAddress.trim().length >= 5;

  // Sync username with email by default if empty or matches
  const handleEmailChange = (val) => {
    setEmail(val);
    if (!username || username === email) {
      setUsername(val);
    }
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("File size exceeds 5MB limit.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        setProfilePhoto(event.target?.result || "");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!isFullNameValid) {
      setError("Full Name must be at least 2 characters.");
      return;
    }

    if (!isEmailValid) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!isMobileValid) {
      setError("Mobile Number must be 10 digits.");
      return;
    }

    if (!isUsernameValid) {
      setError("Username is required.");
      return;
    }

    if (!isPasswordValid) {
      setError("Password must be at least 4 characters long.");
      return;
    }

    if (!isConfirmPasswordValid) {
      setError("Passwords do not match.");
      return;
    }

    if (!isAssignedAreaValid) {
      setError("Assigned Area / Zone is required.");
      return;
    }

    setSubmitting(true);

    try {
      await register({
        fullName,
        email,
        mobileNumber,
        gender,
        dob,
        profilePhoto,
        username,
        password,
        role: "area_manager",
        state,
        district,
        cityTaluk,
        assignedArea,
        employeeId,
        designation,
        joiningDate,
        accountStatus: "pending",
        officeAddress,
      });

      await Swal.fire({
        title: "Thank you for registering!",
        text: "Please wait for Admin approval.",
        icon: "success",
        confirmButtonText: "OK",
        confirmButtonColor: "#581c87",
      });

      router.push("/area_manager/login");
    } catch (authError) {
      setError(authError?.message || "Unable to register account.");
    } finally {
      setSubmitting(false);
    }
  };

  if (registeredSuccess) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg rounded-3xl border border-slate-200/80 bg-white shadow-2xl p-8 text-center space-y-6 my-8"
      >
        <div className="h-16 w-16 bg-amber-50 border border-amber-200 rounded-full flex items-center justify-center mx-auto text-amber-600">
          <CheckCircle2 className="h-8 w-8 text-amber-600" />
        </div>

        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Registration Submitted!</h2>
          <p className="mt-2 text-sm text-slate-600">
            Your Area Manager profile for <span className="font-semibold text-slate-900">{fullName}</span> ({assignedArea}) has been registered.
          </p>
        </div>

        <div className="rounded-2xl bg-amber-50/70 border border-amber-200/70 p-4 text-xs text-amber-800 text-left space-y-2">
          <p className="font-bold flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" /> Pending Admin Approval
          </p>
          <p>
            Your account is currently set to <span className="font-semibold">Pending Approval</span>. Once an administrator approves your application from the Admin Panel, you will be able to log in.
          </p>
        </div>

        <div className="pt-2 flex flex-col gap-3">
          <Link
            href="/area_manager/login"
            className="w-full py-3 bg-purple-900 hover:bg-purple-950 text-white font-bold rounded-xl text-sm transition shadow-md"
          >
            Go to Area Manager Login
          </Link>
          <Link
            href="/"
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition"
          >
            Back to Site
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/5 p-6 sm:p-10 my-8"
    >
      {/* Top Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <Logo className="scale-100 origin-left" />
        <span className="self-start sm:self-auto rounded-full bg-purple-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-purple-800 border border-purple-100">
          AREA MANAGER REGISTRATION
        </span>
      </div>

      {/* Form Title & Subtitle */}
      <div className="mt-8">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Register Area Manager Account
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Fill in your personal, security, area assignment, and employment information to register your Area Manager profile.
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-10">
        {/* 1. PERSONAL INFORMATION */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-purple-900 font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3">
            <User className="h-4 w-4 text-purple-700" />
            <span>1. PERSONAL INFORMATION</span>
          </div>

          {/* Profile Photo Upload Zone */}
          <div className={`rounded-2xl border p-5 flex flex-col sm:flex-row items-center gap-5 transition-all ${
            profilePhoto 
              ? "border-2 border-emerald-500 bg-emerald-50/20" 
              : "border-dashed border-slate-200 bg-slate-50/50"
          }`}>
            <div className="h-20 w-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              {profilePhoto ? (
                <img src={profilePhoto} alt="Profile Preview" className="h-full w-full object-cover" />
              ) : (
                <User className="h-10 w-10 text-slate-300" />
              )}
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${profilePhoto ? "text-emerald-700 flex items-center justify-center sm:justify-start gap-1" : "text-slate-700"}`}>
                PROFILE PHOTO UPLOAD {profilePhoto && <CheckCircle2 className="h-4 w-4 text-emerald-600 inline" />}
              </h4>
              <p className="text-xs text-slate-400">
                Upload a profile photo (Max 5MB JPG/PNG)
              </p>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoSelect}
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`inline-flex items-center gap-2 px-4 py-2 bg-white border rounded-xl text-xs font-semibold shadow-sm transition ${
                  profilePhoto 
                    ? "border-emerald-300 text-emerald-700 hover:bg-emerald-50" 
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Upload className={`h-3.5 w-3.5 ${profilePhoto ? "text-emerald-600" : "text-slate-500"}`} />
                {profilePhoto ? "Change Photo" : "Select Image File"}
              </button>
            </div>
          </div>

          {/* Personal Info Inputs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isFullNameValid ? "text-emerald-700 font-bold flex items-center gap-1.5" : "text-slate-700 font-bold"
              }`}>
                <span>FULL NAME <span className="text-red-500">*</span></span>
                {isFullNameValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  required
                  className={`w-full rounded-xl pl-10 pr-10 py-3 text-sm outline-none transition ${
                    isFullNameValid
                      ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                  }`}
                />
                <User className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${isFullNameValid ? "text-emerald-600" : "text-slate-400"}`} />
                {isFullNameValid && (
                  <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                )}
              </div>
            </div>

            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isEmailValid ? "text-emerald-700 font-bold flex items-center gap-1.5" : "text-slate-700 font-bold"
              }`}>
                <span>EMAIL ADDRESS <span className="text-red-500">*</span></span>
                {isEmailValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  placeholder="Enter email address"
                  required
                  className={`w-full rounded-xl pl-10 pr-10 py-3 text-sm outline-none transition ${
                    isEmailValid
                      ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                  }`}
                />
                <Mail className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${isEmailValid ? "text-emerald-600" : "text-slate-400"}`} />
                {isEmailValid && (
                  <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                )}
              </div>
            </div>

            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isMobileValid ? "text-emerald-700 font-bold flex items-center gap-1.5" : "text-slate-700 font-bold"
              }`}>
                <span>MOBILE NUMBER (10 DIGITS) <span className="text-red-500">*</span></span>
                {isMobileValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="10 digit mobile number"
                  required
                  className={`w-full rounded-xl pl-10 pr-10 py-3 text-sm outline-none transition ${
                    isMobileValid
                      ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                  }`}
                />
                <Phone className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${isMobileValid ? "text-emerald-600" : "text-slate-400"}`} />
                {isMobileValid && (
                  <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                  isGenderValid ? "text-emerald-700 font-bold flex items-center gap-1" : "text-slate-700 font-bold"
                }`}>
                  <span>GENDER</span>
                  {isGenderValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 inline" />}
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className={`w-full rounded-xl px-3 py-3 text-sm outline-none transition ${
                    isGenderValid
                      ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                  }`}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                  isDobValid ? "text-emerald-700 font-bold flex items-center gap-1" : "text-slate-700 font-bold"
                }`}>
                  <span>DATE OF BIRTH</span>
                  {isDobValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 inline" />}
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className={`w-full rounded-xl px-3 py-3 text-sm outline-none transition ${
                      isDobValid
                        ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                        : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. LOGIN INFORMATION */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-purple-900 font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3">
            <Lock className="h-4 w-4 text-purple-700" />
            <span>2. LOGIN INFORMATION</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isUsernameValid ? "text-emerald-700 font-bold flex items-center gap-1.5" : "text-slate-700 font-bold"
              }`}>
                <span>USERNAME <span className="text-red-500">*</span></span>
                {isUsernameValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin@aeigiri.com"
                  required
                  className={`w-full rounded-xl pl-4 pr-10 py-3 text-sm outline-none transition ${
                    isUsernameValid
                      ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      : "border border-slate-200 bg-slate-50/70 text-slate-900 focus:bg-white focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                  }`}
                />
                {isUsernameValid && (
                  <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                )}
              </div>
            </div>

            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isPasswordValid ? "text-emerald-700 font-bold flex items-center gap-1.5" : "text-slate-700 font-bold"
              }`}>
                <span>PASSWORD <span className="text-red-500">*</span></span>
                {isPasswordValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={`w-full rounded-xl pl-4 pr-10 py-3 text-sm outline-none transition ${
                    isPasswordValid
                      ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      : "border border-slate-200 bg-slate-50/70 text-slate-900 focus:bg-white focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isConfirmPasswordValid ? "text-emerald-700 font-bold flex items-center gap-1.5" : "text-slate-700 font-bold"
              }`}>
                <span>CONFIRM PASSWORD <span className="text-red-500">*</span></span>
                {isConfirmPasswordValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  className={`w-full rounded-xl pl-4 pr-10 py-3 text-sm outline-none transition ${
                    isConfirmPasswordValid
                      ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3. AREA ASSIGNMENT */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-purple-900 font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3">
            <MapPin className="h-4 w-4 text-purple-700" />
            <span>3. AREA ASSIGNMENT</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isStateValid ? "text-emerald-700 font-bold flex items-center gap-1" : "text-slate-700 font-bold"
              }`}>
                <span>STATE <span className="text-red-500">*</span></span>
                {isStateValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 inline" />}
              </label>
              <select
                value={state}
                onChange={(e) => handleStateChange(e.target.value)}
                className={`w-full rounded-xl px-3 py-3 text-sm outline-none transition ${
                  isStateValid
                    ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                    : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                }`}
              >
                {STATES_LIST.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isDistrictValid ? "text-emerald-700 font-bold flex items-center gap-1" : "text-slate-700 font-bold"
              }`}>
                <span>DISTRICT <span className="text-red-500">*</span></span>
                {isDistrictValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 inline" />}
              </label>
              <select
                value={district}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className={`w-full rounded-xl px-3 py-3 text-sm outline-none transition ${
                  isDistrictValid
                    ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                    : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                }`}
              >
                {districtOptions.map((dist) => (
                  <option key={dist} value={dist}>{dist}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isCityTalukValid ? "text-emerald-700 font-bold flex items-center gap-1" : "text-slate-700 font-bold"
              }`}>
                <span>CITY / TALUK</span>
                {isCityTalukValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 inline" />}
              </label>
              <select
                value={cityTaluk}
                onChange={(e) => setCityTaluk(e.target.value)}
                className={`w-full rounded-xl px-3 py-3 text-sm outline-none transition ${
                  isCityTalukValid
                    ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                    : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                }`}
              >
                {cityTalukOptions.map((ct) => (
                  <option key={ct} value={ct}>{ct}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isAssignedAreaValid ? "text-emerald-700 font-bold flex items-center gap-1.5" : "text-slate-700 font-bold"
              }`}>
                <span>ASSIGNED AREA / ZONE <span className="text-red-500">*</span></span>
                {isAssignedAreaValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={assignedArea}
                  onChange={(e) => setAssignedArea(e.target.value)}
                  placeholder="e.g. North Zone"
                  required
                  className={`w-full rounded-xl pl-4 pr-10 py-3 text-sm outline-none transition ${
                    isAssignedAreaValid
                      ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                  }`}
                />
                {isAssignedAreaValid && (
                  <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 4. EMPLOYMENT DETAILS */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-purple-900 font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3">
            <Briefcase className="h-4 w-4 text-purple-700" />
            <span>4. EMPLOYMENT DETAILS</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div>
              <label className="block text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                <span>EMPLOYEE ID</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              </label>
              <input
                type="text"
                value={employeeId}
                readOnly
                className="w-full rounded-xl border-2 border-emerald-500 bg-emerald-50/20 px-4 py-3 text-sm font-bold text-emerald-950 outline-none cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                <span>DESIGNATION</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              </label>
              <input
                type="text"
                value={designation}
                readOnly
                className="w-full rounded-xl border-2 border-emerald-500 bg-emerald-50/20 px-4 py-3 text-sm font-medium text-emerald-950 outline-none cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                <span>JOINING DATE</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              </label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full rounded-xl border-2 border-emerald-500 bg-emerald-50/20 px-3 py-3 text-sm text-emerald-950 font-medium outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                ACCOUNT STATUS
              </label>
              <input
                type="text"
                value={accountStatus}
                readOnly
                className="w-full rounded-xl border border-slate-200 bg-amber-50/60 px-3 py-3 text-sm font-bold text-amber-800 outline-none cursor-not-allowed"
              />
            </div>

            <div className="md:col-span-4">
              <label className={`block text-xs uppercase tracking-wider mb-2 transition-colors ${
                isOfficeAddressValid ? "text-emerald-700 font-bold flex items-center gap-1.5" : "text-slate-700 font-bold"
              }`}>
                <span>OFFICE ADDRESS</span>
                {isOfficeAddressValid && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
              </label>
              <textarea
                rows={3}
                value={officeAddress}
                onChange={(e) => setOfficeAddress(e.target.value)}
                placeholder="Enter complete office address..."
                className={`w-full rounded-xl p-4 text-sm outline-none transition ${
                  isOfficeAddressValid
                    ? "border-2 border-emerald-500 bg-emerald-50/20 text-emerald-950 font-medium focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                    : "border border-slate-200 bg-white text-slate-900 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                }`}
              />
            </div>
          </div>
        </div>

        {/* Submit Action */}
        <div className="pt-6 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-3 rounded-2xl bg-purple-900 hover:bg-purple-950 px-8 py-3.5 text-sm font-bold text-white transition-all shadow-lg shadow-purple-900/20 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? "SUBMITTING..." : "SUBMIT"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>

      {/* Footer Navigation Links */}
      <div className="mt-10 pt-6 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-500">
        <p>
          Already registered?{" "}
          <Link href="/area_manager/login" className="font-bold text-purple-900 hover:underline">
            Sign In as Area Manager
          </Link>
        </p>
        <Link href="/" className="hover:text-purple-900 hover:underline">
          Back to site
        </Link>
      </div>
    </motion.div>
  );
}

export default function AreaManagerRegisterPage() {
  return (
    <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-4">
      <Suspense fallback={<div className="text-purple-900 font-bold">Loading Registration Form...</div>}>
        <AreaManagerRegisterForm />
      </Suspense>
    </div>
  );
}
