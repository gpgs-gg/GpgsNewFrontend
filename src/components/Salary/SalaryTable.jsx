import React, { useEffect, useMemo, useState } from "react";
import { Eye, Pencil } from "lucide-react";
import { Link } from "react-router-dom";
import DatePicker from "react-datepicker";
import { useSalaryDetailsData } from "./services/index";
import { useAuthorization } from "../../context/AuthorizationContext";
import TableSkeleton from "../../components/common/TableSkelton";
import NoDataFound from "../common/NoDataFound";
import Pagination from "../common/Pagination";
import { Controller, useForm } from "react-hook-form";
import { selectStyles } from "../../utils/selectStyles";
import Select from "react-select"
import { useBatchOptions } from "../../components/Options/services";
import useDebounce from "../hooks/useDebounce";
import SalaryMobileCard from "./SalaryMobileCard";
// ============================================================
// CONSTANTS
// ============================================================

const ROWS_PER_PAGE = 20;

const CURRENT_DATE = new Date();

const CURRENT_MONTH = CURRENT_DATE.getMonth() + 1;
const CURRENT_YEAR = CURRENT_DATE.getFullYear();

// ============================================================
// HELPERS
// ============================================================

const formatCurrency = (value) => {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const getMonthName = (month) => {
  if (!month) return "";

  return new Date(2000, Number(month) - 1, 1).toLocaleString("en-IN", {
    month: "short",
  });
};

// ============================================================
// ATTENDANCE HELPERS
// ============================================================

/**
 * Calculate total payable attendance days.
 *
 * Attendance status:
 * 1   = Full day
 * 0.5 = Half day
 * 0   = Absent
 *
 * Example:
 * [1, 1, 1, 0.5, 1] => 4.5
 */
// const calculateTotalPresentDays = (attendance = []) => {
//   return attendance.reduce((total, record) => {
//     const status = Number(record?.status);

//     if (status === 1) {
//       return total + 1;
//     }

//     if (status === 0.5) {
//       return total + 0.5;
//     }

//     return total;
//   }, 0);
// };

// ============================================================
// SALARY TABLE
// ============================================================
const calculateTotalPresentDays = (attendance = [], month, year) => {
  const totalPresentDays = attendance.reduce((total, record) => {
    const status = Number(record?.status);

    if (status === 1) {
      return total + 1;
    }

    if (status === 0.5) {
      return total + 0.5;
    }

    return total;
  }, 0);

  const actualMonthDays = new Date(Number(year), Number(month), 0).getDate();

  // Every month is treated as 30 days for salary
  if (actualMonthDays < 30) {
    return totalPresentDays === actualMonthDays ? 30 : totalPresentDays;
  }

  // 30/31 day months
  return Math.min(totalPresentDays, 30);
};
const SalaryTable = ({ params = {}, onView }) => {
  // ==========================================================
  // STATE
  // ==========================================================

  const [currentPage, setCurrentPage] = useState(1);

 const [selectedMonth, setSelectedMonth] = useState(() => {
    return (
      Number(params?.month) ||
      Number(localStorage.getItem("salary_month")) ||
      CURRENT_MONTH
    );
  });
  const [selectedDepartment, setSelectedDepartment] = useState(() => {
    return localStorage.getItem("salary_department") || "";
  });

  const [selectedYear, setSelectedYear] = useState(() => {
    return (
      Number(params?.year) ||
      Number(localStorage.getItem("salary_year")) ||
      CURRENT_YEAR
    );
  });
  const { canView, canAdd, canEdit, canDelete, canSingleView } =
    useAuthorization();
  const canEditSalary = canEdit("all_salary");
  const canViewSalary = canView("all_salary");
  const showActions = (onView && canViewSalary) || canEditSalary;
  // ==========================================================
  // MONTH INFORMATION
  // ==========================================================

  const selectedMonthName = getMonthName(selectedMonth);

  const daysInSelectedMonth = new Date(
    selectedYear,
    selectedMonth,
    0,
  ).getDate();

  const DAYS = useMemo(() => {
    return Array.from({ length: daysInSelectedMonth }, (_, index) => index + 1);
  }, [daysInSelectedMonth]);

  const { data: options = {} } = useBatchOptions([
    "department",
   
  ]);
// ==========================================================
  // SYNC URL / PARAMS
  // ==========================================================
  useEffect(() => {
    if (selectedDepartment) {
      localStorage.setItem("salary_department", selectedDepartment);
    } else {
      localStorage.removeItem("salary_department");
    }
  }, [selectedDepartment]);

  useEffect(() => {
    if (params?.month) {
      setSelectedMonth(Number(params.month));
    }

    if (params?.year) {
      setSelectedYear(Number(params.year));
    }
  }, [params?.month, params?.year]);


  // Persist selected month
  useEffect(() => {
    if (selectedMonth) {
      localStorage.setItem("salary_month", selectedMonth);
    } else {
      localStorage.removeItem("salary_month");
    }
  }, [selectedMonth]);

  // Persist selected year
  useEffect(() => {
    if (selectedYear) {
      localStorage.setItem("salary_year", selectedYear);
    } else {
      localStorage.removeItem("salary_year");
    }
  }, [selectedYear]);
  // ==========================================================
  // RESET PAGINATION WHEN MONTH / YEAR CHANGES
  // ==========================================================

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMonth, selectedYear]);

  const [search, setSearch] = useState("");

const debouncedSearch = useDebounce(search, 400);

  // ==========================================================
  // SALARY API
  // ==========================================================

  const queryParams = useMemo(
    () => ({
      ...params,
      month: selectedMonth,
      year: selectedYear,
      page: currentPage,
      limit: ROWS_PER_PAGE,
      department: selectedDepartment,
      search: debouncedSearch.trim(),
    }),
    [params, selectedMonth, selectedYear, currentPage, selectedDepartment ,
      debouncedSearch,],
  );

const { control } = useForm({
    defaultValues: {
      department: selectedDepartment
        ? {
            label: selectedDepartment,
            value: selectedDepartment,
          }
        : null,
    },
  });

  const { data, isLoading, isFetching } = useSalaryDetailsData(queryParams);

  // ==========================================================
  // SALARY DATA
  // ==========================================================

  const salaries = useMemo(() => {
    return data?.data || [];
  }, [data]);

  // ==========================================================
  // PAGINATION
  // ==========================================================

  const totalPages = data?.pagination?.totalPages || 1;

  const totalRecords = data?.pagination?.total || 0;

  const showingFrom =
    totalRecords === 0 ? 0 : (currentPage - 1) * ROWS_PER_PAGE + 1;

  const showingTo = Math.min(currentPage * ROWS_PER_PAGE, totalRecords);

  // ==========================================================
  // GET DAY-WISE ATTENDANCE
  // ==========================================================

  /**
   * Attendance is already returned by /salaries.
   *
   * No separate attendance API call is required.
   *
   * salary.attendanceByDay:
   *
   * {
   *   1: { status: 1 },
   *   2: { status: 1 },
   *   3: { status: 0.5 },
   *   4: { status: 0 }
   * }
   */
  const getAttendanceStatus = (salary, day) => {
    return Number(salary?.attendanceByDay?.[day]?.status ?? 0);
  };

  // ==========================================================
  // GET TOTAL PRESENT DAYS
  // ==========================================================

  /**
   * Uses attendance returned from the salary API.
   *
   * Full day  = 1
   * Half day   = 0.5
   * Absent     = 0
   *
   * Example:
   * 22 full days + 1 half day = 22.5
   */
  // const getTotalPresentDays = (salary) => {
  //   return calculateTotalPresentDays(salary?.attendance);
  // };
  const getTotalPresentDays = (salary) => {
    return calculateTotalPresentDays(
      salary?.attendance,
      selectedMonth,
      selectedYear,
    );
  };
  const isThursday = (day, month, year) => {
    const date = new Date(year, month - 1, day);
    return date.getDay() === 4; // Thursday
  };


const departments = useMemo(
  () =>
    (options?.department || [])
      .filter((option) => option?.value)
      .map((option) => ({
        label: option.value,
        value: option.value,
      })),
  [options?.department],
);

  const departmentsss = useMemo(
    () =>
      ["Account", "Maintenance", "IT", "Housekeeping", "Admin"].map(
        (department) => ({
          label: department,
          value: department,
        })
      ),
    []
  );
 useEffect(() => {
  setCurrentPage(1);
}, [debouncedSearch]);
  // ==========================================================
  // UI
  // ==========================================================
  const totalColumns = 3 + DAYS.length + 9 + (showActions ? 1 : 0);
  return (
    <div className="w-auto bg-gray-50">
      {/* =====================================================
                          HEADER
      ===================================================== */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 py-2">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h1 className="text-2xl font-bold uppercase">Salary Master</h1>

            <p className="text-sm text-gray-500">
              Manage {totalRecords} employee salary details
              {selectedMonthName && ` - ${selectedMonthName} ${selectedYear}`}
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:w-auto xl:grid-cols-3">
            <div>
              <div className="relative w-full min-w-0 xl:w-80">
                <input
                  type="text"
                  placeholder="Search Employee ID / Name "
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="border px-3 py-2 pr-10 rounded-lg w-full"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-red-500"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
            <Controller
              name="department"
              control={control}
              render={({ field }) => (
                <div
                  className={`select-group ${
                    field.value != null ? "has-value" : ""
                  }`}
                >
                  <label className="select-label">Department</label>

                  <Select
                    {...field}
                    options={departments}
                    isClearable
                    placeholder=""
                    value={
                      departments.find(
                        (option) => option.value === selectedDepartment,
                      ) || null
                    }
                    onChange={(selectedOption) => {
                      const department = selectedOption?.value || "";

                      field.onChange(selectedOption);
                      setSelectedDepartment(department);
                      setCurrentPage(1);
                    }}
                    styles={selectStyles}
                  />
                </div>
              )}
            />
            <div className="datepicker-group has-value">
              <label className="datepicker-label">Month & Year</label>

              <DatePicker
                selected={
                  selectedMonth && selectedYear
                    ? new Date(selectedYear, selectedMonth - 1, 1)
                    : null
                }
                onChange={(date) => {
                  if (!date) {
                    setSelectedMonth(null);
                    setSelectedYear(null);
                    return;
                  }

                  setSelectedMonth(date.getMonth() + 1);
                  setSelectedYear(date.getFullYear());
                }}
                showMonthYearPicker
                dateFormat="MMMM yyyy"
                isClearable
                placeholderText="Select month & year"
                className="custom-datepicker h-10"
              />
            </div>
          </div>
        </div>
      </div>
      {/* =====================================================
          TABLE CARD
      ===================================================== */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh] mt-2">
        {/* ===================================================
            TABLE CONTENT
        =================================================== */}
        <div className="hidden flex-1 overflow-auto xl:block">
          <table className="w-full min-w-max">
            {/* =================================================
                HEADER
            ================================================= */}
            <thead className="z-30">
              <tr className="bg-[#111827] text-white">
                {/* =========================SR NO
    ========================= */}
                <th className="sticky top-0 left-0 z-50 w-[44px] min-w-[44px] max-w-[44px]  bg-[#111827]  border-r border-gray-600 px-1 py-2 text-center font-bold whitespace-nowrap">
                  {" "}
                  Sr{" "}
                </th>
                {/* =========================
        EMPLOYEE ID
    ========================= */}
                <th
                  className="sticky top-0 left-[44px] z-50 w-[90px] min-w-[90px] max-w-[90px]
        bg-[#111827] border-r border-gray-600 px-2 py-2 text-left font-bold whitespace-nowrap"
                >
                  Employee ID
                </th>
                {/* =========================
        EMPLOYEE NAME
    ========================= */}
                <th className="sticky top-0 left-[134px] z-50 bg-[#111827] border-r border-gray-600 px-3 py-2 text-left font-bold whitespace-nowrap">
                  Employee Name
                </th>
                {/* =========================
        DAYS
    ========================= */}
                {DAYS.map((day) => {
                  const thursday = isThursday(day, selectedMonth, selectedYear);
                  return (
                    <th
                      key={day}
                      className={`sticky top-0 z-30 w-[36px] min-w-[36px] max-w-[36px] h-[34px] px-1 py-2 text-center font-bold border-r border-gray-600 whitespace-nowrap ${thursday ? "bg-[#111827] text-white" : "bg-[#111827] text-white"}`}
                    >
                      {day}
                    </th>
                  );
                })}
                <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left  font-bold whitespace-nowrap">
                  Fixed Salary
                </th>

                <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left  font-bold whitespace-nowrap">
                  Per Day Salary
                </th>
                {/* =========================
        TOTAL DAYS
    ========================= */}
                <th className="sticky top-0 z-30 bg-[#111827] border-l border-gray-600 px-3 py-2 text-center font-bold whitespace-nowrap">
                  Actual Present Days
                </th>
                <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left  font-bold whitespace-nowrap">
                  Weekly Off
                </th>
                <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left font-bold whitespace-nowrap">
                  Public Holiday
                </th>

                {/* Backend calculated:
    Present Days + Paid Leaves + Public Holidays */}
                <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left font-bold whitespace-nowrap">
                  Total Payable Days
                </th>
                <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left  font-bold whitespace-nowrap">
                  Total Payable Salary
                </th>

                {/* previous due  */}
                <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left  font-bold whitespace-nowrap">
                  Previous Due
                </th>
                {/*Current due  */}
                <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left  font-bold whitespace-nowrap">
                  Current Due
                </th>
                <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left  font-bold whitespace-nowrap">
                  Paid Amount
                </th>
                {/* <th className="sticky top-0 z-30 bg-[#111827] px-3 py-2 text-left  font-bold whitespace-nowrap">
                  Comments
                </th> */}

                {showActions && (
                  <th className="sticky top-0 right-0 z-50 w-[80px] min-w-[80px] max-w-[80px] bg-[#111827] border-l border-gray-600 px-3 py-2 text-center font-bold whitespace-nowrap">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            {/* =================================================
                BODY
            ================================================= */}
            {isLoading ? (
              <TableSkeleton
                rows={8}
                columns={3 + DAYS.length + 9 + (showActions ? 1 : 0)}
                showActions={showActions}
              />
            ) : (
              <>
                <tbody>
                  {salaries.length > 0 ? (
                    salaries.map((salary, idx) => {
                      // ------------------------------------------
                      // CALCULATE PRESENT DAYS FROM ATTENDANCE
                      // ------------------------------------------

                      const totalPresentDays = getTotalPresentDays(salary);

                      return (
                        <tr
                          key={salary?._id || salary?.employeeId || idx}
                          className="group border-b border-gray-300 bg-white hover:bg-gray-50 text-md"
                        >
                          {/* =================================================
                          SR NO
                      ================================================= */}

                          <td className="sticky left-0 z-20 bg-white group-hover:bg-gray-50 border-r border-gray-300 px-2 py-1.5 text-center whitespace-nowrap">
                            {(currentPage - 1) * ROWS_PER_PAGE + idx + 1}
                          </td>
                          {/* =================================================
                          EMPLOYEE ID
                      ================================================= */}
                          <td className="sticky left-[42px] z-20 bg-white group-hover:bg-gray-50 border-r border-gray-300 px-2 py-1.5 font-semibold whitespace-nowrap">
                            {salary.employeeId || "-"}
                          </td>

                          {/* =================================================
                          EMPLOYEE NAME
                      ================================================= */}

                          <td className="sticky left-[130px] z-20 bg-white group-hover:bg-gray-50 border-r border-gray-300 px-3 py-1.5 whitespace-nowrap">
                            <div className="flex flex-col leading-tight">
                              <span className="text-md font-semibold text-gray-800">
                                {salary.employeeName || "-"}
                              </span>

                              {/* {salary.employee?.designation && (
                            <span className="text-[10px] text-gray-500 mt-0.5">
                              {salary.employee.designation}
                            </span>
                          )} */}
                            </div>
                          </td>

                          {/* =================================================
                          ATTENDANCE DAYS
                      ================================================= */}

                          {DAYS.map((day) => {
                            const status = getAttendanceStatus(salary, day);

                            const thursday = isThursday(
                              day,
                              selectedMonth,
                              selectedYear,
                            );

                            return (
                              <td
                                key={day}
                                className={`w-[36px] min-w-[36px] max-w-[36px] h-[34px] p-0 text-center border-r border-gray-300 font-semibold whitespace-nowrap ${thursday && status === 1 ? "bg-blue-50" : status === 1 ? "bg-white" : status === 0.5 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-600"}`}
                                title={
                                  status === 1
                                    ? `Day ${day}: Present`
                                    : status === 0.5
                                      ? `Day ${day}: Half Day`
                                      : `Day ${day}: Absent`
                                }
                              >
                                {status === 0 ? "0" : status}
                              </td>
                            );
                          })}
                          {/* =================================================
                          MONTHLY SALARY
                      ================================================= */}

                          <td className="px-3 py-1.5  text-center whitespace-nowrap text-gray-700">
                            {formatCurrency(salary?.employee?.salary)}
                          </td>

                          {/* =================================================
                          PAID LEAVES
                      ================================================= */}
                          {/* =================================================
                          PER DAY
                      ================================================= */}

                          <td className="px-3 py-1.5  text-center whitespace-nowrap text-gray-70 bg-gray-100">
                            {formatCurrency(salary.perDaySalary)}
                          </td>
                          {/* =================================================
                          TOTAL PRESENT DAYS
                      ================================================= */}

                          <td className="px-3 py-1.5 text-center font-bold text-gray-800 whitespace-nowrap border-r border-gray-300 bg-gray-100 group-hover:bg-gray-100">
                            {totalPresentDays}
                          </td>

                          <td className="px-3 py-1.5  text-center whitespace-nowrap text-gray-700">
                            {salary.paidLeaveDays ?? 0}
                          </td>
                          <td className="px-3 py-1.5  text-center whitespace-nowrap text-gray-700">
                            {salary.publicHolidayDays ?? 0}
                          </td>

                          {/* ============================================================
    TOTAL PAYABLE DAYS
    Backend calculation:
    Present Days + Paid Leaves + Public Holidays
============================================================ */}

                          <td className="px-3 py-1.5 whitespace-nowrap  text-center font-bold text-gray-800 bg-gray-100">
                            {salary.totalPayableDays ?? 0}
                          </td>
                          {/* =================================================
                          ADJUSTMENT
                      ================================================= */}

                          {/* <td className="p-3 whitespace-nowrap max-w-[220px]">
                        <div className="truncate">
                          {salary.adjustmentDetails || "-"}
                        </div>
                      </td> */}

                          {/* =================================================
                          ADJUSTED AMOUNT
                      ================================================= */}

                          {/* <td className="p-3 whitespace-nowrap">
                        {formatCurrency(salary.adjustedAmount)}
                      </td> */}

                          {/* =================================================
                          PAYABLE
                      ================================================= */}

                          <td className="px-3 py-1.5 whitespace-nowrap  text-center font-bold text-gray-800">
                            {formatCurrency(salary.payableSalary)}
                          </td>

                          {/* =================================================
                          PREVIOUS DUE
                      ================================================= */}

                          <td className="p-3 whitespace-nowrap">
                            {formatCurrency(salary.previousDue)}
                          </td>

                          {/* =================================================
                          CURRENT DUE
                      ================================================= */}

                          <td className="p-3 whitespace-nowrap font-semibold text-red-600">
                            {formatCurrency(salary.currentDue)}
                          </td>
                          {/* =================================================
                          PAID
                      ================================================= */}

                          <td className="px-3 py-1.5 whitespace-nowrap font-semibold text-green-700">
                            {formatCurrency(salary.paidAmount)}
                          </td>
                          {/* =================================================
                          COMMENTS
                      ================================================= */}

                          {/* <td className="px-3 py-1.5 whitespace-nowrap max-w-[180px]">
                            <div
                              className="truncate text-gray-600"
                              title={salary.comments || ""}
                            >
                              {salary.comments || "-"}
                            </div>
                          </td> */}
                          {/* =================================================
                          ACTIONS
                      ================================================= */}

                          {showActions && (
                            <td className="sticky right-0 z-20 w-[80px] min-w-[80px] max-w-[80px] bg-white group-hover:bg-gray-50 border-l border-gray-300 px-3 py-1.5 whitespace-nowrap">
                              <div className="flex justify-center gap-1.5">
                                {onView && canViewSalary && (
                                  <button
                                    type="button"
                                    onClick={() => onView(salary)}
                                    className="p-1.5 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition"
                                    title="View Salary"
                                  >
                                    <Eye size={15} />
                                  </button>
                                )}

                                {canEditSalary && (
                                  <Link
                                    to={`/salary/edit/${salary.employeeId}?month=${selectedMonth}&year=${selectedYear}`}
                                    className="p-1.5 bg-yellow-50 text-yellow-600 rounded-md hover:bg-yellow-100 transition"
                                    title="Edit Salary"
                                  >
                                    <Pencil size={15} />
                                  </Link>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={totalColumns}>
                        <NoDataFound
                          title="No Salary Records Found"
                          description="Try changing the selected month or search filters"
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </>
            )}
          </table>
        </div>

        {/* MOBILE / TABLET SALARY CARDS */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-3 xl:hidden">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse rounded-xl border bg-white p-4"
              >
                <div className="h-5 w-36 rounded bg-gray-200" />
                <div className="mt-3 h-4 w-24 rounded bg-gray-100" />
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-16 rounded-lg bg-gray-100" />
                  ))}
                </div>
              </div>
            ))
          ) : salaries.length > 0 ? (
            salaries.map((salary, idx) => (
              <SalaryMobileCard
                key={salary?._id || salary?.employeeId || idx}
                salary={salary}
                index={idx}
                currentPage={currentPage}
                rowsPerPage={ROWS_PER_PAGE}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
                totalPresentDays={getTotalPresentDays(salary)}
                days={DAYS}
                showActions={showActions}
                onView={onView}
                canViewSalary={canViewSalary}
                canEditSalary={canEditSalary}
              />
            ))
          ) : (
            <div className="rounded-xl bg-white p-5">
              <NoDataFound
                title="No Salary Records Found"
                description="Try changing the selected month or search filters"
              />
            </div>
          )}
        </div>

        {/* =====================================================
            PAGINATION
        ===================================================== */}

        <div className="flex flex-col items-center justify-between gap-3 border-t p-3 sm:flex-row">
          <span className="text-sm text-gray-500">
            Showing {showingFrom} - {showingTo} of {totalRecords}
          </span>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>
    </div>
  );
};

export default SalaryTable;