
// src/pages/KycUploadPage.jsx
import React, { useEffect, useState } from "react";
import { useKycStore } from "../store/kycStore";
import CustomerLayout from "../components/CustomerLayout";

const DOC_TYPES = [
  { value: "carte_electeur", label: "Carte d’électeur" },
  { value: "passeport", label: "Passeport" },
  { value: "permis_conduire", label: "Permis de conduire" },
  { value: "carte_identite", label: "Carte d’identité" },
  { value: "autre", label: "Autre" },
];

export default function KycUploadPage() {
  const {
    documents,
    loading,
    uploading,
    fetchMyDocuments,
    uploadDocument,
    error,
    resetError,
  } = useKycStore();

  const [documentType, setDocumentType] = useState("carte_electeur");
  const [documentNumber, setDocumentNumber] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [frontFile, setFrontFile] = useState(null);
  const [backFile, setBackFile] = useState(null);

  useEffect(() => {
    fetchMyDocuments();
  }, [fetchMyDocuments]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    await uploadDocument({
      documentType,
      documentNumber,
      issueDate,
      expiryDate,
      frontFile,
      backFile,
    });

    // optional reset
    setDocumentNumber("");
    setIssueDate("");
    setExpiryDate("");
    setFrontFile(null);
    setBackFile(null);
  };

  return (
    <CustomerLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Vérification d’identité (KYC)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Uploadez une pièce d’identité valide pour finaliser l’ouverture de
            votre compte.
          </p>
        </div>

        {error && (
          <div
            className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 cursor-pointer"
            onClick={resetError}
          >
            {error}
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 mb-1">
                Type de document
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full border rounded-lg px-2 py-1.5 text-sm"
              >
                {DOC_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 mb-1">
                Numéro du document
              </label>
              <input
                type="text"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                className="w-full border rounded-lg px-2 py-1.5 text-sm"
                placeholder="AB1234567"
              />
            </div>

            <div>
              <label className="block text-slate-600 mb-1">
                Date d’émission
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full border rounded-lg px-2 py-1.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-slate-600 mb-1">
                Date d’expiration
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full border rounded-lg px-2 py-1.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-slate-600 mb-1">
                Photo face avant (obligatoire)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setFrontFile(e.target.files[0] || null)}
                className="w-full text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 mb-1">
                Photo verso (optionnel)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setBackFile(e.target.files[0] || null)}
                className="w-full text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uploading}
              className="px-3 py-1.5 text-xs rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {uploading ? "Téléchargement…" : "Envoyer le document"}
            </button>
          </div>
        </form>
        {/* Documents list */}
<div className="bg-white rounded-2xl shadow-sm border border-slate-200">
  <div className="px-4 py-2 border-b border-slate-100 text-[11px] text-slate-500 flex justify-between">
    <span>Vos documents</span>
    <span>
      {loading ? "Chargement…" : `${documents.length} document(s)`}
    </span>
  </div>

  <div className="divide-y divide-slate-100 text-[11px]">
    {documents.length === 0 && !loading && (
      <div className="px-4 py-4 text-slate-400 text-center">
        Aucun document pour le moment.
      </div>
    )}

    {documents.map((d) => (
      <div key={d.id} className="px-4 py-3 flex items-center gap-3">
        {/* 🔹 Thumbnail */}
        {d.frontImageUrl && (
          <button
            type="button"
            onClick={() => window.open(d.frontImageUrl, "_blank")}
            className="shrink-0"
          >
            <img
              src={d.frontImageUrl}
              alt="Document front"
              className="w-14 h-9 rounded border border-slate-200 object-cover"
            />
          </button>
        )}

        <div className="flex-1">
          <div className="font-medium text-slate-800">
            {d.documentType} • {d.documentNumber || "—"}
          </div>
          <div className="text-[11px] text-slate-500">
            Créé le{" "}
            {d.createdAt ? new Date(d.createdAt).toLocaleString() : "—"}
          </div>

          {/* Optional link for back side */}
          {d.backImageUrl && (
            <button
              type="button"
              onClick={() => window.open(d.backImageUrl, "_blank")}
              className="mt-1 text-[10px] text-emerald-600 hover:underline"
            >
              Voir le verso
            </button>
          )}
        </div>

        <div className="text-right">
          <div
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
              d.status === "verified"
                ? "bg-emerald-50 text-emerald-700"
                : d.status === "rejected"
                ? "bg-red-50 text-red-600"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {d.status}
          </div>
          {d.status === "rejected" && d.rejectionReason && (
            <div className="mt-1 text-[10px] text-red-500 max-w-[200px]">
              {d.rejectionReason}
            </div>
          )}
        </div>
      </div>
    ))}
  </div>
</div>

       
      </div>
    </CustomerLayout>
  );
}




