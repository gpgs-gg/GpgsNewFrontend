import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, ChevronDown, ChevronUp } from "lucide-react";

const formatCurrency = (value) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
};

const SalaryMobileCard = ({
  salary,
  index,
  currentPage,
  rowsPerPage,
  selectedMonth,
  selectedYear,
  totalPresentDays,
  days,
  showActions,
  onView,
  canViewSalary,
  canEditSalary,
}) => {
  const [showAttendance, setShowAttendance] = useState(false);

  const getStatus = (day) =>
    Number(salary?.attendanceByDay?.[day]?.status ?? 0);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      {/* Employee Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-gray-400">
            #{(currentPage - 1) * rowsPerPage + index + 1}
            {" · "}
            {salary?.employeeId || "--"}
          </p>

          <h3 className="mt-1 truncate text-base font-bold text-gray-900">
            {salary?.employeeName || "--"}
          </h3>

          <p className="mt-1 text-xs text-gray-500">
            {new Date(selectedYear, selectedMonth - 1, 1).toLocaleString(
              "en-IN",
              { month: "long", year: "numeric" },
            )}
          </p>
        </div>

        <div className="shrink-0 rounded-lg bg-blue-50 px-3 py-2 text-right">
          <p className="text-[10px] font-medium text-blue-600">
            Payable Salary
          </p>
          <p className="text-sm font-bold text-blue-700">
            {formatCurrency(salary?.payableSalary)}
          </p>
        </div>
      </div>

      {/* Attendance Summary */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg bg-green-50 p-3">
          <p className="text-xs text-green-700">Present Days</p>
          <p className="mt-1 text-lg font-bold text-green-800">
            {totalPresentDays}
          </p>
        </div>

        <div className="rounded-lg bg-yellow-50 p-3">
          <p className="text-xs text-yellow-700">Paid Leaves</p>
          <p className="mt-1 text-lg font-bold text-yellow-800">
            {salary?.paidLeaveDays ?? 0}
          </p>
        </div>

        <div className="rounded-lg bg-purple-50 p-3">
          <p className="text-xs text-purple-700">Public Holidays</p>
          <p className="mt-1 text-lg font-bold text-purple-800">
            {salary?.publicHolidayDays ?? 0}
          </p>
        </div>

        <div className="rounded-lg bg-gray-100 p-3">
          <p className="text-xs text-gray-600">Payable Days</p>
          <p className="mt-1 text-lg font-bold text-gray-800">
            {salary?.totalPayableDays ?? 0}
          </p>
        </div>
      </div>

      {/* Salary Details */}
      <div className="mt-4 rounded-lg border border-gray-100">
        <div className="grid grid-cols-2 gap-x-3 gap-y-3 p-3">
          <div>
            <p className="text-xs text-gray-400">Fixed Salary</p>
            <p className="mt-1 text-sm font-semibold text-gray-800">
              {formatCurrency(salary?.employee?.salary)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-400">Per Day Salary</p>
            <p className="mt-1 text-sm font-semibold text-gray-800">
              {formatCurrency(salary?.perDaySalary)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-400">Previous Due</p>
            <p className="mt-1 text-sm font-semibold text-gray-800">
              {formatCurrency(salary?.previousDue)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-400">Current Due</p>
            <p className="mt-1 text-sm font-semibold text-red-600">
              {formatCurrency(salary?.currentDue)}
            </p>
          </div>

          <div className="col-span-2 flex items-center justify-between border-t border-gray-100 pt-3">
            <div>
              <p className="text-xs text-gray-400">Paid Amount</p>
              <p className="mt-1 text-sm font-bold text-green-700">
                {formatCurrency(salary?.paidAmount)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs text-gray-400">Total Payable</p>
              <p className="mt-1 text-base font-bold text-gray-900">
                {formatCurrency(salary?.payableSalary)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Day-wise Attendance */}
      <button
        type="button"
        onClick={() => setShowAttendance((prev) => !prev)}
        className="mt-3 flex w-full items-center justify-between rounded-lg bg-gray-50 px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
      >
        <span>View Day-wise Attendance</span>
        {showAttendance ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>

      {showAttendance && (
        <div className="mt-3 rounded-lg border border-gray-100 p-3">
          <div className="grid grid-cols-7 gap-2">
            {days.map((day) => {
              const status = getStatus(day);

              return (
                <div
                  key={day}
                  title={
                    status === 1
                      ? `Day ${day}: Present`
                      : status === 0.5
                        ? `Day ${day}: Half Day`
                        : `Day ${day}: Absent`
                  }
                  className={`flex aspect-square items-center justify-center rounded-md text-xs font-semibold ${
                    status === 1
                      ? "bg-green-100 text-green-700"
                      : status === 0.5
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-red-100 text-red-600"
                  }`}
                >
                  {day}
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-gray-500">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-green-500" />
              Present
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-yellow-400" />
              Half Day
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-red-500" />
              Absent
            </span>
          </div>
        </div>
      )}

      {/* Actions */}
      {showActions && (
        <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
          {onView && canViewSalary && (
            <button
              type="button"
              onClick={() => onView(salary)}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-100"
            >
              <Eye size={16} />
              View
            </button>
          )}

          {canEditSalary && (
            <Link
              to={`/salary/edit/${salary.employeeId}?month=${selectedMonth}&year=${selectedYear}`}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-yellow-50 px-3 py-2.5 text-sm font-medium text-yellow-700 hover:bg-yellow-100"
            >
              <Pencil size={16} />
              Edit
            </Link>
          )}
        </div>
      )}
    </div>
  );
};

export default SalaryMobileCard;