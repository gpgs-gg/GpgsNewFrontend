import React, { useMemo, useState } from "react";
import { CalendarDays, ArrowUpRight, Search, X, RotateCcw } from "lucide-react";

import { useBedsData } from "./services";
import useDebounce from "../../components/hooks/useDebounce";
import { formatDate } from "../../utils/dateFormatter";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import usePageTitle from "../hooks/usePageTitle";
import { useClientDocumentDashboardStats } from "../Clients/services/index";
import { Users, FileText, CheckCircle2, Clock } from "lucide-react";
import ClientDocumentRemainingModal from "./ClientDocumentRemainingModal";
import { usePropertyAgreementDashboardStats } from "../properties/services/index";
import PropertyAgreementDashboardModal from "./PropertyAgreementDashboardModal";
import { DashboardCardSkeleton } from "./DashboardSkeleton";
// Convert date to Indian timezone and get YYYY-MM-DD
const getIndianDateKey = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(parsedDate);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const getDaysLeft = (date) => {
  const dateKey = getIndianDateKey(date);

  if (!dateKey) return null;

  const [year, month, day] = dateKey.split("-").map(Number);

  const target = Date.UTC(year, month - 1, day);
  const nowKey = getIndianDateKey(new Date());

  const [todayYear, todayMonth, todayDay] = nowKey.split("-").map(Number);

  const today = Date.UTC(todayYear, todayMonth - 1, todayDay);

  return Math.round((target - today) / 86400000);
};

function OurDashboard() {
  usePageTitle("Dashboard");
  const [showRentHikeList, setShowRentHikeList] = useState(false);
  const [showClientDocumentDetails, setShowClientDocumentDetails] =
    useState(false);
  const [uniquePropertyOnly, setUniquePropertyOnly] = useState(false);
  const [propertySearch, setPropertySearch] = useState("");
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const debouncedSearch = useDebounce("", 500);
  const {
    data: clientDocumentResponse,
    isLoading: isClientDocumentLoading,
    isError: isClientDocumentError,
  } = useClientDocumentDashboardStats();

  const clientDocumentStats = clientDocumentResponse?.data || {};

  const clientDocuments = Array.isArray(clientDocumentStats.documents)
    ? clientDocumentStats.documents
    : [];
  const [selectedClientDocument, setSelectedClientDocument] = useState(null);
  const [showExpiredClients, setShowExpiredClients] = useState(false);
  const expiredClientList = Array.isArray(clientDocumentStats.expiredClientList)
    ? clientDocumentStats.expiredClientList
    : [];
  const totalClients = clientDocumentStats.totalClients || 0;
  const completedClients = clientDocumentStats.completed || 0;
  const remainingClients = clientDocumentStats.remaining || 0;
  const completionPercentage = clientDocumentStats.completionPercentage || 0;

  const [showPropertyAgreementModal, setShowPropertyAgreementModal] =
    useState(false);

  const {
    data: propertyAgreementResponse,
    isLoading: isPropertyAgreementLoading,
    isError: isPropertyAgreementError,
    refetch: refetchPropertyAgreement,
  } = usePropertyAgreementDashboardStats();

  const propertyAgreementStats = propertyAgreementResponse?.data || {};

  const totalProperties = propertyAgreementStats.totalProperties || 0;

  const submittedProperties = Array.isArray(
    propertyAgreementStats.submittedProperties,
  )
    ? propertyAgreementStats.submittedProperties
    : [];

  const pendingProperties = Array.isArray(
    propertyAgreementStats.pendingProperties,
  )
    ? propertyAgreementStats.pendingProperties
    : [];

  const submittedCount = propertyAgreementStats.submitted || 0;

  const pendingCount = propertyAgreementStats.pending || 0;

  const propertyCompletionPercentage =
    propertyAgreementStats.completionPercentage || 0;
  const {
    data: apiResponse,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useBedsData({
    page: 1,
    limit: 100,
    search: debouncedSearch,
  });

  const responseData = apiResponse?.data;

  const beds = Array.isArray(responseData)
    ? responseData
    : Array.isArray(responseData?.data)
      ? responseData.data
      : Array.isArray(apiResponse?.beds)
        ? apiResponse.beds
        : [];

  // Default list: rent hikes due in the next 90 days.
  const upcomingBeds = useMemo(() => {
    return beds
      .filter((bed) => {
        const days = getDaysLeft(bed.upcomingRentHikeDate);

        return days !== null && days >= 0 && days <= 90;
      })
      .sort((a, b) =>
        getIndianDateKey(a.upcomingRentHikeDate).localeCompare(
          getIndianDateKey(b.upcomingRentHikeDate),
        ),
      );
  }, [beds]);

  // Apply property code + Indian calendar date filters.
  const filteredUpcomingBeds = useMemo(() => {
    const searchValue = propertySearch.trim().toLowerCase();

    const toDateKey = (date) => {
      if (!date) return "";

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    };

    const fromDateKey = toDateKey(fromDate);
    const endDateKey = toDateKey(toDate);

    const filteredBeds = upcomingBeds.filter((bed) => {
      const propertyCode = String(
        bed.propertyId?.propertyCode || "",
      ).toLowerCase();

      const hikeDate = getIndianDateKey(bed.upcomingRentHikeDate);

      const matchesProperty =
        !searchValue || propertyCode.includes(searchValue);

      const matchesFromDate = !fromDateKey || hikeDate >= fromDateKey;

      const matchesToDate = !endDateKey || hikeDate <= endDateKey;

      return matchesProperty && matchesFromDate && matchesToDate;
    });

    // Switch ON: only one bed per property
    if (uniquePropertyOnly) {
      const seenProperties = new Set();

      return filteredBeds.filter((bed) => {
        const propertyCode = bed.propertyId?.propertyCode || "Unknown";

        if (seenProperties.has(propertyCode)) return false;

        seenProperties.add(propertyCode);
        return true;
      });
    }

    return filteredBeds;
  }, [upcomingBeds, propertySearch, fromDate, toDate, uniquePropertyOnly]);

  const resetFilters = () => {
    setPropertySearch("");
    setFromDate(null);
    setToDate(null);
    setUniquePropertyOnly(false);
  };

  const loading = isLoading || isFetching;
  const dashboardLoading =
    isLoading ||
    isFetching ||
    isClientDocumentLoading ||
    isPropertyAgreementLoading;

  return (
    <main className="grid grid-cols-1 md:grid-cols-4 gap-2">
      {dashboardLoading ? (
        <div className="col-span-full">
          <DashboardCardSkeleton count={3} />
        </div>
      ) : (
        <>
          <div className="w-full min-w-0">
            {/* Upcoming Rent Hike Card */}
            <section className="overflow-hidden rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-orange-50 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-rose-100 p-2 text-rose-600">
                    <CalendarDays size={21} />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Upcoming Rent Hike Property & Beds
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Rent hikes in the next &nbsp;- <span className="text-red-500">3 months</span> 
                    </p>
                  </div>
                </div>

                {/* <span className="rounded-full bg-rose-100 px-2 py-1 text-[10px] font-semibold text-rose-700">
                  3 Months
                </span> */}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-3xl font-bold text-rose-800">
                    {loading ? "..." : upcomingBeds.length}
                  </p>

                  <p className="mt-1 text-xs text-slate-600">Beds to review</p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRentHikeList((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  {showRentHikeList ? "Hide Details" : "View Details"}

                  <ArrowUpRight
                    size={15}
                    className={`transition-transform duration-300 ${
                      showRentHikeList ? "rotate-90" : ""
                    }`}
                  />
                </button>
              </div>

              {error && (
                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-red-600">
                  <span>Failed to load beds.</span>

                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="font-semibold underline"
                  >
                    Retry
                  </button>
                </div>
              )}
            </section>

            {/* Rent Hike List */}
            <div
              className={`grid transition-all duration-300 ease-in-out ${
                showRentHikeList
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                  {/* Filters */}
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-2">
                    {/* Property Code */}
                    <div className="">
                      <div className="relative">
                        <Search
                          size={16}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          type="text"
                          value={propertySearch}
                          onChange={(e) => setPropertySearch(e.target.value)}
                          placeholder="Enter property code..."
                          className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                        />

                        {propertySearch && (
                          <button
                            type="button"
                            onClick={() => setPropertySearch("")}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                            aria-label="Clear property search"
                          >
                            <X size={15} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* From Date */}
                    <div>
                      <DatePicker
                        selected={fromDate}
                        onChange={(date) => {
                          setFromDate(date);

                          if (date && toDate && date > toDate) {
                            setToDate(null);
                          }
                        }}
                        selectsStart
                        startDate={fromDate}
                        endDate={toDate}
                        maxDate={toDate || undefined}
                        dateFormat="dd-MM-yyyy"
                        placeholderText="Select from date"
                        isClearable
                        className="w-full rounded-lg border border-slate-100 bg-white px-3 py-2 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                        wrapperClassName="w-full"
                      />
                    </div>

                    {/* To Date */}
                    <div>
                      <DatePicker
                        selected={toDate}
                        onChange={(date) => setToDate(date)}
                        selectsEnd
                        startDate={fromDate}
                        endDate={toDate}
                        minDate={fromDate || undefined}
                        dateFormat="dd-MM-yyyy"
                        placeholderText="Select to date"
                        isClearable
                        popperPlacement="left"
                        className="w-full rounded-lg border border-slate-100 bg-white px-3 py-2 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                        wrapperClassName="w-full"
                      />
                    </div>

                    <label className="flex  justify-between  cursor-pointer  items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <span className="text-xs font-semibold text-slate-700">
                      Unique Prop
                      </span>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={uniquePropertyOnly}
                        aria-label="Show unique properties only"
                        onClick={() => setUniquePropertyOnly((prev) => !prev)}
                        className={`relative inline-flex h-4 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-rose-300 focus:ring-offset-2 ${
                          uniquePropertyOnly ? "bg-rose-600" : "bg-slate-300"
                        }`}
                      >
                        <span
                          className={`pointer-events-none absolute left-0.5 h-3 w-3 rounded-full bg-white shadow-md ring-0 transition-transform duration-200 ${
                            uniquePropertyOnly
                              ? "translate-x-5"
                              : "translate-x-0"
                          }`}
                        />
                      </button>

                      <span
                        className={`text-[10px] font-bold ${
                          uniquePropertyOnly
                            ? "text-rose-600"
                            : "text-slate-400"
                        }`}
                      ></span>
                    </label>
                  </div>

                  {/* Result Count + Reset */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    {!loading && !error && (
                      <p className="text-xs text-slate-500">
                        Showing{" "}
                        <span className="font-semibold text-slate-800">
                          {filteredUpcomingBeds.length}
                        </span>{" "}
                        of {upcomingBeds.length} beds
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <RotateCcw size={13} />
                      Reset Filters
                    </button>
                  </div>

                  {/* Beds List */}
                  <div className="mt-3 max-h-80 space-y-2 overflow-y-auto overscroll-contain pr-1">
                    {loading ? (
                      <div className="p-4 text-center text-xs text-slate-500">
                        Loading beds...
                      </div>
                    ) : error ? (
                      <div className="p-4 text-center text-xs text-red-500">
                        Failed to load rent hike details.
                        <button
                          type="button"
                          onClick={() => refetch()}
                          className="ml-2 font-semibold underline"
                        >
                          Retry
                        </button>
                      </div>
                    ) : filteredUpcomingBeds.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500">
                        No matching rent hike beds found.
                      </div>
                    ) : (
                      filteredUpcomingBeds.map((bed) => (
                        <div
                          key={bed._id}
                          className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="break-words text-sm font-semibold text-slate-800">
                              {bed.propertyId?.propertyCode || "Property"}
                            </p>

                            <p className="mt-1 text-xs text-slate-600">
                              Room: {bed.roomNo || "—"} · Bed:{" "}
                              {bed.bedNo || "—"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-500">Hike Date</p>

                            <p className="mt-1 text-sm font-medium text-slate-700">
                              {formatDate(bed.upcomingRentHikeDate)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-500">
                              Hike Amount
                            </p>

                            <p className="mt-1 text-sm font-bold text-emerald-600">
                              ₹
                              {Number(
                                bed.upcomingRentHikeAmount || 0,
                              ).toLocaleString("en-IN")}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Client Documents Dashboard */}
          <div className="w-full  col-span-1 min-w-0">
            {/* Summary Card */}
            <section className="overflow-hidden rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-100 p-2 text-blue-600">
                    <Users size={21} />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Client Documents
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Client document submission overview
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-blue-100 px-2 py-1 text-[10px] font-semibold text-blue-700">
                  All Clients
                </span>
              </div>
              {/* Expired Agreement Summary */}

              <div className="flex items-center justify-between  mt-5 gap-2 px-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
         
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClientDocument({
                        name: "Agreement Expired Clients",
                        remaining: expiredClientList.length,
                        remainingClients: expiredClientList,
                      });
                    }}
                    disabled={
                      isClientDocumentLoading || expiredClientList.length === 0
                    }
                    className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                 <div className="flex justify-center items-center gap-2">
                                <span className="shrink-0 text-2xl font-bold text-red-600">
                    {isClientDocumentLoading
                      ? "..."
                      : (clientDocumentStats?.expiredClients ?? 0)}
                  </span>
                    View Agreement Expired Clients
                 </div>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowClientDocumentDetails((prev) => !prev)}
                  className="flex shrink-0 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  {showClientDocumentDetails ? "Hide Details" : "View Details"}

                  <ArrowUpRight
                    size={15}
                    className={`transition-transform duration-300 ${
                      showClientDocumentDetails ? "rotate-90" : ""
                    }`}
                  />
                </button>
              </div>

              {/* Summary */}
              {/* <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-blue-100 bg-white p-3">
              <p className="text-[10px] font-medium text-slate-500">
                Total Clients
              </p>
              <p className="mt-1 text-xl font-bold text-slate-800">
                {isClientDocumentLoading ? "..." : totalClients}
              </p>
            </div>

            <div className="rounded-lg border border-green-100 bg-white p-3">
              <p className="text-[10px] font-medium text-slate-500">
                Completed
              </p>
              <p className="mt-1 text-xl font-bold text-green-600">
                {isClientDocumentLoading ? "..." : completedClients}
              </p>
            </div>

            <div className="rounded-lg border border-rose-100 bg-white p-3">
              <p className="text-[10px] font-medium text-slate-500">
                Remaining
              </p>
              <p className="mt-1 text-xl font-bold text-rose-600">
                {isClientDocumentLoading ? "..." : remainingClients}
              </p>
            </div>
          </div> */}

              {/* Footer */}
              {/* <div className="mt-4 rounded-lg border border-blue-100 bg-white p-2.5"> */}
              {/* <div className="flex items-center justify-between"> */}
              {/* <span className="text-xs font-semibold text-slate-700">
                Overall Document Completion
              </span> */}
              {/* <span className="text-sm font-bold text-blue-700">
                {isClientDocumentLoading ? "..." : `${completionPercentage}%`}
              </span> */}
              {/* </div> */}

              {/* <p className="mt-1 text-[10px] text-slate-500">
              520 out of 720 clients fully completed
            </p> */}
              {/* </div> */}
            </section>

            {/* Expandable Document Details - Outside Summary Card */}
            <div
              className={`grid transition-all duration-300 ease-in-out ${
                showClientDocumentDetails
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                  {/* Details Header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">
                        All Client Document Details
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Document-wise submission status
                      </p>
                    </div>

                    <FileText size={20} className="text-blue-600" />
                  </div>

                  {/* Document List */}
                  <div className="mt-3 max-h-96 space-y-3 overflow-y-auto pr-1">
                    <div></div>
                    {isClientDocumentLoading ? (
                      <div className="py-6 text-center text-sm text-slate-500">
                        Loading client documents...
                      </div>
                    ) : isClientDocumentError ? (
                      <div className="py-6 text-center text-sm text-red-500">
                        Failed to load client documents.
                      </div>
                    ) : clientDocuments.length === 0 ? (
                      <div className="py-6 text-center text-sm text-slate-500">
                        No client document statistics available.
                      </div>
                    ) : (
                      clientDocuments.map((doc, index) => {
                        const submitted = Number(doc.submitted || 0);
                        const remaining = Number(doc.remaining || 0);
                        const total = submitted + remaining;
                        const percentage = total
                          ? (submitted / total) * 100
                          : 0;

                        return (
                          <div
                            key={doc.name}
                            onClick={() => setSelectedClientDocument(doc)}
                            className="cursor-pointer rounded-lg border border-slate-100 p-3 transition hover:border-blue-300 hover:bg-blue-50/30"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-50 text-[10px] font-bold text-blue-600">
                                  {index + 1}
                                </span>

                                <p className="text-xs font-semibold text-slate-800">
                                  {doc.name}
                                </p>
                              </div>

                              <span className="shrink-0 text-[10px] text-slate-500">
                                {total} Total
                              </span>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2">
                              <div>
                                <span className="flex items-center gap-1 text-[10px] font-semibold text-green-600">
                                  <CheckCircle2 size={12} />
                                  {doc.submitted} Submitted
                                </span>
                                {/* <span className="flex items-center gap-1 text-[10px] font-semibold text-rose-600">
                            <Clock size={12} />
                            {doc.remaining} Remaining
                          </span> */}
                              </div>

                              <div>
                                {" "}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedClientDocument(doc);
                                  }}
                                  className="mt-3 w-full rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                                >
                                  View {remaining} Remaining Clients
                                </button>
                              </div>
                            </div>

                            {/* <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-green-500 transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div> */}

                            <p className="mt-1 text-right text-[10px] font-medium text-slate-500">
                              {percentage.toFixed(1)}% Submitted
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Property Agreement Dashboard */}
          <div className="w-full col-span-1 min-w-0 ">
            <section className="overflow-hidden rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-4 shadow-sm">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-emerald-100 p-2 text-emerald-600">
                    <FileText size={21} />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Property Agreements
                    </h2>

                    {/* <p className="mt-1 text-xs text-slate-500">
                  Property agreement attachment overview
                </p> */}
                  </div>
                </div>

                <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                  All Properties
                </span>
              </div>

              {/* Summary */}
              <div className="mt-2 grid grid-cols-3 gap-2">
                <div className="">
                  <p className="text-[10px] font-medium text-slate-500">
                    Total Properties
                  </p>

                  <p className="mt-1 text-xl font-bold text-slate-800">
                    {isPropertyAgreementLoading ? "..." : totalProperties}
                  </p>
                </div>

                <div className="">
                  <p className="text-[10px] font-medium text-slate-500">
                    Submitted
                  </p>

                  <p className="mt-1 text-xl font-bold text-green-600">
                    {isPropertyAgreementLoading ? "..." : submittedCount}
                  </p>
                </div>

                <div className="">
                  <p className="text-[10px] font-medium text-slate-500">
                    Pending
                  </p>

                  <p className="mt-1 text-xl font-bold text-rose-600">
                    {isPropertyAgreementLoading ? "..." : pendingCount}
                  </p>
                </div>
              </div>

              {/* Completion */}
              {/* <div className="mt-3 rounded-lg border border-emerald-100 bg-white p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Agreement Completion
              </span>

              <span className="text-sm font-bold text-emerald-700">
                {isPropertyAgreementLoading
                  ? "..."
                  : `${propertyCompletionPercentage}%`}
              </span>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{
                  width: `${Math.min(propertyCompletionPercentage, 100)}%`,
                }}
              />
            </div>

            <div className="mt-2 flex justify-between text-[10px] text-slate-500">
              <span>{submittedCount} Submitted</span>
              <span>{pendingCount} Pending</span>
            </div>
          </div> */}

              {/* View Details */}
              {isPropertyAgreementError ? (
                <button
                  type="button"
                  onClick={() => refetchPropertyAgreement()}
                  className="mt-1 w-full rounded-lg border border-red-200 bg-white px-3 py-0 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  Failed to load. Retry
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPropertyAgreementModal(true)}
                  disabled={isPropertyAgreementLoading}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                >
                  View Agreement Details
                  <ArrowUpRight size={15} />
                </button>
              )}
            </section>
          </div>

          <ClientDocumentRemainingModal
            isOpen={Boolean(selectedClientDocument)}
            onClose={() => setSelectedClientDocument(null)}
            document={selectedClientDocument}
          />

          <PropertyAgreementDashboardModal
            isOpen={showPropertyAgreementModal}
            onClose={() => setShowPropertyAgreementModal(false)}
            submittedProperties={submittedProperties}
            pendingProperties={pendingProperties}
          />
        </>
      )}
    </main>
  );
}

export default OurDashboard;

// import React, { useMemo, useState } from "react";
// import { CalendarDays, ArrowUpRight, Search, X, RotateCcw } from "lucide-react";

// import { useBedsData } from "./services";
// import useDebounce from "../../components/hooks/useDebounce";
// import { formatDate } from "../../utils/dateFormatter";
// import DatePicker from "react-datepicker";
// import "react-datepicker/dist/react-datepicker.css";
// import usePageTitle from "../hooks/usePageTitle";
// import { useClientDocumentDashboardStats } from "../Clients/services/index";
// import { Users, FileText, CheckCircle2, Clock } from "lucide-react";
// import ClientDocumentRemainingModal from "./ClientDocumentRemainingModal";
// // Convert date to Indian timezone and get YYYY-MM-DD
// const getIndianDateKey = (date) => {
//   if (!date) return "";

//   const parsedDate = new Date(date);

//   if (Number.isNaN(parsedDate.getTime())) return "";

//   const parts = new Intl.DateTimeFormat("en-CA", {
//     timeZone: "Asia/Kolkata",
//     year: "numeric",
//     month: "2-digit",
//     day: "2-digit",
//   }).formatToParts(parsedDate);

//   const values = Object.fromEntries(
//     parts.map(({ type, value }) => [type, value]),
//   );

//   return `${values.year}-${values.month}-${values.day}`;
// };

// const getDaysLeft = (date) => {
//   const dateKey = getIndianDateKey(date);

//   if (!dateKey) return null;

//   const [year, month, day] = dateKey.split("-").map(Number);

//   const target = Date.UTC(year, month - 1, day);
//   const nowKey = getIndianDateKey(new Date());

//   const [todayYear, todayMonth, todayDay] = nowKey.split("-").map(Number);

//   const today = Date.UTC(todayYear, todayMonth - 1, todayDay);

//   return Math.round((target - today) / 86400000);
// };

// function OurDashboard() {
//    usePageTitle("Dashboard");
//   const [showRentHikeList, setShowRentHikeList] = useState(false);
//   const [showClientDocumentDetails, setShowClientDocumentDetails] =
//     useState(false);
//   const [uniquePropertyOnly, setUniquePropertyOnly] = useState(false);
//   const [propertySearch, setPropertySearch] = useState("");
//   const [fromDate, setFromDate] = useState(null);
//   const [toDate, setToDate] = useState(null);
//   const debouncedSearch = useDebounce("", 500);
// const {
//     data: clientDocumentResponse,
//     isLoading: isClientDocumentLoading,
//     isError: isClientDocumentError,
//   } = useClientDocumentDashboardStats();

// const clientDocumentStats = clientDocumentResponse?.data || {};

// const clientDocuments = Array.isArray(clientDocumentStats.documents)
//   ? clientDocumentStats.documents
//   : [];
// const [selectedClientDocument, setSelectedClientDocument] = useState(null);
//   const [showExpiredClients, setShowExpiredClients] = useState(false);
//   const expiredClientList = Array.isArray(clientDocumentStats.expiredClientList)
//     ? clientDocumentStats.expiredClientList
//     : [];
// const totalClients = clientDocumentStats.totalClients || 0;
// const completedClients = clientDocumentStats.completed || 0;
// const remainingClients = clientDocumentStats.remaining || 0;
// const completionPercentage = clientDocumentStats.completionPercentage || 0;
//   const {
//     data: apiResponse,
//     isLoading,
//     isFetching,
//     error,
//     refetch,
//   } = useBedsData({
//     page: 1,
//     limit: 100,
//     search: debouncedSearch,
//   });

//   const responseData = apiResponse?.data;

//   const beds = Array.isArray(responseData)
//     ? responseData
//     : Array.isArray(responseData?.data)
//       ? responseData.data
//       : Array.isArray(apiResponse?.beds)
//         ? apiResponse.beds
//         : [];

//   // Default list: rent hikes due in the next 90 days.
//   const upcomingBeds = useMemo(() => {
//     return beds
//       .filter((bed) => {
//         const days = getDaysLeft(bed.upcomingRentHikeDate);

//         return days !== null && days >= 0 && days <= 90;
//       })
//       .sort((a, b) =>
//         getIndianDateKey(a.upcomingRentHikeDate).localeCompare(
//           getIndianDateKey(b.upcomingRentHikeDate),
//         ),
//       );
//   }, [beds]);

//   // Apply property code + Indian calendar date filters.
//   const filteredUpcomingBeds = useMemo(() => {
//     const searchValue = propertySearch.trim().toLowerCase();

//     const toDateKey = (date) => {
//       if (!date) return "";

//       const year = date.getFullYear();
//       const month = String(date.getMonth() + 1).padStart(2, "0");
//       const day = String(date.getDate()).padStart(2, "0");

//       return `${year}-${month}-${day}`;
//     };

//     const fromDateKey = toDateKey(fromDate);
//     const endDateKey = toDateKey(toDate);

//     const filteredBeds = upcomingBeds.filter((bed) => {
//       const propertyCode = String(
//         bed.propertyId?.propertyCode || "",
//       ).toLowerCase();

//       const hikeDate = getIndianDateKey(bed.upcomingRentHikeDate);

//       const matchesProperty =
//         !searchValue || propertyCode.includes(searchValue);

//       const matchesFromDate = !fromDateKey || hikeDate >= fromDateKey;

//       const matchesToDate = !endDateKey || hikeDate <= endDateKey;

//       return matchesProperty && matchesFromDate && matchesToDate;
//     });

//     // Switch ON: only one bed per property
//     if (uniquePropertyOnly) {
//       const seenProperties = new Set();

//       return filteredBeds.filter((bed) => {
//         const propertyCode = bed.propertyId?.propertyCode || "Unknown";

//         if (seenProperties.has(propertyCode)) return false;

//         seenProperties.add(propertyCode);
//         return true;
//       });
//     }

//     return filteredBeds;
//   }, [upcomingBeds, propertySearch, fromDate, toDate, uniquePropertyOnly]);

//   const resetFilters = () => {
//     setPropertySearch("");
//     setFromDate(null);
//     setToDate(null);
//     setUniquePropertyOnly(false);
//   };

//   const loading = isLoading || isFetching;

//   return (
//     <main className="grid grid-cols-1 md:grid-cols-4 gap-2">
//       <div className="w-full max-w-lg">
//         {/* Upcoming Rent Hike Card */}
//         <section className="overflow-hidden rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-orange-50 p-4 shadow-sm">
//           <div className="flex items-start justify-between gap-3">
//             <div className="flex items-center gap-3">
//               <div className="rounded-lg bg-rose-100 p-2 text-rose-600">
//                 <CalendarDays size={21} />
//               </div>

//               <div>
//                 <h2 className="text-sm font-bold text-slate-900">
//                   Upcoming Rent Hike Property & Beds
//                 </h2>

//                 <p className="mt-1 text-xs text-slate-500">
//                   Rent hikes in the next 3 months
//                 </p>
//               </div>
//             </div>

//             <span className="rounded-full bg-rose-100 px-2 py-1 text-[10px] font-semibold text-rose-700">
//               3 Months
//             </span>
//           </div>

//           <div className="mt-4 flex items-center justify-between gap-2">
//             <div>
//               <p className="text-3xl font-bold text-rose-800">
//                 {loading ? "..." : upcomingBeds.length}
//               </p>

//               <p className="mt-1 text-xs text-slate-600">Beds to review</p>
//             </div>

//             <button
//               type="button"
//               onClick={() => setShowRentHikeList((prev) => !prev)}
//               className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
//             >
//               {showRentHikeList ? "Hide Details" : "View Details"}

//               <ArrowUpRight
//                 size={15}
//                 className={`transition-transform duration-300 ${
//                   showRentHikeList ? "rotate-90" : ""
//                 }`}
//               />
//             </button>
//           </div>

//           {error && (
//             <div className="mt-3 flex items-center justify-between gap-2 text-xs text-red-600">
//               <span>Failed to load beds.</span>

//               <button
//                 type="button"
//                 onClick={() => refetch()}
//                 className="font-semibold underline"
//               >
//                 Retry
//               </button>
//             </div>
//           )}
//         </section>

//         {/* Rent Hike List */}
//         <div
//           className={`grid transition-all duration-300 ease-in-out ${
//             showRentHikeList
//               ? "grid-rows-[1fr] opacity-100"
//               : "grid-rows-[0fr] opacity-0"
//           }`}
//         >
//           <div className="min-h-0 overflow-hidden">
//             <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
//               {/* Filters */}
//               <div className="grid grid-cols-3 gap-3 sm:grid-cols-3">
//                 {/* Property Code */}
//                 <div className="">
//                   <div className="relative">
//                     <Search
//                       size={16}
//                       className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
//                     />

//                     <input
//                       type="text"
//                       value={propertySearch}
//                       onChange={(e) => setPropertySearch(e.target.value)}
//                       placeholder="Enter property code..."
//                       className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
//                     />

//                     {propertySearch && (
//                       <button
//                         type="button"
//                         onClick={() => setPropertySearch("")}
//                         className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
//                         aria-label="Clear property search"
//                       >
//                         <X size={15} />
//                       </button>
//                     )}
//                   </div>
//                 </div>

//                 {/* From Date */}
//                 <div>
//                   <DatePicker
//                     selected={fromDate}
//                     onChange={(date) => {
//                       setFromDate(date);

//                       if (date && toDate && date > toDate) {
//                         setToDate(null);
//                       }
//                     }}
//                     selectsStart
//                     startDate={fromDate}
//                     endDate={toDate}
//                     maxDate={toDate || undefined}
//                     dateFormat="dd-MM-yyyy"
//                     placeholderText="Select from date"
//                     isClearable
//                     className="w-full rounded-lg border border-slate-100 bg-white px-3 py-2 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
//                     wrapperClassName="w-full"
//                   />
//                 </div>

//                 {/* To Date */}
//                 <div>
//                   <DatePicker
//                     selected={toDate}
//                     onChange={(date) => setToDate(date)}
//                     selectsEnd
//                     startDate={fromDate}
//                     endDate={toDate}
//                     minDate={fromDate || undefined}
//                     dateFormat="dd-MM-yyyy"
//                     placeholderText="Select to date"
//                     isClearable
//                     popperPlacement="left"
//                     className="w-full rounded-lg border border-slate-100 bg-white px-3 py-2 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
//                     wrapperClassName="w-full"
//                   />
//                 </div>

//                 <label className="inline-flex cursor-pointer select-none items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2">
//                   <span className="text-xs font-semibold text-slate-700">
//                     Unique Properties
//                   </span>

//                   <button
//                     type="button"
//                     role="switch"
//                     aria-checked={uniquePropertyOnly}
//                     aria-label="Show unique properties only"
//                     onClick={() => setUniquePropertyOnly((prev) => !prev)}
//                     className={`relative inline-flex h-4 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-rose-300 focus:ring-offset-2 ${
//                       uniquePropertyOnly ? "bg-rose-600" : "bg-slate-300"
//                     }`}
//                   >
//                     <span
//                       className={`pointer-events-none absolute left-0.5 h-3 w-3 rounded-full bg-white shadow-md ring-0 transition-transform duration-200 ${
//                         uniquePropertyOnly ? "translate-x-5" : "translate-x-0"
//                       }`}
//                     />
//                   </button>

//                   <span
//                     className={`text-[10px] font-bold ${
//                       uniquePropertyOnly ? "text-rose-600" : "text-slate-400"
//                     }`}
//                   >

//                   </span>
//                 </label>
//               </div>

//               {/* Result Count + Reset */}
//               <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
//                 {!loading && !error && (
//                   <p className="text-xs text-slate-500">
//                     Showing{" "}
//                     <span className="font-semibold text-slate-800">
//                       {filteredUpcomingBeds.length}
//                     </span>{" "}
//                     of {upcomingBeds.length} beds
//                   </p>
//                 )}

//                 <button
//                   type="button"
//                   onClick={resetFilters}
//                   className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
//                 >
//                   <RotateCcw size={13} />
//                   Reset Filters
//                 </button>
//               </div>

//               {/* Beds List */}
//               <div className="mt-3 max-h-80 space-y-2 overflow-y-auto overscroll-contain pr-1">
//                 {loading ? (
//                   <div className="p-4 text-center text-xs text-slate-500">
//                     Loading beds...
//                   </div>
//                 ) : error ? (
//                   <div className="p-4 text-center text-xs text-red-500">
//                     Failed to load rent hike details.
//                     <button
//                       type="button"
//                       onClick={() => refetch()}
//                       className="ml-2 font-semibold underline"
//                     >
//                       Retry
//                     </button>
//                   </div>
//                 ) : filteredUpcomingBeds.length === 0 ? (
//                   <div className="p-4 text-center text-xs text-slate-500">
//                     No matching rent hike beds found.
//                   </div>
//                 ) : (
//                   filteredUpcomingBeds.map((bed) => (
//                     <div
//                       key={bed._id}
//                       className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center"
//                     >
//                       <div className="min-w-0">
//                         <p className="break-words text-sm font-semibold text-slate-800">
//                           {bed.propertyId?.propertyCode || "Property"}
//                         </p>

//                         <p className="mt-1 text-xs text-slate-600">
//                           Room: {bed.roomNo || "—"} · Bed: {bed.bedNo || "—"}
//                         </p>
//                       </div>

//                       <div>
//                         <p className="text-xs text-slate-500">Hike Date</p>

//                         <p className="mt-1 text-sm font-medium text-slate-700">
//                           {formatDate(bed.upcomingRentHikeDate)}
//                         </p>
//                       </div>

//                       <div>
//                         <p className="text-xs text-slate-500">Hike Amount</p>

//                         <p className="mt-1 text-sm font-bold text-emerald-600">
//                           ₹
//                           {Number(
//                             bed.upcomingRentHikeAmount || 0,
//                           ).toLocaleString("en-IN")}
//                         </p>
//                       </div>
//                     </div>
//                   ))
//                 )}
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>

// {/* Client Documents Dashboard */}
//       <div className="w-full max-w-lg col-span-2">
//         {/* Summary Card */}
//         <section className="overflow-hidden rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4 shadow-sm">
//           <div className="flex items-start justify-between gap-3">
//             <div className="flex items-center gap-3">
//               <div className="rounded-lg bg-blue-100 p-2 text-blue-600">
//                 <Users size={21} />
//               </div>

//               <div>
//                 <h2 className="text-sm font-bold text-slate-900">
//                   Client Documents
//                 </h2>
//                 <p className="mt-1 text-xs text-slate-500">
//                   Client document submission overview
//                 </p>
//               </div>
//             </div>

//             <span className="rounded-full bg-blue-100 px-2 py-1 text-[10px] font-semibold text-blue-700">
//               All Clients
//             </span>
//           </div>

//           {/* Summary */}
//           {/* <div className="mt-4 grid grid-cols-3 gap-2">
//             <div className="rounded-lg border border-blue-100 bg-white p-3">
//               <p className="text-[10px] font-medium text-slate-500">
//                 Total Clients
//               </p>
//               <p className="mt-1 text-xl font-bold text-slate-800">
//                 {isClientDocumentLoading ? "..." : totalClients}
//               </p>
//             </div>

//             <div className="rounded-lg border border-green-100 bg-white p-3">
//               <p className="text-[10px] font-medium text-slate-500">
//                 Completed
//               </p>
//               <p className="mt-1 text-xl font-bold text-green-600">
//                 {isClientDocumentLoading ? "..." : completedClients}
//               </p>
//             </div>

//             <div className="rounded-lg border border-rose-100 bg-white p-3">
//               <p className="text-[10px] font-medium text-slate-500">
//                 Remaining
//               </p>
//               <p className="mt-1 text-xl font-bold text-rose-600">
//                 {isClientDocumentLoading ? "..." : remainingClients}
//               </p>
//             </div>
//           </div> */}

//           {/* Footer */}
//           <div className="mt-4 rounded-lg border border-blue-100 bg-white p-2.5">
//             <div className="flex items-center justify-between">
//               <span className="text-xs font-semibold text-slate-700">
//                 Overall Document Completion
//               </span>
//               {/* <span className="text-sm font-bold text-blue-700">
//                 {isClientDocumentLoading ? "..." : `${completionPercentage}%`}
//               </span> */}
//             </div>

//             <p className="mt-1 text-[10px] text-slate-500">
//               520 out of 720 clients fully completed
//             </p>
//           </div>

//           {/* View Details */}
//           <button
//             type="button"
//             onClick={() => setShowClientDocumentDetails((prev) => !prev)}
//             className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
//           >
//             {showClientDocumentDetails ? "Hide Details" : "View Details"}

//             <ArrowUpRight
//               size={15}
//               className={`transition-transform duration-300 ${
//                 showClientDocumentDetails ? "rotate-90" : ""
//               }`}
//             />
//           </button>
//         </section>

//         {/* Expandable Document Details - Outside Summary Card */}
//         <div
//           className={`grid transition-all duration-300 ease-in-out ${
//             showClientDocumentDetails
//               ? "grid-rows-[1fr] opacity-100"
//               : "grid-rows-[0fr] opacity-0"
//           }`}
//         >
//           <div className="min-h-0 overflow-hidden">
//             <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
//               {/* Details Header */}
//               <div className="flex items-center justify-between border-b border-slate-100 pb-3">
//                 <div>
//                   <h3 className="text-sm font-bold text-slate-800">
//                     All Client Document Details
//                   </h3>
//                   <p className="mt-1 text-xs text-slate-500">
//                     Document-wise submission status
//                   </p>
//                 </div>

//                 <FileText size={20} className="text-blue-600" />
//               </div>

//               {/* Document List */}
//               <div className="mt-3 max-h-96 space-y-3 overflow-y-auto pr-1">
//                 <div>
//                   {/* Expired Agreement Summary */}
//                   <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
//                     <div className="flex items-center justify-between gap-3">
//                       <div className="flex items-center gap-2">
//                         <div className="rounded-lg bg-red-100 p-2 text-red-600">
//                           <Clock size={17} />
//                         </div>

//                         <div>
//                           <p className="text-xs font-semibold text-red-800">
//                             Agreement Expired Cliets
//                           </p>
//                           <p className="text-[10px] text-red-600">
//                             Clients with expired agreement last date
//                           </p>
//                         </div>
//                       </div>

//                       <span className="text-2xl font-bold text-red-600">
//                         {isClientDocumentLoading
//                           ? "..."
//                           : (clientDocumentStats?.expiredClients ?? 0)}
//                       </span>
//                     </div>

//                     <button
//                       type="button"
//                       onClick={() => {
//                      setSelectedClientDocument({
//   name: "Agreement Expired Clients",
//   remaining: expiredClientList.length,
//   remainingClients: expiredClientList,
// });
//                       }}
//                       disabled={
//                         isClientDocumentLoading ||
//                         expiredClientList.length === 0
//                       }
//                       className="mt-3 w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
//                     >
//                       View Agreement Expired Clients
//                     </button>
//                   </div>
//                 </div>
//                 {isClientDocumentLoading ? (
//                   <div className="py-6 text-center text-sm text-slate-500">
//                     Loading client documents...
//                   </div>
//                 ) : isClientDocumentError ? (
//                   <div className="py-6 text-center text-sm text-red-500">
//                     Failed to load client documents.
//                   </div>
//                 ) : clientDocuments.length === 0 ? (
//                   <div className="py-6 text-center text-sm text-slate-500">
//                     No client document statistics available.
//                   </div>
//                 ) : (
//                   clientDocuments.map((doc, index) => {
//                     const submitted = Number(doc.submitted || 0);
//                     const remaining = Number(doc.remaining || 0);
//                     const total = submitted + remaining;
//                     const percentage = total ? (submitted / total) * 100 : 0;

//                     return (
//                       <div
//                         key={doc.name}
//                         onClick={() => setSelectedClientDocument(doc)}
//                         className="cursor-pointer rounded-lg border border-slate-100 p-3 transition hover:border-blue-300 hover:bg-blue-50/30"
//                       >
//                         <div className="flex items-start justify-between gap-2">
//                           <div className="flex items-center gap-2">
//                             <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-50 text-[10px] font-bold text-blue-600">
//                               {index + 1}
//                             </span>

//                             <p className="text-xs font-semibold text-slate-800">
//                               {doc.name}
//                             </p>
//                           </div>

//                           <span className="shrink-0 text-[10px] text-slate-500">
//                             {total} Total
//                           </span>
//                         </div>

//                         <div className="mt-3 flex items-center justify-between gap-2">
//                           <div>
//                             <span className="flex items-center gap-1 text-[10px] font-semibold text-green-600">
//                               <CheckCircle2 size={12} />
//                               {doc.submitted} Submitted
//                             </span>
//                             {/* <span className="flex items-center gap-1 text-[10px] font-semibold text-rose-600">
//                             <Clock size={12} />
//                             {doc.remaining} Remaining
//                           </span> */}
//                           </div>

//                           <div>
//                             {" "}
//                             <button
//                               type="button"
//                               onClick={(e) => {
//                                 e.stopPropagation();
//                                 setSelectedClientDocument(doc);
//                               }}
//                               className="mt-3 w-full rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
//                             >
//                               View {remaining} Remaining Clients
//                             </button>
//                           </div>
//                         </div>

//                         {/* <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-100">
//                           <div
//                             className="h-full rounded-full bg-green-500 transition-all"
//                             style={{ width: `${percentage}%` }}
//                           />
//                         </div> */}

//                         <p className="mt-1 text-right text-[10px] font-medium text-slate-500">
//                           {percentage.toFixed(1)}% Submitted
//                         </p>
//                       </div>
//                     );
//                   })
//                 )}
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>
//       <ClientDocumentRemainingModal
//         isOpen={Boolean(selectedClientDocument)}
//         onClose={() => setSelectedClientDocument(null)}
//         document={selectedClientDocument}
//       />

//     </main>
//   );
// }

// export default OurDashboard;
