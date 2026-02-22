// src/pages/CustomerProfilePage.jsx
import React, { useEffect, useState } from "react";
import CustomerLayout from "../components/CustomerLayout";
import { useBankAuthStore } from "../store/useBankAuthStore";
import { useKycStore } from "../store/kycStore";
import { useCustomerSecurityStore } from "../store/customerSecurityStore";
import axios from "../lib/axios";
import {
  Camera,
  ShieldCheck,
  Globe2,
  Bell,
  FileBadge2,
  Smartphone,
} from "lucide-react";

const sectionClass =
  "bg-white/95 rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm";

export default function CustomerProfilePage() {
  const { user, customer } = useBankAuthStore();
  const { documents, fetchMyDocuments } = useKycStore();
  const { events, fetchLoginEvents } = useCustomerSecurityStore();

  const [savingProfile, setSavingProfile] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    city: "",
    country: "",
  });

  // init local state from store on mount
  useEffect(() => {
    setProfile((prev) => ({
      ...prev,
      firstName: customer?.firstName || prev.firstName,
      lastName: customer?.lastName || prev.lastName,
      phone: customer?.phone || "",
      city: customer?.city || "",
      country: customer?.country || "CD",
    }));
  }, [customer]);

  useEffect(() => {
    fetchMyDocuments();
    fetchLoginEvents({ page: 1, limit: 5 });
  }, [fetchMyDocuments, fetchLoginEvents]);

  const lastEvent = events[0];
  const kycStatus = customer?.kycStatus || documents[0]?.status || "pending";

  const completion = (() => {
    let score = 20; // account setup
    if (customer?.avatarUrl) score += 10;
    if (customer?.phone) score += 10;
    if (customer?.city || customer?.country) score += 10;
    if (kycStatus === "verified") score += 30;
    if (events.length > 0) score += 10; // notifications / security active
    return Math.min(score, 100);
  })();

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await axios.put("/customer/profile", {
        firstName: profile.firstName,
        lastName: profile.lastName,
        phone: profile.phone,
        city: profile.city,
        country: profile.country,
      });
      // optionally refetch profile via useBankAuthStore.profile()
    } catch (err) {
      console.error("Save profile error:", err);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);

      const uploadRes = await axios.post("/upload/image", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const avatarUrl = uploadRes.data?.url;

      if (avatarUrl) {
        await axios.put("/customer/profile/avatar", { avatarUrl });
        // refresh profile if you have an endpoint
      }
    } catch (err) {
      console.error("Avatar upload error:", err);
    } finally {
      setAvatarUploading(false);
    }
  };

  const menuItems = [
    { id: "profile", label: "Profile" },
    { id: "security", label: "Security" },
    { id: "kyc", label: "KYC & documents" },
    { id: "notifications", label: "Notifications" },
    { id: "sessions", label: "Sessions" },
  ];

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <CustomerLayout>
      <div className="grid lg:grid-cols-[220px_minmax(0,1fr)_260px] gap-4 lg:gap-6">
        {/* LEFT MENU */}
        <aside className="hidden sm:block">
          <nav className="bg-white/95 rounded-2xl border border-slate-200 py-3">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                className="w-full text-left px-4 py-2 text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                {item.label}
              </button>
            ))}
            <div className="mt-2 border-t border-slate-100 pt-2 px-4">
              <button className="text-[11px] text-rose-500 hover:text-rose-600">
                Close account (coming soon)
              </button>
            </div>
          </nav>
        </aside>

        {/* MAIN CONTENT */}
        <main className="space-y-5">
          {/* Avatar + personal info */}
          <section id="profile" className={sectionClass}>
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Edit profile
            </h2>

            <div className="flex flex-col sm:flex-row gap-4 sm:items-center mb-4">
              <div className="relative h-20 w-20 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center">
                {customer?.avatarUrl ? (
                  <img
                    src={customer.avatarUrl}
                    alt="avatar"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-semibold text-slate-500">
                    {customer?.firstName?.[0] || user?.email?.[0] || "U"}
                  </span>
                )}
                <label className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] cursor-pointer border-2 border-white">
                  <Camera size={13} />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                </label>
              </div>

              <div className="text-xs text-slate-500">
                <div className="font-medium text-slate-900 mb-0.5">
                  Upload new photo
                </div>
                <p>At least 800x800px recommended. JPG or PNG is allowed.</p>
                {avatarUploading && (
                  <p className="mt-1 text-[11px] text-emerald-600">
                    Uploading photo…
                  </p>
                )}
              </div>
            </div>

            <form
              onSubmit={handleProfileSave}
              className="grid sm:grid-cols-2 gap-4 text-xs"
            >
              <div>
                <label className="block text-slate-600 mb-1">Full name</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={profile.firstName}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        firstName: e.target.value,
                      }))
                    }
                    className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
                    placeholder="First name"
                  />
                  <input
                    type="text"
                    value={profile.lastName}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        lastName: e.target.value,
                      }))
                    }
                    className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
                    placeholder="Last name"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">Email</label>
                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="w-full border border-slate-200 bg-slate-50 rounded-lg px-2 py-1.5 text-sm text-slate-500"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">Phone</label>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
                  placeholder="+243…"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">Location</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={profile.city}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, city: e.target.value }))
                    }
                    className="flex-1 border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
                    placeholder="City"
                  />
                  <input
                    type="text"
                    value={profile.country}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, country: e.target.value }))
                    }
                    className="w-24 border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
                    placeholder="CD"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 flex justify-end mt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 text-xs rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {savingProfile ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </section>

          {/* Security activity */}
          <section id="security" className={sectionClass}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Security & sessions
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600">
                <ShieldCheck size={14} />
                <span>Protected</span>
              </span>
            </div>

            <div className="text-[11px] text-slate-500 mb-3">
              We show the last logins, devices and suspicious attempts on your
              account.
            </div>

            <div className="space-y-2 text-[11px]">
              {events.length === 0 ? (
                <div className="text-slate-400">
                  No recent security events. This is where you’ll see new devices,
                  failed logins, etc.
                </div>
              ) : (
                events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-7 w-7 rounded-full bg-slate-900 text-emerald-200 flex items-center justify-center">
                        <Smartphone size={14} />
                      </span>
                      <div>
                        <div className="font-medium text-slate-900">
                          {ev.isSuccessful ? "Successful login" : "Failed login"}
                        </div>
                        <div className="text-slate-500">
                          {ev.ipAddress || "Unknown IP"} •{" "}
                          {ev.userAgent?.slice(0, 40) || "Device"} •{" "}
                          {new Date(ev.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    {ev.suspiciousReason && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                        {ev.suspiciousReason}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* KYC */}
          <section id="kyc" className={sectionClass}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                KYC & identity documents
              </h2>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                  kycStatus === "verified"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                    : kycStatus === "rejected"
                    ? "bg-rose-50 text-rose-700 border border-rose-100"
                    : "bg-amber-50 text-amber-700 border border-amber-100"
                }`}
              >
                Status: {kycStatus}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 mb-3">
              Upload and manage your government ID. Only Okapi compliance staff can
              see your documents.
            </p>

            <div className="space-y-2 text-[11px]">
              {documents.length === 0 ? (
                <div className="text-slate-400">
                  No documents yet. Go to <strong>KYC upload</strong> to add your ID.
                </div>
              ) : (
                documents.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        {d.documentType} • {d.documentNumber || "—"}
                      </div>
                      <div className="text-slate-500">
                        Created{" "}
                        {d.createdAt
                          ? new Date(d.createdAt).toLocaleString()
                          : "—"}
                      </div>
                    </div>
                    {d.status && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 text-emerald-200">
                        {d.status}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Notifications placeholder */}
          <section id="notifications" className={sectionClass}>
            <div className="flex items-center gap-2 mb-2">
              <Bell size={16} className="text-emerald-500" />
              <h2 className="text-sm font-semibold text-slate-900">
                Notification preferences
              </h2>
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              Decide how Okapi keeps you informed about transfers, logins and
              security alerts. (Connect to your notifications endpoint later.)
            </p>

            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2">
                <input type="checkbox" defaultChecked className="h-4 w-4" />
                <span>Email alerts for new logins</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" defaultChecked className="h-4 w-4" />
                <span>Push for outgoing transfers</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4" />
                <span>Marketing & product news</span>
              </label>
            </div>
          </section>

          {/* Sessions small anchor, using same events list for now */}
          <section id="sessions" className={sectionClass}>
            <div className="flex items-center gap-2 mb-2">
              <Globe2 size={16} className="text-emerald-500" />
              <h2 className="text-sm font-semibold text-slate-900">
                Active sessions
              </h2>
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              We’ll show devices currently signed in to your Okapi account. You can
              later hook this to a dedicated sessions endpoint.
            </p>
            <div className="text-[11px] text-slate-400">
              Coming soon – powered by your new security tables.
            </div>
          </section>
        </main>

        {/* RIGHT: completion card */}
        <aside className="hidden md:block">
          <div className={sectionClass}>
            <h3 className="text-xs font-semibold text-slate-900 mb-3">
              Complete your profile
            </h3>

            <div className="flex items-center justify-center mb-3">
              <div className="relative h-24 w-24 rounded-full bg-slate-100 flex items-center justify-center">
                <div className="absolute inset-1 rounded-full border-[6px] border-slate-200" />
                <div
                  className="absolute inset-1 rounded-full border-[6px] border-emerald-500"
                  style={{
                    clipPath: `inset(${100 - completion}% 0 0 0)`,
                  }}
                />
                <div className="relative text-xs font-semibold text-slate-900">
                  {completion}%
                </div>
              </div>
            </div>

            <ul className="space-y-1 text-[11px] text-slate-600">
              <li>
                ✓ Setup account <span className="text-slate-400">20%</span>
              </li>
              <li>
                {customer?.avatarUrl ? "✓" : "○"} Upload your photo{" "}
                <span className="text-slate-400">10%</span>
              </li>
              <li>
                {customer?.phone ? "✓" : "○"} Personal info{" "}
                <span className="text-slate-400">10%</span>
              </li>
              <li>
                {customer?.city || customer?.country ? "✓" : "○"} Location{" "}
                <span className="text-slate-400">10%</span>
              </li>
              <li>
                {kycStatus === "verified" ? "✓" : "○"} KYC verified{" "}
                <span className="text-slate-400">30%</span>
              </li>
              <li>
                {events.length > 0 ? "✓" : "○"} Security & notifications{" "}
                <span className="text-slate-400">20%</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </CustomerLayout>
  );
}
