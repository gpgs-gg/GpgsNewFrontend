import React, { useState } from "react";
import { X, Search, CheckCircle2, Clock, MapPin } from "lucide-react";

const PropertyAgreementDashboardModal = ({
  isOpen,
  onClose,
  submittedProperties = [],
  pendingProperties = [],
}) => {
  const [activeTab, setActiveTab] = useState("pending");
  const [search, setSearch] = useState("");

  if (!isOpen) return null;

  const properties =
    activeTab === "pending" ? pendingProperties : submittedProperties;

  const filteredProperties = properties.filter((property) => {
    const searchValue = search.trim().toLowerCase();

    return (
      !searchValue ||
      String(property.propertyCode || "")
        .toLowerCase()
        .includes(searchValue) ||
      String(property.propertyLocation || "")
        .toLowerCase()
        .includes(searchValue)
    );
  });

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 p-3">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <div>
            <h2 className="text-base font-bold text-slate-800">
              Property Agreement Attachments
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              View submitted and pending property agreements
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 border-b border-slate-100 p-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab("pending");
              setSearch("");
            }}
            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
              activeTab === "pending"
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-slate-200 text-slate-500"
            }`}
          >
            <Clock size={15} />
            Pending ({pendingProperties.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("submitted");
              setSearch("");
            }}
            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
              activeTab === "submitted"
                ? "border-green-300 bg-green-50 text-green-700"
                : "border-slate-200 text-slate-500"
            }`}
          >
            <CheckCircle2 size={15} />
            Submitted ({submittedProperties.length})
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-slate-100 p-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search property code or location..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-400"
            />
          </div>
        </div>

        {/* Property List */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
          {filteredProperties.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No {activeTab} properties found.
            </div>
          ) : (
            filteredProperties.map((property) => (
              <div
                key={property._id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-slate-800">
                    {property.propertyCode || "Unknown Property"}
                  </p>

                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin size={12} />
                    {property.propertyLocation || "Location not available"}
                  </p>

                  {property.propertyAddress && (
                    <p className="mt-1 text-[10px] text-slate-400">
                      {property.propertyAddress}
                    </p>
                  )}
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    activeTab === "submitted"
                      ? "bg-green-50 text-green-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {activeTab === "submitted" ? "Submitted" : "Pending"}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 p-3">
          <p className="text-xs text-slate-500">
            Showing {filteredProperties.length} of {properties.length}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default PropertyAgreementDashboardModal;