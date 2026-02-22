// src/pages/CustomerSignupPage.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import api from "../lib/axios";
import { toast } from "react-hot-toast";

const STEP_LABELS = ["Create login", "Date of birth", "Address", "Documents"];

// shared input styles – stronger border like SoFi
const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white " +
  "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500";

const selectClass =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white " +
  "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500";

export default function CustomerSignupPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    // step 1
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    acceptTerms: false,

    // step 2
    dateOfBirth: "",
    phone: "",

    // step 3
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "CD", // 🇨🇩 default Congo (DRC)

    // step 4 (only used to decide if we push user to KYC after signup)
    documentType: "carte_identite",
    documentNumber: "",
    documentCountry: "Congo (DRC)",
    documentFileFront: null,
    documentFileBack: null,
  });

  const updateField = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const validateStep = () => {
    if (step === 0) {
      if (!form.firstName || !form.lastName || !form.email || !form.password) {
        toast.error("Please fill your name, email and password.");
        return false;
      }
      if (form.password.length < 8) {
        toast.error("Password must be at least 8 characters.");
        return false;
      }
      if (form.password !== form.confirmPassword) {
        toast.error("Passwords do not match.");
        return false;
      }
      if (!form.acceptTerms) {
        toast.error("You must accept the terms to continue.");
        return false;
      }
    } else if (step === 1) {
      if (!form.dateOfBirth) {
        toast.error("Please enter your date of birth.");
        return false;
      }
    } else if (step === 2) {
      if (!form.addressLine1 || !form.city || !form.state || !form.postalCode) {
        toast.error("Please complete your address.");
        return false;
      }
    }
    // 🔹 Step 3 (Documents) is optional now:
    // user can skip and upload later in KYC/Profile
    return true;
  };

  const handleNext = () => {
    if (!validateStep()) return;
    if (step < STEP_LABELS.length - 1) {
      setStep((s) => s + 1);
    }
  };

  const handlePrev = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;

    setLoading(true);
    try {
      // send only what backend expects for signupCustomer
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone || null,
        dateOfBirth: form.dateOfBirth || null,
        addressLine1: form.addressLine1,
        city: form.city,
        country: form.country || "CD",
      };

      const res = await api.post("/auth/signup", payload);

      toast.success("Account created! Check your email for the OTP.");

      // 🔥 Decide where to send the user next:
      // If they already entered some document info or chose files,
      // push them directly to the KYC page to upload & see the status.
      const hasDocIntent =
        !!form.documentNumber ||
        !!form.documentFileFront ||
        !!form.documentFileBack;

      if (hasDocIntent) {
        // 👇 adjust route if your KYC route path is different
        navigate("/customer/kyc", { replace: true });
      } else {
        // they can upload docs later from profile/KYC
        navigate("/customer/home", { replace: true });
      }

      console.log("Signup response", res.data);
    } catch (err) {
      console.error("Customer signup error:", err);
      const msg =
        err.response?.data?.message || "Unable to sign up. Please try again.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Legal first name
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) => updateField("firstName", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Legal last name
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) => updateField("lastName", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Create password
              </label>
              <div className="mt-1 relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  className={`${inputClass} pr-10`}
                  placeholder="At least 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Confirm password
              </label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) =>
                  updateField("confirmPassword", e.target.value)
                }
                className={inputClass}
              />
            </div>

            <label className="flex items-start gap-2 text-[11px] text-slate-500">
              <input
                type="checkbox"
                checked={form.acceptTerms}
                onChange={(e) =>
                  updateField("acceptTerms", e.target.checked)
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>
                By creating an account I agree to Okapi’s Terms of Use and
                Privacy Policy.
              </span>
            </label>
          </div>
        );

      case 1:
        return (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              You must be 18 or older to open an Okapi account.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Date of birth
              </label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) =>
                  updateField("dateOfBirth", e.target.value)
                }
                className={`${inputClass} appearance-none`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Mobile number (optional)
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+243 000 000 000"
                className={inputClass}
              />
              <p className="mt-1 text-[11px] text-slate-400">
                We use your phone for security alerts and 2-step verification.
              </p>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              This should be your primary residential address.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Street address
              </label>
              <input
                type="text"
                value={form.addressLine1}
                onChange={(e) => updateField("addressLine1", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Apartment, unit, etc. (optional)
              </label>
              <input
                type="text"
                value={form.addressLine2}
                onChange={(e) => updateField("addressLine2", e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  City
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  State / Province
                </label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-[1fr_1fr] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  ZIP / Postal code
                </label>
                <input
                  type="text"
                  value={form.postalCode}
                  onChange={(e) =>
                    updateField("postalCode", e.target.value)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Country
                </label>
                <select
                  value={form.country}
                  onChange={(e) => updateField("country", e.target.value)}
                  className={selectClass}
                >
                  <option value="CD">Congo (DRC)</option>
                  <option value="US">United States</option>
                  <option value="CA">Canada</option>
                  <option value="FR">France</option>
                  <option value="GB">United Kingdom</option>
                </select>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              Okapi verifies your identity with your official document. You can
              upload it now (recommended) or skip and upload later from your
              Profile / KYC page.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Document type (optional)
              </label>
              <select
                value={form.documentType}
                onChange={(e) =>
                  updateField("documentType", e.target.value)
                }
                className={selectClass}
              >
                <option value="carte_electeur">Carte d&apos;électeur</option>
                <option value="passeport">Passeport</option>
                <option value="permis_conduire">Permis de conduire</option>
                <option value="carte_identite">Carte d&apos;identité</option>
                <option value="autre">Autre</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Document number (optional)
              </label>
              <input
                type="text"
                value={form.documentNumber}
                onChange={(e) =>
                  updateField("documentNumber", e.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Country of issue (optional)
              </label>
              <input
                type="text"
                value={form.documentCountry}
                onChange={(e) =>
                  updateField("documentCountry", e.target.value)
                }
                className={inputClass}
              />
            </div>

            {/* Uploads – only used to decide redirect to KYC after signup */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Front of document (optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    updateField(
                      "documentFileFront",
                      e.target.files?.[0] || null
                    )
                  }
                  className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Back of document (optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    updateField(
                      "documentFileBack",
                      e.target.files?.[0] || null
                    )
                  }
                  className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              You’ll be able to review your KYC status and re-upload documents
              from the dedicated KYC page after signup.
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8">
        {/* Header / progress */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-emerald-500">
              Okapi Banking
            </div>
            <h1 className="mt-2 text-xl sm:text-2xl font-semibold text-slate-900">
              Open your Okapi account
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Step {step + 1} of {STEP_LABELS.length}: {STEP_LABELS[step]}
            </p>
          </div>
          <Link
            to="/customer-login"
            className="text-[11px] text-emerald-600 hover:text-emerald-700"
          >
            Already a customer? Log in
          </Link>
        </div>

        {/* Progress bar */}
        <div className="flex items-center gap-2 mb-6">
          {STEP_LABELS.map((label, idx) => {
            const done = idx < step;
            const active = idx === step;
            return (
              <div key={label} className="flex-1 flex items-center gap-2">
                <div
                  className={`h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-semibold ${
                    done
                      ? "bg-emerald-500 text-white"
                      : active
                      ? "bg-slate-900 text-emerald-300"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {idx + 1}
                </div>
                <div className="hidden sm:block text-[11px] text-slate-500">
                  {label}
                </div>
                {idx < STEP_LABELS.length - 1 && (
                  <div className="flex-1 h-px bg-slate-200" />
                )}
              </div>
            );
          })}
        </div>

        {/* Step content */}
        <div className="mb-6">{renderStep()}</div>

        {/* Buttons */}
        <div className="flex justify-between items-center">
          <button
            type="button"
            onClick={handlePrev}
            disabled={step === 0 || loading}
            className={`inline-flex items-center px-3 py-2 rounded-xl border text-xs ${
              step === 0 || loading
                ? "border-slate-200 text-slate-300 cursor-not-allowed"
                : "border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            Back
          </button>

          {step < STEP_LABELS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={loading}
              className="inline-flex items-center px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="inline-flex items-center px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading ? "Creating account…" : "Create account"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}




















































// // src/pages/CustomerSignupPage.jsx
// import React, { useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { Eye, EyeOff } from "lucide-react";
// import api from "../lib/axios";
// import { toast } from "react-hot-toast";

// const STEP_LABELS = ["Create login", "Date of birth", "Address", "Documents"];

// // shared input styles – stronger border like SoFi
// const inputClass =
//   "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white " +
//   "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500";

// const selectClass =
//   "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white " +
//   "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500";

// export default function CustomerSignupPage() {
//   const navigate = useNavigate();

//   const [step, setStep] = useState(0);
//   const [showPassword, setShowPassword] = useState(false);
//   const [loading, setLoading] = useState(false);

//   const [form, setForm] = useState({
//     // step 1
//     firstName: "",
//     lastName: "",
//     email: "",
//     password: "",
//     confirmPassword: "",
//     acceptTerms: false,

//     // step 2
//     dateOfBirth: "",
//     phone: "",

//     // step 3
//     addressLine1: "",
//     addressLine2: "",
//     city: "",
//     state: "",
//     postalCode: "",
//     country: "CD", // 🇨🇩 default Congo (DRC)

//     // step 4
//     documentType: "carte_identite",
//     documentNumber: "",
//     documentCountry: "Congo (DRC)",

//     // uploads (front/back)
//     documentFileFront: null,
//     documentFileBack: null,
//   });

//   const updateField = (field, value) =>
//     setForm((prev) => ({ ...prev, [field]: value }));

//   const validateStep = () => {
//     if (step === 0) {
//       if (!form.firstName || !form.lastName || !form.email || !form.password) {
//         toast.error("Please fill your name, email and password.");
//         return false;
//       }
//       if (form.password.length < 8) {
//         toast.error("Password must be at least 8 characters.");
//         return false;
//       }
//       if (form.password !== form.confirmPassword) {
//         toast.error("Passwords do not match.");
//         return false;
//       }
//       if (!form.acceptTerms) {
//         toast.error("You must accept the terms to continue.");
//         return false;
//       }
//     } else if (step === 1) {
//       if (!form.dateOfBirth) {
//         toast.error("Please enter your date of birth.");
//         return false;
//       }
//     } else if (step === 2) {
//       if (!form.addressLine1 || !form.city || !form.state || !form.postalCode) {
//         toast.error("Please complete your address.");
//         return false;
//       }
//     } else if (step === 3) {
//       if (!form.documentNumber) {
//         toast.error("Please provide your document number.");
//         return false;
//       }
//     }
//     return true;
//   };

//   const handleNext = () => {
//     if (!validateStep()) return;
//     if (step < STEP_LABELS.length - 1) {
//       setStep((s) => s + 1);
//     }
//   };

//   const handlePrev = () => {
//     if (step > 0) setStep((s) => s - 1);
//   };

//   const handleSubmit = async () => {
//     if (!validateStep()) return;

//     setLoading(true);
//     try {
//       // send only what backend expects for signupCustomer
//       const payload = {
//         firstName: form.firstName.trim(),
//         lastName: form.lastName.trim(),
//         email: form.email.trim(),
//         password: form.password,
//         phone: form.phone || null,
//         dateOfBirth: form.dateOfBirth || null,
//         addressLine1: form.addressLine1,
//         city: form.city,
//         country: form.country || "CD",
//       };

//       const res = await api.post("/auth/signup", payload);

//       // OPTIONAL: after signup, you can send the document info + file
//       // to /api/kyc/documents using FormData (customer self-service).
//       // Example skeleton (adjust field names to your KYC route):
//       //
//       // if (form.documentFileFront) {
//       //   const fd = new FormData();
//       //   fd.append("documentType", form.documentType);
//       //   fd.append("documentNumber", form.documentNumber);
//       //   fd.append("documentCountry", form.documentCountry);
//       //   fd.append("side", "front");
//       //   fd.append("file", form.documentFileFront);
//       //   await api.post("/kyc/documents", fd, {
//       //     headers: { "Content-Type": "multipart/form-data" },
//       //   });
//       // }
//       // if (form.documentFileBack) { ... side: "back" ... }

//       toast.success("Account created! Check your email for the OTP.");
//       navigate("/customer-login", { replace: true });
//       console.log("Signup response", res.data);
//     } catch (err) {
//       console.error("Customer signup error:", err);
//       const msg =
//         err.response?.data?.message || "Unable to sign up. Please try again.";
//       toast.error(msg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const renderStep = () => {
//     switch (step) {
//       case 0:
//         return (
//           <div className="space-y-4">
//             <div className="grid sm:grid-cols-2 gap-3">
//               <div>
//                 <label className="block text-xs font-medium text-slate-600">
//                   Legal first name
//                 </label>
//                 <input
//                   type="text"
//                   value={form.firstName}
//                   onChange={(e) => updateField("firstName", e.target.value)}
//                   className={inputClass}
//                 />
//               </div>
//               <div>
//                 <label className="block text-xs font-medium text-slate-600">
//                   Legal last name
//                 </label>
//                 <input
//                   type="text"
//                   value={form.lastName}
//                   onChange={(e) => updateField("lastName", e.target.value)}
//                   className={inputClass}
//                 />
//               </div>
//             </div>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Email
//               </label>
//               <input
//                 type="email"
//                 value={form.email}
//                 onChange={(e) => updateField("email", e.target.value)}
//                 className={inputClass}
//               />
//             </div>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Create password
//               </label>
//               <div className="mt-1 relative">
//                 <input
//                   type={showPassword ? "text" : "password"}
//                   value={form.password}
//                   onChange={(e) => updateField("password", e.target.value)}
//                   className={`${inputClass} pr-10`}
//                   placeholder="At least 8 characters"
//                 />
//                 <button
//                   type="button"
//                   onClick={() => setShowPassword((s) => !s)}
//                   className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600"
//                 >
//                   {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
//                 </button>
//               </div>
//             </div>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Confirm password
//               </label>
//               <input
//                 type="password"
//                 value={form.confirmPassword}
//                 onChange={(e) =>
//                   updateField("confirmPassword", e.target.value)
//                 }
//                 className={inputClass}
//               />
//             </div>

//             <label className="flex items-start gap-2 text-[11px] text-slate-500">
//               <input
//                 type="checkbox"
//                 checked={form.acceptTerms}
//                 onChange={(e) =>
//                   updateField("acceptTerms", e.target.checked)
//                 }
//                 className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
//               />
//               <span>
//                 By creating an account I agree to Okapi’s Terms of Use and
//                 Privacy Policy.
//               </span>
//             </label>
//           </div>
//         );

//       case 1:
//         return (
//           <div className="space-y-4">
//             <p className="text-xs text-slate-500">
//               You must be 18 or older to open an Okapi account.
//             </p>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Date of birth
//               </label>
//               <input
//                 type="date"
//                 value={form.dateOfBirth}
//                 onChange={(e) =>
//                   updateField("dateOfBirth", e.target.value)
//                 }
//                 className={`${inputClass} appearance-none`}
//               />
//             </div>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Mobile number (optional)
//               </label>
//               <input
//                 type="tel"
//                 value={form.phone}
//                 onChange={(e) => updateField("phone", e.target.value)}
//                 placeholder="+243 000 000 000"
//                 className={inputClass}
//               />
//               <p className="mt-1 text-[11px] text-slate-400">
//                 We use your phone for security alerts and 2-step verification.
//               </p>
//             </div>
//           </div>
//         );

//       case 2:
//         return (
//           <div className="space-y-4">
//             <p className="text-xs text-slate-500">
//               This should be your primary residential address.
//             </p>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Street address
//               </label>
//               <input
//                 type="text"
//                 value={form.addressLine1}
//                 onChange={(e) => updateField("addressLine1", e.target.value)}
//                 className={inputClass}
//               />
//             </div>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Apartment, unit, etc. (optional)
//               </label>
//               <input
//                 type="text"
//                 value={form.addressLine2}
//                 onChange={(e) => updateField("addressLine2", e.target.value)}
//                 className={inputClass}
//               />
//             </div>

//             <div className="grid sm:grid-cols-2 gap-3">
//               <div>
//                 <label className="block text-xs font-medium text-slate-600">
//                   City
//                 </label>
//                 <input
//                   type="text"
//                   value={form.city}
//                   onChange={(e) => updateField("city", e.target.value)}
//                   className={inputClass}
//                 />
//               </div>
//               <div>
//                 <label className="block text-xs font-medium text-slate-600">
//                   State / Province
//                 </label>
//                 <input
//                   type="text"
//                   value={form.state}
//                   onChange={(e) => updateField("state", e.target.value)}
//                   className={inputClass}
//                 />
//               </div>
//             </div>

//             <div className="grid sm:grid-cols-[1fr_1fr] gap-3">
//               <div>
//                 <label className="block text-xs font-medium text-slate-600">
//                   ZIP / Postal code
//                 </label>
//                 <input
//                   type="text"
//                   value={form.postalCode}
//                   onChange={(e) =>
//                     updateField("postalCode", e.target.value)
//                   }
//                   className={inputClass}
//                 />
//               </div>
//               <div>
//                 <label className="block text-xs font-medium text-slate-600">
//                   Country
//                 </label>
//                 <select
//                   value={form.country}
//                   onChange={(e) => updateField("country", e.target.value)}
//                   className={selectClass}
//                 >
//                   <option value="CD">Congo (DRC)</option>
//                   <option value="US">United States</option>
//                   <option value="CA">Canada</option>
//                   <option value="FR">France</option>
//                   <option value="GB">United Kingdom</option>
//                 </select>
//               </div>
//             </div>
//           </div>
//         );

//       case 3:
//         return (
//           <div className="space-y-4">
//             <p className="text-xs text-slate-500">
//               Okapi verifies your identity with your official document.
//               Admin/Compliance can review your uploads in the KYC center.
//             </p>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Document type
//               </label>
//               <select
//                 value={form.documentType}
//                 onChange={(e) =>
//                   updateField("documentType", e.target.value)
//                 }
//                 className={selectClass}
//               >
//                 <option value="carte_electeur">Carte d&apos;électeur</option>
//                 <option value="passeport">Passeport</option>
//                 <option value="permis_conduire">Permis de conduire</option>
//                 <option value="carte_identite">Carte d&apos;identité</option>
//                 <option value="autre">Autre</option>
//               </select>
//             </div>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Document number
//               </label>
//               <input
//                 type="text"
//                 value={form.documentNumber}
//                 onChange={(e) =>
//                   updateField("documentNumber", e.target.value)
//                 }
//                 className={inputClass}
//               />
//             </div>

//             <div>
//               <label className="block text-xs font-medium text-slate-600">
//                 Country of issue
//               </label>
//               <input
//                 type="text"
//                 value={form.documentCountry}
//                 onChange={(e) =>
//                   updateField("documentCountry", e.target.value)
//                 }
//                 className={inputClass}
//               />
//             </div>

//             {/* Uploads */}
//             <div className="grid sm:grid-cols-2 gap-4">
//               <div>
//                 <label className="block text-xs font-medium text-slate-600">
//                   Front of document (image)
//                 </label>
//                 <input
//                   type="file"
//                   accept="image/*"
//                   onChange={(e) =>
//                     updateField("documentFileFront", e.target.files?.[0] || null)
//                   }
//                   className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
//                 />
//               </div>

//               <div>
//                 <label className="block text-xs font-medium text-slate-600">
//                   Back of document (optional)
//                 </label>
//                 <input
//                   type="file"
//                   accept="image/*"
//                   onChange={(e) =>
//                     updateField("documentFileBack", e.target.files?.[0] || null)
//                   }
//                   className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
//                 />
//               </div>
//             </div>

//             <p className="text-[11px] text-slate-400">
//               You can also upload or update your documents later from the Okapi
//               app. Your documents are encrypted and only visible to authorized
//               KYC/Compliance staff.
//             </p>
//           </div>
//         );

//       default:
//         return null;
//     }
//   };

//   return (
//     <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-8">
//       <div className="w-full max-w-3xl bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8">
//         {/* Header / progress */}
//         <div className="flex items-start justify-between gap-4 mb-6">
//           <div>
//             <div className="text-[11px] uppercase tracking-[0.22em] text-emerald-500">
//               Okapi Banking
//             </div>
//             <h1 className="mt-2 text-xl sm:text-2xl font-semibold text-slate-900">
//               Open your Okapi account
//             </h1>
//             <p className="mt-1 text-xs text-slate-500">
//               Step {step + 1} of {STEP_LABELS.length}: {STEP_LABELS[step]}
//             </p>
//           </div>
//           <Link
//             to="/customer-login"
//             className="text-[11px] text-emerald-600 hover:text-emerald-700"
//           >
//             Already a customer? Log in
//           </Link>
//         </div>

//         {/* Progress bar */}
//         <div className="flex items-center gap-2 mb-6">
//           {STEP_LABELS.map((label, idx) => {
//             const done = idx < step;
//             const active = idx === step;
//             return (
//               <div key={label} className="flex-1 flex items-center gap-2">
//                 <div
//                   className={`h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-semibold ${
//                     done
//                       ? "bg-emerald-500 text-white"
//                       : active
//                       ? "bg-slate-900 text-emerald-300"
//                       : "bg-slate-100 text-slate-400"
//                   }`}
//                 >
//                   {idx + 1}
//                 </div>
//                 <div className="hidden sm:block text-[11px] text-slate-500">
//                   {label}
//                 </div>
//                 {idx < STEP_LABELS.length - 1 && (
//                   <div className="flex-1 h-px bg-slate-200" />
//                 )}
//               </div>
//             );
//           })}
//         </div>

//         {/* Step content */}
//         <div className="mb-6">{renderStep()}</div>

//         {/* Buttons */}
//         <div className="flex justify-between items-center">
//           <button
//             type="button"
//             onClick={handlePrev}
//             disabled={step === 0 || loading}
//             className={`inline-flex items-center px-3 py-2 rounded-xl border text-xs ${
//               step === 0 || loading
//                 ? "border-slate-200 text-slate-300 cursor-not-allowed"
//                 : "border-slate-300 text-slate-700 hover:bg-slate-50"
//             }`}
//           >
//             Back
//           </button>

//           {step < STEP_LABELS.length - 1 ? (
//             <button
//               type="button"
//               onClick={handleNext}
//               disabled={loading}
//               className="inline-flex items-center px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
//             >
//               Next
//             </button>
//           ) : (
//             <button
//               type="button"
//               onClick={handleSubmit}
//               disabled={loading}
//               className="inline-flex items-center px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
//             >
//               {loading ? "Creating account…" : "Create account"}
//             </button>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }
