import React, { useMemo, useState } from "react";
import {
  X,
  UserRound,
  Search,
  FileText,
  CheckCircle2,
  Clock,
} from "lucide-react";

const EmployeeDocumentDashboardModal = ({ isOpen, onClose, stats = {} }) => {
  const [activeTab, setActiveTab] = useState("incomplete");
  const [search, setSearch] = useState("");

  const tabs = [
    {
      id: "incomplete",
      label: "All Incomplete",
      data: stats.incompleteEmployees || [],
      count: stats.incompleteEmployeesCount || 0,
    },
    {
      id: "photo",
      label: "Photo",
      data: stats.missingPhotoEmployees || [],
      count: stats.photoPending || 0,
    },
    {
      id: "aadhar",
      label: "Aadhar",
      data: stats.missingAadharEmployees || [],
      count: stats.aadharPending || 0,
    },
    {
      id: "bank",
      label: "Passbook",
      data: stats.missingBankPassbookEmployees || [],
      count: stats.bankPassbookPending || 0,
    },
  ];

  const selectedTab = tabs.find((tab) => tab.id === activeTab);

  const filteredEmployees = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!selectedTab) return [];

    return selectedTab.data.filter((employee) => {
      return (
        !value ||
        employee.employeeName?.toLowerCase().includes(value) ||
        employee.employeeId?.toLowerCase().includes(value) ||
        employee.department?.label?.toLowerCase().includes(value) ||
        employee.department?.toLowerCase().includes(value)
      );
    });
  }, [selectedTab, search]);

  if (!isOpen) return null;

  const missingDocuments = (employee) => {
    const missing = [];

    if (!employee.photoSubmitted) missing.push("Photo");
    if (!employee.aadharSubmitted) missing.push("Aadhar");
    if (!employee.bankPassbookSubmitted) missing.push("Passbook");

    return missing;
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 p-3">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-100 p-2 text-indigo-600">
              <UserRound size={21} />
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-800">
                Employee Document Details
              </h2>
              <p className="text-xs text-slate-500">
                Employee-wise missing attachment overview
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 gap-2 border-b border-slate-100 p-3 sm:grid-cols-4">
          {[
            {
              label: "Total Employees",
              value: stats.totalEmployees || 0,
              color: "text-slate-800",
            },
            {
              label: "Photo Pending",
              value: stats.photoPending || 0,
              color: "text-rose-600",
            },
            {
              label: "Aadhar Pending",
              value: stats.aadharPending || 0,
              color: "text-amber-600",
            },
            {
              label: "Passbook Pending",
              value: stats.bankPassbookPending || 0,
              color: "text-indigo-600",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3"
            >
              <p className="text-[10px] font-medium text-slate-500">
                {item.label}
              </p>
              <p className={`mt-1 text-xl font-bold ${item.color}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto border-b border-slate-200 px-3 pt-3">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSearch("");
              }}
              className={`shrink-0 rounded-t-lg border-b-2 px-3 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                  : "border-transparent text-slate-500 hover:bg-slate-50"
              }`}
            >
              {tab.label}
              <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px]">
                {tab.count}
              </span>
            </button>
          ))}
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
              placeholder="Search employee name or ID..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"
            />
          </div>
        </div>

        {/* Employee List */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">
              {selectedTab?.label}
            </p>
            <p className="text-[10px] text-slate-500">
              {filteredEmployees.length} Employees
            </p>
          </div>

          {filteredEmployees.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 size={30} className="mx-auto text-emerald-500" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No pending documents found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                All employees have submitted this document.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredEmployees.map((employee) => (
                <div
                  key={employee._id}
                  className="rounded-lg border border-slate-200 p-3 transition hover:border-indigo-200"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <UserRound
                          size={16}
                          className="shrink-0 text-slate-400"
                        />
                        <p className="text-sm font-semibold text-slate-800">
                          {employee.employeeName || "Unknown Employee"}
                        </p>
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        ID: {employee.employeeId || "—"}
                        {" · "}
                        {employee.department?.label ||
                          employee.department ||
                          "—"}
                      </p>

                      <p className="mt-1 text-[11px] text-slate-500">
                        Designation: {employee.designation || "—"}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(activeTab === "incomplete"
                        ? missingDocuments(employee)
                        : [selectedTab?.label]
                      ).map((document) => (
                        <span
                          key={document}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700"
                        >
                          <Clock size={11} />
                          {document} Missing
                        </span>
                      ))}

                      {activeTab === "incomplete" &&
                        missingDocuments(employee).length === 0 && (
                          <span className="text-xs text-emerald-600">
                            All Submitted
                          </span>
                        )}
                    </div>
                  </div>

                  {activeTab === "incomplete" && (
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2">
                      {[
                        {
                          label: "Photo",
                          submitted: employee.photoSubmitted,
                        },
                        {
                          label: "Aadhar",
                          submitted: employee.aadharSubmitted,
                        },
                        {
                          label: "Passbook",
                          submitted: employee.bankPassbookSubmitted,
                        },
                      ].map((doc) => (
                        <div
                          key={doc.label}
                          className="flex items-center gap-1 text-[10px]"
                        >
                          {doc.submitted ? (
                            <CheckCircle2
                              size={12}
                              className="text-emerald-500"
                            />
                          ) : (
                            <Clock size={12} className="text-rose-500" />
                          )}

                          <span
                            className={
                              doc.submitted
                                ? "text-emerald-700"
                                : "text-rose-600"
                            }
                          >
                            {doc.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 p-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDocumentDashboardModal;