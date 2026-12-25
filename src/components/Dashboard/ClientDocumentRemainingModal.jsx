import React, { useEffect, useMemo, useState } from "react";
import { X, Search, Users, UserRound } from "lucide-react";
import { formatDate } from "../../utils/dateFormatter";

const ClientDocumentRemainingModal = ({ isOpen, onClose, document }) => {
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (isOpen) {
      setSearch("");
    }
  }, [isOpen, document]);

  const remainingClients = Array.isArray(document?.remainingClients)
    ? document.remainingClients
    : [];

  const filteredClients = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    if (!searchValue) return remainingClients;

    return remainingClients.filter((client) => {
      const name = String(client.clientName || "").toLowerCase();
      const code = String(client.callingNo || "").toLowerCase();
      const propertyCode = String(client.propertyCode || "").toLowerCase();
      return (
        name.includes(searchValue) ||
        code.includes(searchValue) ||
        propertyCode.includes(searchValue)
      );
    });
  }, [remainingClients, search]);

  if (!isOpen || !document) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-3"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Users size={20} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {document.name}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {remainingClients.length} clients have not submitted this
                document
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close modal"
          >
            <X size={20} />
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
              placeholder="Search client name or code..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Client List */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {filteredClients.length === 0 ? (
            <div className="py-10 text-center">
              <UserRound size={30} className="mx-auto text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-600">
                {remainingClients.length === 0
                  ? document.type === "upcomingExpiry"
                    ? "No upcoming agreement expiries within 30 days."
                    : document.type === "expired"
                      ? "No expired agreements found."
                      : "All clients have submitted this document."
                  : "No matching clients found."}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredClients.map((client, index) => (
                <div
                  key={client._id || index}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">
                      {client.clientName?.charAt(0)?.toUpperCase() || "C"}
                    </div>
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-slate-800">
                        {client.clientName || "Unnamed Client"}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>
                          Property Code:{" "}
                          <span className="font-semibold text-slate-700">
                            {client.propertyCode || "—"}
                          </span>
                        </span>

                        <span>Mobile No.: {client.callingNo || "—"}</span>
                        {(document.type === "upcomingExpiry" ||
                          document.type === "expired") && (
                          <span>
                            Agreement Expiry:{" "}
                            <span className="font-semibold text-slate-700">
                              {formatDate(client.agreementLastDate) || "—"}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${
                      document.type === "upcomingExpiry"
                        ? "bg-amber-50 text-amber-700"
                        : document.type === "expired"
                          ? "bg-rose-50 text-rose-600"
                          : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    {document.type === "upcomingExpiry"
                      ? "Expiring Soon"
                      : document.type === "expired"
                        ? "Expired"
                        : "Pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs text-slate-500">
            Showing {filteredClients.length} of {remainingClients.length}{" "}
            clients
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

export default ClientDocumentRemainingModal;