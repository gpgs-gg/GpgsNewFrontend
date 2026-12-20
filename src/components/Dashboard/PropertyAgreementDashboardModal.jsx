import React, { useState } from "react";
import {
  X,
  Search,
  CheckCircle2,
  Clock,
  MapPin,
  AlertTriangle,
} from "lucide-react";

const formatAgreementDate = (dateValue) => {
  if (!dateValue) return "-";

  const dateString = String(dateValue).slice(0, 10);
  const [year, month, day] = dateString.split("-").map(Number);

  if (!year || !month || !day) return dateValue;

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const PropertyAgreementDashboardModal = ({
  isOpen,
  onClose,
  submittedProperties = [],
  pendingProperties = [],
  expiredProperties = [],
  upcomingExpiryProperties = [],
}) => {
  const [activeTab, setActiveTab] = useState("pending");
  const [search, setSearch] = useState("");

  if (!isOpen) return null;

  // Get properties according to selected tab
const properties =
  activeTab === "pending"
    ? pendingProperties
    : activeTab === "submitted"
      ? submittedProperties
      : activeTab === "expired"
        ? expiredProperties
        : upcomingExpiryProperties;

  // Search property code, location and address
  const filteredProperties = properties.filter((property) => {
    const searchValue = search.trim().toLowerCase();

    return (
      !searchValue ||
      String(property.propertyCode || "")
        .toLowerCase()
        .includes(searchValue) ||
      String(property.propertyLocation || "")
        .toLowerCase()
        .includes(searchValue) ||
      String(property.propertyAddress || "")
        .toLowerCase()
        .includes(searchValue)
    );
  });

  const changeTab = (tab) => {
    setActiveTab(tab);
    setSearch("");
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 p-3">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <div>
            <h2 className="text-base font-bold text-slate-800">
              Property Agreement Details
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              View pending, submitted, expired and upcoming agreement expiry
              details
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
        <div className="grid grid-cols-3 gap-2 border-b border-slate-100 p-3">
          {/* Pending */}
          <button
            type="button"
            onClick={() => changeTab("pending")}
            className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-2 text-xs font-semibold ${
              activeTab === "pending"
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Clock size={15} />
            Pending Agreements ({pendingProperties.length})
          </button>

          {/* Submitted */}
          {/* <button
            type="button"
            onClick={() => changeTab("submitted")}
            className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-2 text-xs font-semibold ${
              activeTab === "submitted"
                ? "border-green-300 bg-green-50 text-green-700"
                : "border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
          >
            <CheckCircle2 size={15} />
            Submitted ({submittedProperties.length})
          </button> */}

          {/* Expired */}
          <button
            type="button"
            onClick={() => changeTab("expired")}
            className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-2 text-xs font-semibold ${
              activeTab === "expired"
                ? "border-red-300 bg-red-50 text-red-700"
                : "border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
          >
            <AlertTriangle size={15} />
            Expired Agreements({expiredProperties.length})
          </button>
          {/* Upcoming Expiry */}
          <button
            type="button"
            onClick={() => changeTab("upcoming")}
            className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-2 text-xs font-semibold ${
              activeTab === "upcoming"
                ? "border-amber-300 bg-amber-50 text-amber-700"
                : "border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Clock size={15} />
            Upcoming (30 Days) ({upcomingExpiryProperties.length})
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
              {activeTab === "upcoming"
                ? "No agreements expiring within the next 30 days."
                : `No ${activeTab} properties found.`}
            </div>
          ) : (
            filteredProperties.map((property) => (
              <div
                key={property._id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-slate-800">
                    {property.propertyCode || "Unknown Property"}
                  </p>

                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin size={12} />
                    {property.propertyLocation || "Location not available"}
                  </p>

                  {property.propertyAddress && (
                    <p className="mt-1 text-xs text-slate-400">
                      {property.propertyAddress}
                    </p>
                  )}

                  {/* Expired Agreement End Date */}
                  {(activeTab === "expired" || activeTab === "upcoming") && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-slate-500">
                        Agreement End Date:
                      </span>

                      <span
                        className={`text-xs font-semibold ${
                          activeTab === "expired"
                            ? "text-red-600"
                            : "text-amber-600"
                        }`}
                      >
                        {formatAgreementDate(property.propertyEndDate)}
                      </span>
                    </div>
                  )}
                </div>

           
                {/* Status Badge */}
                <span
                  className={`shrink-0 self-start rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    activeTab === "submitted"
                      ? "bg-green-50 text-green-700"
                      : activeTab === "expired"
                        ? "bg-red-50 text-red-700"
                        : activeTab === "upcoming"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {activeTab === "submitted"
                    ? "Submitted"
                    : activeTab === "expired"
                      ? "Expired"
                      : activeTab === "upcoming"
                        ? "Expiring Soon"
                        : "Pending"}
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