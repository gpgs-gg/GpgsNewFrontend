import { useState, useMemo, useEffect } from "react";
import { FiCopy } from "react-icons/fi";
import { Eye, Pencil, Filter, Link2 } from "lucide-react";
import { Link } from "react-router-dom";
import Pagination from "../common/Pagination";
import NoDataFound from "../common/NoDataFound";
import { formatDate, formatDateAndTime } from "../../utils/dateFormatter";
import { PAGINATION } from "../../constants/appConfig";
import useDebounce from "../hooks/useDebounce";
import { useBankTransactionData } from "./services";
import MapBankTransactionDrawer from "./MapBankTransactionDrawer";
import BankTransactionFilter from "./BankTranscationFilter";
import { toast } from "react-toastify";
import usePersistedFilters from "../hooks/usePersistedFilters";
import TableSkeleton from "../common/TableSkelton";
import { useAuthorization } from "../../context/AuthorizationContext";
import { useAuth } from "../../context/authContext";
import BankTransactionMobileCard from "./BankTransactionMobileCard";
const BankTransactionList = () => {
  const DEFAULT_BANK_TRANSACTION_FILTERS = {
    fromDate: "",
    toDate: "",
    account: "",
    propertyId: "",
    status: "",
    userId: "",
    transactionType: "",
    minAmount: "",
    maxAmount: "",
    chqNo: "",
    narration: "",
    defaultFilter: "",
    assignee: "",
    expenseCategory: [],
    expenseCode: "",
    expenseType: "",
  };
  const { user } = useAuth();
  const isAdmin = user?.role?.toLowerCase() === "admin";
  // ============================================================
  // SEARCH - persist search across refresh/navigation
  // ============================================================
  const [search, setSearch] = useState(() => {
    return localStorage.getItem("bank_transactions_search") || "";
  });
  // Save search whenever it changes
  useEffect(() => {
    localStorage.setItem("bank_transactions_search", search);
  }, [search]);
  // ============================================================
  // PAGINATION - persist current page
  // ============================================================
  const [currentPage, setCurrentPage] = useState(() => {
    const savedPage = localStorage.getItem("bank_transactions_page");

    return savedPage ? Number(savedPage) : 1;
  });

  // Save current page whenever it changes
  useEffect(() => {
    localStorage.setItem("bank_transactions_page", String(currentPage));
  }, [currentPage]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [resetTrigger, setResetTrigger] = useState(0);

  // ============================================================
  // PERSISTED FILTERS
  // ============================================================
  const {
    filters,
    setFilters,
    resetFilters,
    removeFilter: removePersistedFilter,
  } = usePersistedFilters(
    "bank_transactions_filters",
    DEFAULT_BANK_TRANSACTION_FILTERS,
  );
  const { canEdit } = useAuthorization();
  const canEditSalary = canEdit("all_salary");
  const rowsPerPage = PAGINATION.BEDS_PER_PAGE || 10;
  const debouncedSearch = useDebounce(search);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // ============================================================
  // FILTER CHIPS
  // Generate filter labels directly from persisted filters
  // ============================================================
  const filterLabels = useMemo(() => {
    const labels = [];

    if (filters.fromDate) {
      labels.push({
        key: "fromDate",
        label: `From : ${filters.fromDate}`,
      });
    }

    if (filters.toDate) {
      labels.push({
        key: "toDate",
        label: `To : ${filters.toDate}`,
      });
    }

    if (filters.expenseCode) {
      labels.push({
        key: "expenseCode",
        label: `Expense Code : ${filters.expenseCodeLabel || "Selected Expense Code"
          }`,
      });
    }

    if (filters.account) {
      labels.push({
        key: "account",
        label: `Account : ${filters.account}`,
      });
    }

    if (filters.transactionType) {
      labels.push({
        key: "transactionType",
        label: `Type : ${filters.transactionType === "deposit" ? "Deposit" : "Withdrawal"
          }`,
      });
    }

    if (filters.status) {
      labels.push({
        key: "status",
        label: `Status : ${filters.status}`,
      });
    }
    if (filters.expenseCategory?.length) {
      labels.push({
        key: "expenseCategory",
        label: `Expense Category : ${filters.expenseCategory.join(", ")}`,
      });
    }

    if (filters.propertyId) {
      labels.push({
        key: "propertyId",
        label: `Property : ${filters.propertyCode || "Selected Property"}`,
      });
    }
    if (filters.assignee) {
      labels.push({
        key: "assignee",
        label: `Assignee : ${filters.assignee}`,
      });
    }

    if (filters.minAmount) {
      labels.push({
        key: "minAmount",
        label: `Min Amount : ${filters.minAmount}`,
      });
    }

    if (filters.maxAmount) {
      labels.push({
        key: "maxAmount",
        label: `Max Amount : ${filters.maxAmount}`,
      });
    }

    if (filters.chqNo) {
      labels.push({
        key: "chqNo",
        label: `Cheque : ${filters.chqNo}`,
      });
    }

    if (filters.narration) {
      labels.push({
        key: "narration",
        label: `Narration : ${filters.narration}`,
      });
    }

    if (filters.expenseType) {
      labels.push({
        key: "expenseType",
        label: `Expense Type : ${filters.expenseType}`,
      });
    }

    return labels;
  }, [filters]);
  const hasActiveFilters = filterLabels.length > 0 || !!search;
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  // fetch data with pagination, search and filters
  const { data: apiResponse, isFetching } = useBankTransactionData({
    page: currentPage,
    limit: rowsPerPage,
    search: debouncedSearch,
    filters,
  });

  const apiData = apiResponse?.data || [];
  const totalDeposit = apiResponse?.totalDeposit || 0;
  const totalWithdrawal = apiResponse?.totalWithdrawal || 0;
  const totalPages = apiResponse?.totalPages || 1;

  const totalRecords = apiResponse?.totalRecords || 0;

  const paginatedData = apiData;
  // ============================================================
  // QUICK TRANSACTION TYPE FILTER
  // Persist transaction type along with other filters
  // ============================================================
  const applyTransactionType = (type) => {
    setFilters((prev) => ({
      ...prev,
      transactionType: type,
    }));

    // New filter => first page
    setCurrentPage(1);
  };
  // ============================================================
  // RESET ALL FILTERS + SEARCH + PAGINATION
  // ============================================================
  const handleReset = () => {
    // Clear persisted filters
    resetFilters();

    // Clear search
    setSearch("");
    localStorage.removeItem("bank_transactions_search");

    // Reset pagination
    setCurrentPage(1);
    localStorage.setItem("bank_transactions_page", "1");

    // Clear default filter state
    // setDefaultFilterData(null);

    // Tell filter drawer to reset react-hook-form
    setResetTrigger((prev) => prev + 1);
  };

  // ============================================================
  // REMOVE SINGLE FILTER
  // ============================================================
  const removeFilter = (key) => {
    removePersistedFilter(key);

    // Removing a filter should return to page 1
    setCurrentPage(1);
  };

  const handleTodayTransactions = () => {
    const today = formatDate(new Date()); // should return YYYY-MM-DD

    const data = {
      fromDate: today,
      toDate: today,
      defaultFilter: true,
    };

    setFilters(data);
    setDefaultFilterData(data);
    setCurrentPage(1);
  };
  const convertToApiDate = (date) => {
    return date.toISOString().split("T")[0];
  };
  const today = convertToApiDate(new Date());

  const handleCopy = async (narration, chqNo) => {
    try {
      const narrationText = String(narration ?? "").trim();
      const referenceNumber = String(chqNo ?? "").trim();

      const textToCopy = [
        narrationText,
        referenceNumber ? `|||REF|||${referenceNumber}` : "",
      ].join("");

      if (!textToCopy) {
        toast.error("Nothing to copy.");
        return;
      }

      await navigator.clipboard.writeText(textToCopy);

      toast.dismiss();
      toast.success(`Copied successfully!\n${textToCopy}`, {
        duration: 5000,
      });
    } catch (error) {
      toast.error("Failed to copy.");
    }
  };

  const renderExpenseCategories = (categories) => {
    const categoryList = Array.isArray(categories)
      ? categories
      : categories
        ? String(categories)
          .split(",")
          .map((item) => item.trim())
        : [];

    const validCategories = categoryList.filter(Boolean);

    if (!validCategories.length) {
      return <span className="text-gray-400">-</span>;
    }

    const visibleCategories = validCategories.slice(0, 1);
    const remainingCount = validCategories.length - 2;

    return (
      <div className="group relative flex items-center justify-center gap-1.5 min-w-[220px]">
        {visibleCategories.map((category, index) => (
          <span
            key={`${category}-${index}`}
            className="inline-flex max-w-[120px] truncate items-center px-2 py-1 font-medium text-black"
            title={category}
          >
            {category}
          </span>
        ))}

        {remainingCount > 0 && (
          <div className="relative shrink-0">
            <span className="cursor-pointer rounded-full border border-gray-300 bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600">
              +{remainingCount}
            </span>

            {/* All categories tooltip */}
            <div className="absolute right-0 top-full z-50 mt-2 hidden w-[520px] group-hover:block">
              <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
                <p className="mb-2 text-xs font-semibold text-gray-500">
                  ALL EXPENSE CATEGORIES ({validCategories.length})
                </p>

                {/* Scrollable Categories */}
                <div className="max-h-[220px] overflow-y-auto pr-2">
                  <div className="grid grid-cols-3 gap-1">
                    {validCategories.map((category, index) => (
                      <div
                        key={`${category}-${index}`}
                        className="rounded-md  text-sm text-black hover:bg-gray-100 break-words"
                      >
                        {category}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };
  return (
    <>
      <div className="space-y-5">
        {/* HEADER */}

        <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 py-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:justify-between lg:items-center">
            {/* Title */}
            <div>
              <h1 className="text-xl sm:text-2xl font-bold uppercase">
                Bank Transactions
              </h1>
              <p className="text-sm text-gray-500">Manage All Transactions</p>
            </div>

            {/* Totals + Upload */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {/* Totals */}
              <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
                <div className="border border-green-300 bg-green-50 rounded-lg px-3 sm:px-4 py-2 min-w-0 sm:min-w-40">
                  <div className="text-xs text-gray-500">Total Deposit</div>
                  <div className="text-base sm:text-lg font-semibold text-green-600 whitespace-nowrap">
                    ₹{Number(totalDeposit).toLocaleString("en-IN")}
                  </div>
                </div>

                <div className="border border-red-300 bg-red-50 rounded-lg px-3 sm:px-4 py-2 min-w-0 sm:min-w-40">
                  <div className="text-xs text-gray-500">Total Withdrawal</div>
                  <div className="text-base sm:text-lg font-semibold text-red-600 whitespace-nowrap">
                    ₹{Number(totalWithdrawal).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              {/* Upload */}
              {isAdmin && (
                <Link
                  to="/bank-transactions/upload"
                  className="w-full sm:w-auto"
                >
                  <button className="theme-btn text-white px-4 py-2 rounded-lg hover:bg-gray-700 w-full whitespace-nowrap">
                    + Upload Transactions
                  </button>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">
          <div className="px-3 py-2 border-b border-gray-400">
            <div className="flex flex-col gap-1 lg:flex-row lg:justify-between lg:gap-3">
              {/* Search */}
              <div className="relative w-full lg:w-80 lg:shrink-0">
                <input
                  className="border px-3 py-2 pr-10 rounded-lg w-full"
                  placeholder="Search transaction..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setCurrentPage(1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-red-500"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Filter Chips */}
              <div className="w-full  min-w-0 lg:flex-1">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
                  {filterLabels.map((filter) => (
                    <div
                      key={filter.key}
                      className="group inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm shadow-sm transition-all duration-200 hover:border-slate-300 hover:bg-slate-100"
                    >
                      <span className="mr-2 font-medium text-slate-700">
                        {filter.label}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeFilter(filter.key)}
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-red-100 hover:text-red-600"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Transaction Type Buttons */}
              <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:w-auto lg:shrink-0 lg:items-center">
                {canEditSalary && (
                  <button
                    onClick={() => applyTransactionType("salary")}
                    className={`px-4 py-2 rounded-lg border ${filters.transactionType === "salary"
                      ? "bg-green-600 text-white"
                      : "bg-white"
                      }`}
                  >
                    Salary
                  </button>
                )}

                <button
                  onClick={() => applyTransactionType("deposit")}
                  className={`px-4 py-2 rounded-lg border ${filters.transactionType === "deposit"
                    ? "bg-green-600 text-white"
                    : "bg-white"
                    }`}
                >
                  Deposit
                </button>

                <button
                  onClick={() => applyTransactionType("withdrawal")}
                  className={`px-4 py-2 rounded-lg border ${filters.transactionType === "withdrawal"
                    ? "bg-red-600 text-white"
                    : "bg-white"
                    }`}
                >
                  Withdrawal
                </button>
                {isAdmin && (
                  <Link to="/bank-details">
                    <button
                      className={`px-4 py-2 rounded-lg border bg-white`}
                    >
                      A/C Details
                    </button>

                  </Link>
                )}
              </div>

              {/* Buttons */}
              <div className="flex w-full gap-2 lg:w-auto lg:shrink-0">
                {hasActiveFilters && (
                  <button
                    onClick={handleReset}
                    className="flex-1 lg:flex-none border border-gray-300 px-4 py-2 rounded-lg text-red-500 flex items-center justify-center gap-2"
                  >
                    Reset
                  </button>
                )}

                <button
                  onClick={() => {
                    setFilterOpen(true);
                  }}
                  className="flex-1 lg:flex-none border border-gray-300 px-4 py-2 rounded-lg flex items-center justify-center gap-2"
                >
                  <Filter size={16} />
                  Filters
                </button>
              </div>
            </div>
          </div>
          {/* TABLE CONTENT */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {/* MOBILE CARDS */}
            <div className="md:hidden h-full overflow-y-auto p-3 space-y-3">
              {isFetching ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-xl border border-gray-200 p-3 space-y-3"
                  >
                    <div className="h-4 w-1/3 rounded bg-gray-200" />
                    <div className="h-3 w-2/3 rounded bg-gray-200" />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="h-14 rounded bg-gray-200" />
                      <div className="h-14 rounded bg-gray-200" />
                    </div>
                    <div className="h-3 w-full rounded bg-gray-200" />
                    <div className="h-3 w-3/4 rounded bg-gray-200" />
                  </div>
                ))
              ) : paginatedData.length > 0 ? (
                paginatedData.map((item) => (
                  <BankTransactionMobileCard
                    key={item._id}
                    item={item}
                    onCopy={handleCopy}
                    onLinkPayment={(transaction) => {
                      setSelectedTransaction(transaction);
                      setDrawerOpen(true);
                    }}
                  />
                ))
              ) : (
                <div className="flex min-h-64 items-center justify-center">
                  <NoDataFound
                    title="No Transactions Found"
                    description="Upload a bank statement to get started."
                  />
                </div>
              )}
            </div>

            {/* DESKTOP TABLE */}
            <div className="hidden md:block h-full overflow-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-gray-100 whitespace-nowrap z-20">
                  <tr>
                    <th className="p-3 text-center">Date</th>
                    <th className="p-3 text-center">Account</th>
                    <th className="p-3 text-left">Narration</th>
                    <th className="p-3 text-center">Cheque / Ref No.</th>
                    <th className="p-3 text-right">Withdrawal</th>
                    <th className="p-3 text-right">Deposit</th>
                    <th className="p-3 text-right">Property / Expense Code</th>
                    <th className="p-3 text-right">Expense Category</th>
                    <th className="p-3 text-center">Expense Type</th>
                    <th className="p-3 text-right">Assignee</th>
                    <th className="p-3 text-right">Status</th>
                    <th className="p-3 text-right">Reviewer</th>
                    <th className="p-3 text-right">Auditor</th>
                    <th className="p-3 text-right">Balance</th>
                    <th className="p-3 text-center">Value Date</th>
                    <th className="p-3 text-center">Source</th>
                    <th className="p-3 text-center">WorkLog</th>
                    {/* <th className="p-3 text-center">Uploaded By</th> */}
                    <th className="p-3 text-center">Created At</th>
                    {/* <th className="p-3 text-center">Link Payment</th> */}
                    <th className="p-3 text-center sticky top-0 right-0 z-50 bg-gray-100">Actions</th>
                  </tr>
                </thead>
                {isFetching ? (
                  <TableSkeleton rows={20} columns={20} />
                ) : (
                  <tbody>
                    {paginatedData.length > 0 ? (
                      paginatedData.map((item) => (
                        <tr
                          key={item._id}
                          className="border-t border-gray-300 hover:bg-gray-50 whitespace-nowrap"
                        >
                          <td className="p-3 text-center">
                            {formatDate(item.date)}
                          </td>
                          <td className="p-3 text-center">{item.account}</td>

                          <td className="p-3 max-w-md">
                            <div className="flex items-center gap-2">
                              <div className="relative group flex-1 min-w-0">
                                <div className="truncate cursor-pointer">
                                  {item.narration}
                                </div>

                                {/* Full narration on hover */}
                                <div className="absolute left-50  mt-[-15] z-50 hidden group-hover:block w-max max-w-lg bg-gray-200 border border-gray-200 text-md rounded-md px-3 py-2 shadow-lg whitespace-normal break-words">
                                  {item.narration}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(item.narration, item.chqNo)
                                }
                                className="text-gray-500 hover:text-blue-600 transition-colors shrink-0"
                                title="Copy narration"
                              >
                                <FiCopy size={16} />
                              </button>
                            </div>
                          </td>

                          <td className="p-3 text-center">
                            {item.chqNo || "-"}
                          </td>

                          <td className="p-3 text-right text-red-600 font-medium">
                            {item.withdrawal
                              ? Number(item.withdrawal).toLocaleString("en-IN")
                              : "-"}
                          </td>

                          <td className="p-3 text-right text-green-600 font-medium">
                            {item.deposit
                              ? Number(item.deposit).toLocaleString("en-IN")
                              : "-"}
                          </td>

                          <td className="p-3 text-center">
                            {item?.propertyId?.propertyCode ||
                              item?.expenseCode?.label}
                          </td>
                          <td className="p-3 text-center">
                            {renderExpenseCategories(item?.expenseCategory)}
                          </td>
                          <td className="p-3 text-center">
                            {item?.expenseType || "-"}
                          </td>
                          <td className="p-3 text-center">
                            {item?.assignee || "-"}
                          </td>
                          <td className="p-3 text-center">
                            {item?.status || "-"}
                          </td>
                          <td className="p-3 text-center">
                            {item?.reviewer || "-"}
                          </td>
                          <td className="p-3 text-center">
                            {item?.auditor || "-"}
                          </td>

                          <td className="p-3 text-right font-semibold">
                            {Number(item.balance || 0).toLocaleString("en-IN")}
                          </td>

                          <td className="p-3 text-center">
                            {formatDate(item.valueDate)}
                          </td>

                          <td className="p-3 text-center">
                            <span className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-xs">
                              {item.source}
                            </span>
                          </td>

                          <td className="px-2">
                            {item.workLogs?.length > 0 ? (
                              <div className="group relative cursor-pointer">
                                {/* Short Text */}
                                <div className="truncate max-w-28 text-xs">
                                  {
                                    [...item.workLogs].sort(
                                      (a, b) =>
                                        new Date(b.createdAt) -
                                        new Date(a.createdAt),
                                    )[0]?.message
                                  }
                                </div>

                                {/* Hover Popup */}
                                <div className="absolute right-0 top-4 hidden group-hover:block bg-white border shadow-xl rounded-lg p-3 w-80 max-h-62.5 overflow-y-auto whitespace-pre-line text-xs z-50">
                                  {[...item.workLogs]
                                    .sort(
                                      (a, b) =>
                                        new Date(b.createdAt) -
                                        new Date(a.createdAt),
                                    )
                                    .map((log, index) => (
                                      <div
                                        key={log._id || index}
                                        className="mb-3"
                                      >
                                        <div className="text-gray-700">
                                          {log.createdBy}
                                          <span className="mx-1">•</span>
                                          {formatDateAndTime(log.createdAt)}
                                        </div>

                                        <div className="mt-1 font-medium">
                                          {log.message}
                                        </div>
                                      </div>
                                    ))}
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs text-gray-500">-</div>
                            )}
                          </td>

                          {/* <td className="p-3 text-center">
                          {item.userId?.fullName || "-"}
                        </td> */}

                          <td className="p-3 text-center">
                            {formatDate(item.createdAt)}
                          </td>

                          {/* <td className="p-3 text-center">
                            {item?.deposit > 0 && (
                              <button
                                disabled={item?.isMapped}
                                onClick={() => {
                                  setSelectedTransaction(item);
                                  setDrawerOpen(true);
                                }}
                                className={`px-3 py-1 rounded ${
                                  item?.isMapped
                                    ? "bg-gray-300 cursor-not-allowed"
                                    : "bg-green-600 hover:bg-green-700"
                                } text-white text-sm`}
                              >
                                Link Payment
                              </button>
                            )}
                          </td> */}


                          <td className="sticky right-0 z-10 w-[130px] min-w-[130px] max-w-[130px] bg-white group-hover:bg-gray-50 border-l border-gray-300 px-2 py-1.5 whitespace-nowrap">
                            <div className="flex justify-center items-center gap-2">

                              {/* Fixed Link Payment Space */}
                              <div className="w-8 h-8 shrink-0">
                                {item?.deposit > 0 && (
                                  <button
                                    disabled={item?.isMapped}
                                    onClick={() => {
                                      setSelectedTransaction(item);
                                      setDrawerOpen(true);
                                    }}
                                    title={item?.isMapped ? "Already Mapped" : "Link Payment"}
                                    className={`w-8 h-8 flex items-center justify-center rounded ${item?.isMapped
                                      ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                      : "bg-green-200 text-green-700 hover:bg-green-200"
                                      }`}
                                  >
                                    <Link2 size={16} />
                                  </button>
                                )}
                              </div>

                              {/* View */}
                              <button
                                title="View"
                                className="w-8 h-8 flex items-center justify-center bg-blue-100 text-blue-700 rounded hover:bg-blue-200 shrink-0"
                              >
                                <Eye size={16} />
                              </button>

                              {/* Edit */}
                              <Link
                                to={`/bank/edit/${item.account}/${item._id}`}
                                title="Edit"
                                className="w-8 h-8 flex items-center justify-center bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200 shrink-0"
                              >
                                <Pencil size={16} />
                              </Link>

                            </div>
                          </td>

                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={11} className="h-64">
                          <div className="flex justify-center items-center h-full">
                            <NoDataFound
                              title="No Transactions Found"
                              description="Upload a bank statement to get started."
                            />
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                )}
              </table>
            </div>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col gap-2 border-t border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-gray-500">
              Showing {(currentPage - 1) * rowsPerPage + 1} -{" "}
              {Math.min(currentPage * rowsPerPage, totalRecords)} of{" "}
              {totalRecords}
            </span>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      </div>
      <BankTransactionFilter
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        apiData={apiData}
        filters={filters}
        availableAccounts={apiResponse?.availableAccounts || []}
        onApply={(data, labels) => {
          // Persist filter values, including the readable property code
          setFilters({
            ...DEFAULT_BANK_TRANSACTION_FILTERS,
            ...data,
          });

          setCurrentPage(1);
        }}
        handleReset={handleReset}
        resetTrigger={resetTrigger}
      />
      <MapBankTransactionDrawer
        isOpen={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setSelectedTransaction(null);
        }}
        transaction={selectedTransaction}
      />
    </>
  );
};

export default BankTransactionList;