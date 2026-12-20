import React from "react";
import { Link } from "react-router-dom";
import {
  Pencil,
  Trash2,
  ShieldCheck,
  Mail,
  Phone,
  CalendarDays,
  Building2,
  Clock3,
} from "lucide-react";
import { formatDate } from "../../utils/dateFormatter";

const EmployeesMobileCard = ({
  employee,
  index,
  currentPage,
  rowsPerPage,
  canEditEmployee,
  canDeleteEmployee,
  isTogglingLogin,
  deletingEmployee,
  onToggleLogin,
  onDelete,
}) => {
  const isLoginEnabled = employee?.loginEnabled === true;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-gray-400">
            #{(currentPage - 1) * rowsPerPage + index + 1}
            {" · "}
            {employee?.EmployeeID || "--"}
          </p>

          <h3 className="mt-1 truncate text-base font-bold text-gray-900">
            {employee?.EmployeeName || employee?.Name || "--"}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {employee?.Designation || "--"}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
            employee?.status === "active"
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {employee?.status || "Inactive"}
        </span>
      </div>

      {/* Employee Details */}
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3">
        <div className="flex min-w-0 items-start gap-2">
          <Building2 size={16} className="mt-0.5 shrink-0 text-gray-400" />
          <div className="min-w-0">
            <p className="text-xs text-gray-400">Department</p>
            <p className="truncate text-sm font-medium text-gray-700">
              {employee?.DepartmentName || "--"}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-2">
          <Building2 size={16} className="mt-0.5 shrink-0 text-gray-400" />
          <div className="min-w-0">
            <p className="text-xs text-gray-400">Team</p>
            <p className="truncate text-sm font-medium text-gray-700">
              {employee?.TeamCode || "--"}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-2">
          <CalendarDays size={16} className="mt-0.5 shrink-0 text-gray-400" />
          <div className="min-w-0">
            <p className="text-xs text-gray-400">Date of Joining</p>
            <p className="text-sm font-medium text-gray-700">
              {employee?.dateOfJoining
                ? formatDate(employee.dateOfJoining)
                : "--"}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-2">
          <Clock3 size={16} className="mt-0.5 shrink-0 text-gray-400" />
          <div className="min-w-0">
            <p className="text-xs text-gray-400">Working Hours</p>
            <p className="text-sm font-medium text-gray-700">
              {employee?.workingHours != null
                ? `${employee.workingHours} hr`
                : "--"}
            </p>
          </div>
        </div>

        <div className="col-span-2 flex min-w-0 items-start gap-2">
          <Mail size={16} className="mt-0.5 shrink-0 text-gray-400" />
          <div className="min-w-0">
            <p className="text-xs text-gray-400">Email</p>
            <p className="break-all text-sm font-medium text-gray-700">
              {employee?.Email || "--"}
            </p>
          </div>
        </div>

        <div className="col-span-2 flex min-w-0 items-start gap-2">
          <Phone size={16} className="mt-0.5 shrink-0 text-gray-400" />
          <div className="min-w-0">
            <p className="text-xs text-gray-400">WhatsApp Number</p>
            <p className="text-sm font-medium text-gray-700">
              {employee?.WhatsAppNo || "--"}
            </p>
          </div>
        </div>
      </div>

      {/* Login Status */}
      <div className="mt-4 flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
        <div>
          <p className="text-xs text-gray-500">Employee Login</p>
          <p
            className={`text-sm font-semibold ${
              isLoginEnabled ? "text-green-600" : "text-gray-500"
            }`}
          >
            {isLoginEnabled ? "Enabled" : "Disabled"}
          </p>
        </div>

        {canEditEmployee && (
          <button
            type="button"
            disabled={isTogglingLogin}
            onClick={() => onToggleLogin(employee)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
              isLoginEnabled ? "bg-green-500" : "bg-gray-300"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                isLoginEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        )}
      </div>

      {/* Actions */}
      {(canEditEmployee || canDeleteEmployee) && (
        <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
          {canEditEmployee && (
            <>
              <Link
                to={`/employees/edit/${employee._id}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-yellow-50 px-3 py-2 text-sm font-medium text-yellow-700"
              >
                <Pencil size={15} />
                Edit
              </Link>

              <Link
                to={`/permissions/employee/${employee._id}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700"
              >
                <ShieldCheck size={15} />
                Permissions
              </Link>
            </>
          )}

          {canDeleteEmployee && (
            <button
              type="button"
              disabled={deletingEmployee || isLoginEnabled}
              onClick={() => onDelete(employee)}
              title={
                isLoginEnabled
                  ? "Disable employee login before deleting"
                  : "Delete Employee"
              }
              className="flex items-center justify-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={15} />
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default EmployeesMobileCard;