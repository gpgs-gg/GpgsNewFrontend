import { useState, useMemo } from "react";
import { useBankDetails, useRentHistoryForBooking } from "./services";
import { IoIosArrowBack } from "react-icons/io";
import { useAuth } from "../../context/authContext";
import { formatDate } from "../../utils/dateFormatter";
import NoDataFound from "../../components/common/NoDataFound";
import Pagination from "../../components/common/Pagination";
import { Check, Copy } from "lucide-react";

const RentHistory = () => {
  const { user } = useAuth();
  // Booking ID
  const bookingId = user?.bookingId; // ya user?.booking?._id (jo bhi tumhare user object me ho)

  const {
    data: apiResponse,
    isLoading,
    isError,
    error,
  } = useRentHistoryForBooking(bookingId);


  const apiData = [...(apiResponse?.data || [])].sort((a, b) => {
    if (a.stayType === "T. Booked" && b.stayType !== "T. Booked") return 1;
    if (a.stayType !== "T. Booked" && b.stayType === "T. Booked") return -1;
    return 0;
  });

  const permanentRent =
    apiData.find((item) => item.stayType === "P. Booked") || null;

  const FnfPermanentRent = apiData || [];
  // Latest Temporary record
  const temporaryRents = apiData.filter(
    (item) => item.stayType === "T. Booked",
  );

  const latestTemporaryRent =
    temporaryRents.length > 0
      ? [...temporaryRents].sort((a, b) => {
        const dateA = new Date(
          a.updatedAt || a.createdAt || a.endDate || a.startDate || 0,
        ).getTime();

        const dateB = new Date(
          b.updatedAt || b.createdAt || b.endDate || b.startDate || 0,
        ).getTime();

        return dateB - dateA;
      })[0]
      : null;

  const currentRent = permanentRent || latestTemporaryRent || {};

  const client = currentRent?.clientId || {};
  const property = currentRent?.propertyId || {};
  const bed = currentRent?.bedId || {};

  // Total due = Permanent Due + Latest Temporary Due
  // Cancelled booking ka due total mein include nahi hoga
  const permanentCurrentDue =
    permanentRent?.clientId?.isBookingCancelled === true
      ? 0
      : Number(permanentRent?.currentDue || 0);

  const temporaryCurrentDue =
    latestTemporaryRent?.clientId?.isBookingCancelled === true
      ? 0
      : Number(latestTemporaryRent?.currentDue || 0);

  const totalCurrentDue = permanentCurrentDue + temporaryCurrentDue;
  const fnfAmount = Number(FnfPermanentRent[0]?.clientId?.fnf?.fnfAmount || 0);

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState({});
  const [resetTrigger, setResetTrigger] = useState(0);
  const rowsPerPage = 10;
  // ✅ filter & search logic
  const filteredData = useMemo(() => {
    return apiData?.filter((item) => {
      const matchesSearch =
        !search ||
        Object.values(item).some((value) =>
          String(value).toLowerCase().includes(search.toLowerCase()),
        );

      return (
        (!filters.propertyCode || item.propertyCode === filters.propertyCode) &&
        (!filters.propertyLocation ||
          item.propertyLocation === filters.propertyLocation) &&
        (!filters.bedCount ||
          String(item.bedCount) === String(filters.bedCount)) &&
        (!filters.status || item.status === filters.status) &&
        matchesSearch
      );
    });
  }, [apiData, filters, search, bookingId]);

  const totalPages = Math.ceil(filteredData.length / rowsPerPage);

  const paginatedData = useMemo(() => {
    return filteredData.slice(
      (currentPage - 1) * rowsPerPage,
      currentPage * rowsPerPage,
    );
  }, [filteredData, currentPage]);

  const handleReset = () => {
    setFilters({});
    setSearch("");
    setCurrentPage(1);

    setResetTrigger((prev) => prev + 1);
  };
  const currentMonth = new Date().toLocaleString("en-US", {
    month: "long",
  });
  const currentYear = new Date().getFullYear();








  const { data: bankResponse, isLoading: bankLoading } = useBankDetails();

  const bankList = bankResponse?.data || [];

  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const clientLocation = property?.propertyLocation?.trim()?.toLowerCase();

  const locationWiseBanks = useMemo(() => {
    if (!clientLocation) return [];

    return bankList.filter(
      (bank) =>
        bank.location?.trim()?.toLowerCase() === clientLocation
    );
  }, [bankList, clientLocation]);

  const [copiedField, setCopiedField] = useState("");

  const handleCopy = async (value, field) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);

      setTimeout(() => {
        setCopiedField("");
      }, 1500);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };


  return (
    <>
      <div className="space-y-5">
        {/* HEADER */}

        <div className="bg-white rounded-xl  border-gray-200  p-3">
          <div className="flex items-center justify-between mb-2  ">
            <div className="flex w-full justify-between items-center"></div>
          </div>

          {bookingId && client && (
            <div className="space-y-5">
              {/* ================= TOP TOTAL DUE ================= */}

              <div
                className={`rounded-2xl border px-5 py-3 shadow-sm ${totalCurrentDue < 0
                  ? "border-green-200 bg-green-50"
                  : totalCurrentDue > 0
                    ? "border-red-200 bg-red-50"
                    : "border-gray-200 bg-gray-50"
                  }`}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p
                      className={`text-sm font-semibold tracking-wide ${totalCurrentDue < 0
                        ? "text-green-700"
                        : totalCurrentDue > 0
                          ? "text-red-600"
                          : "text-gray-700"
                        }`}
                    >
                      {totalCurrentDue < 0
                        ? "Your Excess Amount"
                        : totalCurrentDue > 0
                          ? "Total Amount Due"
                          : "No Outstanding Amount"}
                    </p>

                    <p
                      className={`mt-1 text-2xl font-bold tracking-tight ${totalCurrentDue < 0
                        ? "text-green-600"
                        : totalCurrentDue > 0
                          ? "text-red-600"
                          : "text-gray-800"
                        }`}
                    >
                      ₹{" "}
                      {Math.round(Number(totalCurrentDue || 0)).toLocaleString(
                        "en-IN",
                      )}
                    </p>

                    <p className="mt-1 text-xs text-gray-600">
                      {totalCurrentDue < 0
                        ? "You have an extra balance in your account."
                        : totalCurrentDue > 0
                          ? "Please clear your pending payment."
                          : "Your account is settled."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(true)}
                    className="theme-btn"
                  >
                    ₹ Pay Now
                  </button>
                </div>

              </div>

              {fnfAmount !== 0 && (
                <div
                  className={`rounded-xl border p-4 shadow-sm ${fnfAmount < 0
                    ? "border-red-200 bg-red-50"
                    : "border-emerald-200 bg-emerald-50"
                    }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${fnfAmount < 0
                          ? "bg-red-100 text-red-600"
                          : "bg-emerald-100 text-emerald-600"
                          }`}
                      >
                        <span className="text-xl font-bold">
                          {fnfAmount < 0 ? "↑" : "↓"}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-gray-500">
                          Full & Final Settlement (F&F)
                        </p>

                        <p
                          className={`mt-1 text-sm font-semibold ${fnfAmount < 0 ? "text-red-700" : "text-emerald-700"
                            }`}
                        >
                          {fnfAmount < 0
                            ? `Amount Receivable from ${FnfPermanentRent[0]?.clientId?.fullName}`
                            : `Amount Payable to ${FnfPermanentRent[0]?.clientId?.fullName}`}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {fnfAmount < 0
                            ? "Client needs to pay Gopal's Paying Guest Services"
                            : "Gopal's Paying Guest Services needs to pay the client"}
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
                        Settlement Amount
                      </p>

                      <p
                        className={`mt-1 text-2xl font-bold tracking-tight ${fnfAmount < 0 ? "text-red-700" : "text-emerald-700"
                          }`}
                      >
                        ₹ {Math.abs(fnfAmount).toLocaleString("en-IN")}
                      </p>

                      <span
                        className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${fnfAmount < 0
                          ? "bg-red-100 text-red-700"
                          : "bg-emerald-100 text-emerald-700"
                          }`}
                      >
                        {fnfAmount < 0 ? "Receivable" : "Payable"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= MAIN CONTENT ================= */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-1">
                {/* ================= LEFT - CLIENT DETAILS ================= */}

                {/* ================= RIGHT - PAYMENT DETAILS ================= */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="mb-2 border-b flex gap-10  items-center border-gray-100 pb-3">
                    <div>
                      <h3 className="text-base font-semibold text-gray-900">
                        Payment Summary Till - {currentRent.monthName} {currentRent.year}
                      </h3>
                    </div>

                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {/* Rent */}
                    {/* <div className="rounded-xl bg-gray-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        {totalCurrentDue < 0
                          ? "This is Your Excess Amount"
                          : "Payable Amount"}
                      </p>

                      <p
                        className={`mt-1 text-lg font-bold ${
                          totalCurrentDue < 0
                            ? "text-green-600"
                            : "text-red-500"
                        }`}
                      >
                        ₹{Math.abs(totalCurrentDue).toLocaleString("en-IN")}
                      </p>
                    </div> */}
                    {/* Total Received */}

                    <div className="rounded-xl bg-green-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-green-600">
                        Total Received
                      </p>
                      <p className="mt-1 text-lg font-bold text-green-600">
                        ₹
                        {Math.round(
                          Number(currentRent.totalReceived || 0),
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="rounded-xl bg-gray-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        Rent Amount
                      </p>
                      <p className="mt-1 text-lg font-bold text-gray-900">
                        ₹
                        {Math.round(
                          Number(currentRent.rentAmt || 0),
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {/* EB */}
                    <div className="rounded-xl bg-orange-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-orange-600">
                        EB Amount
                      </p>
                      <p className="mt-1 text-lg font-bold text-orange-600">
                        ₹
                        {Math.round(
                          Number(currentRent.ebAmt || 0),
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {/* Parking */}
                    <div className="rounded-xl bg-gray-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        Parking Charges
                      </p>
                      <p className="mt-1 text-lg font-bold text-gray-900">
                        ₹
                        {Math.round(
                          Number(currentRent.parkingCharges || 0),
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {/* Previous Due */}
                    <div className="rounded-xl bg-yellow-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-yellow-700">
                        Previous Due
                      </p>
                      <p className="mt-1 text-lg font-bold text-yellow-700">
                        ₹
                        {Math.round(
                          Number(currentRent.previousDue || 0),
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {/* Adjustment */}
                    <div className="rounded-xl bg-gray-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        Adjusted Amount
                      </p>
                      <p className="mt-1 text-lg font-bold text-gray-900">
                        ₹
                        {Math.round(
                          Number(currentRent.adjAmt || 0),
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {/* Processing */}
                    <div className="rounded-xl bg-gray-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        Processing Fee
                      </p>
                      <p className="mt-1 text-lg font-bold text-gray-900">
                        ₹
                        {Math.round(
                          Number(currentRent.processingFees || 0),
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {/* Deposit */}
                    <div className="rounded-xl bg-gray-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        Deposit
                      </p>
                      <p className="mt-1 text-lg font-bold text-gray-900">
                        {currentRent.depositAmount || 0}
                      </p>
                    </div>

                    <div className="rounded-xl bg-gray-50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        Current Month Rent Days
                      </p>
                      <p className="mt-1 text-lg font-bold text-gray-900">
                        {currentRent.daysCount || 0}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* TABLE */}
        {/* WRAPPER */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75dvh] sm:h-[75vh]">
          {/* SEARCH */}
          <div className="px-3 py-2 border-b border-gray-400 flex flex-col sm:flex-row sm:justify-between gap-2 sm:gap-3">
            <div className="relative w-full sm:w-80">
              <input
                className="border px-3 py-2 pr-10 rounded-lg w-full text-sm sm:text-base"
                placeholder="Search"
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
          </div>

          {/* CONTENT */}
          <div className="flex-1 min-h-0 overflow-auto">
            {paginatedData.length === 0 ? (
              <div className="flex items-center justify-center h-full p-6">
                <NoDataFound
                  title="No Rent History Found"
                  description="No rent history available for this client."
                />
              </div>
            ) : (
              <>
                {/* ===================== MOBILE CARDS (sm se chhota) ===================== */}
                <div className="sm:hidden p-3 space-y-3">
                  {paginatedData.map((item) => {
                    const isCurrent =
                      item.monthName === currentMonth &&
                      item.year === currentYear &&
                      item.paymentStatus !== "Shifted";

                    return (
                      <div
                        key={item._id}
                        className={`rounded-lg border p-3 shadow-sm ${isCurrent
                          ? "bg-green-50 border-green-200"
                          : "bg-white border-gray-200"
                          }`}
                      >
                        {/* Header: Property + Pay Status */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-bold text-gray-800 text-sm">
                            {item.propertyId?.propertyCode || "-"}
                          </span>
                          <span
                            className={`px-2 py-1 text-xs rounded-full font-semibold
                      ${item.paymentStatus === "Paid"
                                ? "bg-green-100 text-green-700"
                                : item.paymentStatus === "Partial"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : item.paymentStatus === "Shifted"
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-red-100 text-red-700"
                              }`}
                          >
                            {item.paymentStatus}
                          </span>
                        </div>

                        {/* Stay + Month/Year */}
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <span
                            className={`px-2 py-1 text-xs rounded-full font-semibold ${item.stayType === "T. Booked"
                              ? "bg-orange-100 text-orange-700"
                              : item.stayType === "P. Booked"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-700"
                              }`}
                          >
                            {item.stayType === "T. Booked"
                              ? "Temporary"
                              : item.stayType === "P. Booked"
                                ? "Permanent"
                                : item.stayType || "-"}
                          </span>
                          <span className="text-xs text-gray-600 font-medium">
                            {item.monthName} {item.year}
                          </span>
                        </div>

                        {/* Key amounts */}
                        <div className="grid grid-cols-2 gap-2 mb-3">
                          <div className="bg-gray-50 rounded-md p-2">
                            <div className="text-[10px] text-gray-500 uppercase">
                              Current Due
                            </div>
                            <div
                              className={`text-sm font-bold ${item.currentDue > 0
                                ? "text-red-600"
                                : item.currentDue < 0
                                  ? "text-green-600"
                                  : "text-gray-700"
                                }`}
                            >
                              ₹
                              {Math.round(
                                Number(item.currentDue),
                              ).toLocaleString("en-IN")}
                            </div>
                          </div>
                          <div className="bg-gray-50 rounded-md p-2">
                            <div className="text-[10px] text-gray-500 uppercase">
                              Total Received
                            </div>
                            <div className="text-sm font-bold text-green-600">
                              ₹
                              {Math.round(
                                Number(item.totalReceived || 0),
                              ).toLocaleString("en-IN")}
                            </div>
                          </div>
                          <div className="bg-gray-50 rounded-md p-2">
                            <div className="text-[10px] text-gray-500 uppercase">
                              Receivable
                            </div>
                            <div className="text-sm font-semibold">
                              ₹
                              {Math.round(item.totalReceivable).toLocaleString(
                                "en-IN",
                              )}
                            </div>
                          </div>
                          <div className="bg-gray-50 rounded-md p-2">
                            <div className="text-[10px] text-gray-500 uppercase">
                              Rent Amount
                            </div>
                            <div className="text-sm font-semibold">
                              ₹{item.rentAmt}
                            </div>
                          </div>
                        </div>

                        {/* Expandable details */}
                        <details className="group">
                          <summary className="cursor-pointer text-xs font-semibold text-blue-600 select-none">
                            View full details
                          </summary>

                          <div className="mt-3 grid grid-cols-2 gap-y-2 gap-x-3 text-xs">
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Days Count</span>
                              <span className="font-semibold">
                                {item.daysCount}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">EB Amount</span>
                              <span className="font-semibold">
                                ₹{item.ebAmt}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Adj. EB</span>
                              <span className="font-semibold">
                                ₹{item.adjEB}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">
                                Previous Due
                              </span>
                              <span className="font-semibold">
                                ₹
                                {Math.round(item.previousDue).toLocaleString(
                                  "en-IN",
                                )}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Parking</span>
                              <span className="font-semibold">
                                ₹{item.parkingCharges}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Deposit</span>
                              <span className="font-semibold">
                                ₹{item.depositAmount}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">
                                Processing Fee
                              </span>
                              <span className="font-semibold">
                                ₹{item.processingFees}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Adj. Amount</span>
                              <span className="font-semibold">
                                ₹{item.adjAmt}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Flat EB</span>
                              <span className="font-semibold">
                                ₹{item.flatEB}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">
                                Monthly Rent
                              </span>
                              <span className="font-semibold">
                                ₹{item.monthlyRent}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Start Date</span>
                              <span className="font-semibold">
                                {item.startDate
                                  ? formatDate(item.startDate)
                                  : "-"}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Last Date</span>
                              <span className="font-semibold">
                                {item.endDate ? formatDate(item.endDate) : "-"}
                              </span>
                            </div>
                          </div>

                          {/* Comments */}
                          <div className="mt-3 pt-3 border-t border-gray-100">
                            <div className="text-[10px] text-gray-500 uppercase mb-1">
                              Payment Comments
                            </div>
                            {item?.paymentComments?.length > 0 ? (
                              <div className="space-y-2 max-h-40 overflow-y-auto">
                                {[...item.paymentComments]
                                  .reverse()
                                  .map((comment, index) => {
                                    const date = comment?.date
                                      ? new Date(comment.date)
                                      : null;
                                    const formattedDate =
                                      date && !isNaN(date.getTime())
                                        ? date.toLocaleDateString("en-GB", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        })
                                        : "";
                                    const formattedTime =
                                      date && !isNaN(date.getTime())
                                        ? date.toLocaleTimeString("en-US", {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                          hour12: true,
                                        })
                                        : "";

                                    return (
                                      <div
                                        key={comment?._id || index}
                                        className="text-xs text-gray-700 leading-relaxed whitespace-normal break-words"
                                      >
                                        <span className="font-semibold text-gray-800">
                                          [{formattedDate} {formattedTime}]
                                        </span>{" "}
                                        {comment?.comment}
                                      </div>
                                    );
                                  })}
                              </div>
                            ) : (
                              <span className="text-gray-400 text-xs">
                                No comment
                              </span>
                            )}
                          </div>

                          {/* Remarks */}
                          {item.remarks && (
                            <div className="mt-3 pt-3 border-t border-gray-100">
                              <div className="text-[10px] text-gray-500 uppercase mb-1">
                                Remarks
                              </div>
                              <div className="text-xs text-gray-700 break-words">
                                {item.remarks}
                              </div>
                            </div>
                          )}
                        </details>
                      </div>
                    );
                  })}
                </div>

                {/* ===================== DESKTOP TABLE (sm aur upar) ===================== */}
                <div className="hidden sm:block h-full overflow-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-gray-100 whitespace-nowrap z-10">
                      <tr>
                        <th className="p-3 text-center">Property</th>
                        <th className="p-3 text-center">Stay</th>
                        <th className="p-3 text-center">Pay Status</th>
                        <th className="p-3 text-center">Month</th>
                        <th className="p-3 text-center">Year</th>
                        <th className="p-3 text-center">Current Due</th>
                        <th className="p-3 text-center">Total Received</th>
                        <th className="p-3 text-center">Total Receivable</th>
                        <th className="p-3 text-center">Rent Amount</th>
                        <th className="p-3 text-center">Days Count</th>
                        <th className="p-3 text-center">EB Amount</th>
                        <th className="p-3 text-center">Adj. EB</th>
                        <th className="p-3 text-center">Previous Due</th>
                        <th className="p-3 text-center">Parking Charges</th>
                        <th className="p-3 text-center">Deposit</th>
                        <th className="p-3 text-center">Processing Fee</th>
                        <th className="p-3 text-center">Adj. Amount</th>
                        <th className="p-3 text-center">Flat EB</th>
                        <th className="p-3 text-center">Monthly Rent</th>
                        <th className="p-3 text-center">Rent Start Date</th>
                        <th className="p-3 text-center">Rent Last Date</th>
                        <th className="p-3 text-center">Payment Comments</th>
                        <th className="p-3 text-center">Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedData.map((item) => (
                        <tr
                          key={item._id}
                          className={`border-t border-gray-200 whitespace-nowrap text-center
                    ${item.monthName === currentMonth &&
                              item.year === currentYear &&
                              item.paymentStatus !== "Shifted"
                              ? "bg-green-100 hover:bg-green-100"
                              : "hover:bg-gray-50"
                            }`}
                        >
                          <td className="p-3 font-bold">
                            {item.propertyId?.propertyCode}
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-3 py-1 text-xs rounded-full font-semibold ${item?.clientId?.isBookingCancelled === true ||
                                item?.clientId?.isBookingCancelled === "true"
                                ? "bg-red-100 text-red-700"
                                : item.stayType === "T. Booked"
                                  ? "bg-orange-100 text-orange-700"
                                  : item.stayType === "P. Booked"
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-gray-100 text-gray-700"
                                }`}
                            >
                              {item?.clientId?.isBookingCancelled === true ||
                                item?.clientId?.isBookingCancelled === "true"
                                ? "Cancelled"
                                : item.stayType === "T. Booked"
                                  ? "Temporary"
                                  : item.stayType === "P. Booked"
                                    ? "Permanent"
                                    : item.stayType || "-"}
                            </span>
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-3 py-1 text-sm rounded-full font-semibold
                        ${item.paymentStatus === "Paid"
                                  ? "bg-green-100 text-green-700"
                                  : item.paymentStatus === "Partial"
                                    ? "bg-yellow-100 text-yellow-700"
                                    : item.paymentStatus === "Shifted"
                                      ? "bg-blue-100 text-blue-700"
                                      : "bg-red-100 text-red-700"
                                }`}
                            >
                              {item.paymentStatus}
                            </span>
                          </td>
                          <td className="p-3 font-bold">{item.monthName}</td>
                          <td className="p-3">{item.year}</td>
                          <td
                            className={`p-3 font-semibold ${item.currentDue > 0
                              ? "text-red-600"
                              : item.currentDue < 0
                                ? "text-green-600"
                                : "text-gray-700"
                              }`}
                          >
                            ₹
                            {Math.round(item.currentDue).toLocaleString(
                              "en-IN",
                            )}
                          </td>
                          <td className="p-3 text-green-600">
                            <div className="relative group inline-block">
                              <span className="font-semibold cursor-pointer">
                                ₹
                                {Math.round(item.totalReceived).toLocaleString(
                                  "en-IN",
                                )}
                              </span>
                              {item.totalReceivedHistory?.length > 0 && (
                                <div className="absolute right-0 top-full mt-2 hidden group-hover:block z-[100] w-max">
                                  <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-4 py-3">
                                    <div className="text-xs text-gray-500 mb-1">
                                      Payment Breakdown
                                    </div>
                                    <div className="text-sm font-semibold text-green-600 whitespace-nowrap">
                                      {item.totalReceivedHistory
                                        .map((payment) =>
                                          Number(
                                            payment.amount || 0,
                                          ).toLocaleString("en-IN"),
                                        )
                                        .join(" + ")}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="p-3 font-semibold">
                            ₹
                            {Math.round(item.totalReceivable).toLocaleString(
                              "en-IN",
                            )}
                          </td>
                          <td className="p-3">₹{item.rentAmt}</td>
                          <td className="p-3">{item.daysCount}</td>
                          <td className="p-3">₹{item.ebAmt}</td>
                          <td className="p-3">₹{item.adjEB}</td>
                          <td className="p-3">
                            {" "}
                            ₹
                            {Math.round(item.previousDue).toLocaleString(
                              "en-IN",
                            )}
                          </td>
                          <td className="p-3">₹{item.parkingCharges}</td>
                          <td className="p-3">₹{item.depositAmount}</td>
                          <td className="p-3">₹{item.processingFees}</td>
                          <td className="p-3">₹{item.adjAmt}</td>
                          <td className="p-3">₹{item.flatEB}</td>
                          <td className="p-3">₹{item.monthlyRent}</td>

                          <td className="p-3">
                            {item.startDate ? formatDate(item.startDate) : "-"}
                          </td>
                          <td className="p-3">
                            {item.endDate ? formatDate(item.endDate) : "-"}
                          </td>

                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div className="relative group flex-1 min-w-0">
                                {item?.paymentComments?.length > 0 ? (
                                  <>
                                    <div className="text-sm text-gray-700 cursor-pointer">
                                      {(() => {
                                        const latestComment =
                                          item.paymentComments[
                                          item.paymentComments.length - 1
                                          ];
                                        const date = latestComment?.date
                                          ? new Date(latestComment.date)
                                          : null;
                                        const formattedDate =
                                          date && !isNaN(date.getTime())
                                            ? date.toLocaleDateString("en-GB", {
                                              day: "2-digit",
                                              month: "short",
                                              year: "numeric",
                                            })
                                            : "";
                                        const formattedTime =
                                          date && !isNaN(date.getTime())
                                            ? date.toLocaleTimeString("en-US", {
                                              hour: "2-digit",
                                              minute: "2-digit",
                                              hour12: true,
                                            })
                                            : "";
                                        const text =
                                          latestComment?.comment || "";
                                        const words = text.trim().split(/\s+/);
                                        return (
                                          <>
                                            <span className="font-semibold text-gray-700">
                                              [{formattedDate} {formattedTime}]
                                            </span>{" "}
                                            {words.slice(0, 2).join(" ")}
                                            {words.length > 2 ? "..." : ""}
                                          </>
                                        );
                                      })()}
                                    </div>
                                    <div className="hidden group-hover:block absolute right-full top-0 w-[420px] max-h-[300px] overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-xl z-[9999] p-3 text-left">
                                      <div className="space-y-3 text-left">
                                        {[...item.paymentComments]
                                          .reverse()
                                          .map((comment, index) => {
                                            const date = comment?.date
                                              ? new Date(comment.date)
                                              : null;
                                            const formattedDate =
                                              date && !isNaN(date.getTime())
                                                ? date.toLocaleDateString(
                                                  "en-GB",
                                                  {
                                                    day: "2-digit",
                                                    month: "short",
                                                    year: "numeric",
                                                  },
                                                )
                                                : "";
                                            const formattedTime =
                                              date && !isNaN(date.getTime())
                                                ? date.toLocaleTimeString(
                                                  "en-US",
                                                  {
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                    hour12: true,
                                                  },
                                                )
                                                : "";
                                            return (
                                              <div
                                                key={comment?._id || index}
                                                className="w-full text-left text-sm text-gray-700 leading-relaxed whitespace-normal break-words"
                                              >
                                                <span className="font-semibold text-gray-800">
                                                  [{formattedDate}{" "}
                                                  {formattedTime}]
                                                </span>{" "}
                                                {comment?.comment}
                                              </div>
                                            );
                                          })}
                                      </div>
                                    </div>
                                  </>
                                ) : (
                                  <span className="text-gray-400 text-sm">
                                    No comment
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="p-3">{item.remarks || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* PAGINATION */}
          <div className="border-t p-3 flex flex-col sm:flex-row gap-3 sm:gap-0 sm:justify-between sm:items-center">
            <span className="text-xs sm:text-sm text-gray-500 text-center sm:text-left">
              Showing {(currentPage - 1) * rowsPerPage + 1} -{" "}
              {Math.min(currentPage * rowsPerPage, filteredData.length)} of{" "}
              {filteredData.length}
            </span>
            <div className="flex justify-center sm:justify-end overflow-x-auto">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        </div>
      </div>

      {showPaymentModal && (
        <div
          className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-3 sm:p-4"
          onClick={() => setShowPaymentModal(false)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-2xl shadow-xl max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-2 sm:p-5 border-b">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Make Payment
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 text-xl"
              >
                ×
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 overflow-y-auto">
              {bankLoading ? (
                <div className="text-center py-10 text-gray-500">
                  Loading bank details...
                </div>
              ) : locationWiseBanks.length > 0 ? (
                <div className="space-y-4">

                  {/* Payment Instructions */}
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <p className="text-xl font-semibold text-amber-800">
                            ⚠️ Payment Instructions 
                    </p>

                    <p className="text-md font-bold text-gray-700 mt-2 leading-relaxed">
                      Please try to make payment through bank transfer instead of UPI
                      to avoid additional MDR charges.
                    </p>


                  </div>

                  {locationWiseBanks.map((bank) => (
                    <div
                      key={bank._id}
                      className="border border-gray-200 rounded-xl p-4 space-y-3"
                    >
                      {/* Bank Name */}
                      <div>
                        <h3 className="font-bold text-gray-900">
                          {bank.bankName}
                        </h3>
                      </div>

                      <div className="border-t border-gray-100 pt-3 space-y-3">

                        {/* Account Holder */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-gray-500">
                              Account Holder
                            </p>
                            <p className="text-sm font-medium text-gray-800 break-all">
                              {bank.accountHolderName || "-"}
                            </p>
                          </div>

                          {bank.accountHolderName && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(bank.accountHolderName, `${bank._id}-holder`)
                              }
                              className="shrink-0 p-2 rounded-lg hover:bg-blue-50"
                              title="Copy Account Holder"
                            >
                              {copiedField === `${bank._id}-holder` ? (
                                <Check size={18} className="text-green-600" />
                              ) : (
                                <Copy size={18} className="text-blue-600" />
                              )}
                            </button>
                          )}
                        </div>

                        {/* Account Number */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-gray-500">
                              Account Number
                            </p>
                            <p className="text-sm font-semibold text-gray-800 break-all">
                              {bank.accountNumber || "-"}
                            </p>
                          </div>

                          {bank.accountNumber && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(bank.accountNumber, `${bank._id}-account`)
                              }
                              className="shrink-0 p-2 rounded-lg hover:bg-blue-50"
                              title="Copy Account Number"
                            >
                              {copiedField === `${bank._id}-account` ? (
                                <Check size={18} className="text-green-600" />
                              ) : (
                                <Copy size={18} className="text-blue-600" />
                              )}
                            </button>
                          )}
                        </div>

                        {/* IFSC */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-gray-500">
                              IFSC Code
                            </p>
                            <p className="text-sm font-medium text-gray-800">
                              {bank.ifscCode || "-"}
                            </p>
                          </div>

                          {bank.ifscCode && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(bank.ifscCode, `${bank._id}-ifsc`)
                              }
                              className="shrink-0 p-2 rounded-lg hover:bg-blue-50"
                              title="Copy IFSC"
                            >
                              {copiedField === `${bank._id}-ifsc` ? (
                                <Check size={18} className="text-green-600" />
                              ) : (
                                <Copy size={18} className="text-blue-600" />
                              )}
                            </button>
                          )}
                        </div>

                        {/* Branch */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-gray-500">
                              Branch
                            </p>
                            <p className="text-sm font-medium text-gray-800 break-all">
                              {bank.branchName || "-"}
                            </p>
                          </div>


                        </div>

                        {/* UPI */}
                        {bank.upiId && (
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs text-gray-500">
                                UPI ID
                              </p>
                              <p className="text-sm font-semibold text-gray-800 break-all">
                                {bank.upiId}
                              </p>
                            </div>


                          </div>
                        )}

                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10">
                  <p className="text-4xl mb-3">🏦</p>
                  <h3 className="font-semibold text-gray-800">
                    Bank Details Not Available
                  </h3>
                  <p className="text-sm text-gray-500 mt-2">
                    No bank account is available for your location
                    {property?.location
                      ? ` (${property.location})`
                      : ""}.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t p-4">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* <RentLadgerFiilter
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        apiData={apiData}
        onApply={(data) => setFilters(data)}
        handleReset={handleReset}
        resetTrigger={resetTrigger}
      /> */}
    </>
  );
};

export default RentHistory;
