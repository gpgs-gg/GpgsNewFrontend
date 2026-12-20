// Note : Paymentvierfication : => ke liye :  loginEnable :  Key use Kiya h 
import React, { useState, useMemo, useEffect } from "react";
import { Eye, Pencil, Filter, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import Pagination from "../common/Pagination";
import NoDataFound from "../common/NoDataFound";
import {
  useCancelNewBooking,
  useClientFromNewBooking,
  useDeleteNewBookingData,
  useNewBooking,
  useToggleClientLogin,
  useUpdateNewBooking,
  useUpdateNewBookingForBooked,
} from "./services";
import { MoreVertical } from "lucide-react";
import { formatDate } from "../../utils/dateFormatter";
import { toast } from "react-toastify";
import ConfirmModal from "../common/ConfirmModal";
import TableSkeleton from "../../components/common/TableSkelton";
import NewBookingFilter from "./NewBookingFilter";
import useDebounce from "../hooks/useDebounce";
import { FaEllipsisV } from "react-icons/fa";
import { RiTelegram2Line } from "react-icons/ri";
import PaymentVerificationModal from "./PaymentVerificationModal";
import { useForm } from "react-hook-form";
import image from "../../assets/icons8-verified-account (1).gif";
import usePersistedFilters from "../hooks/usePersistedFilters";
import { useAuthorization } from "../../context/AuthorizationContext";
import { useAuth } from "../../context/authContext";
import NewBookingMobileCard from "./NewBookingMobileCard";
import Swal from "sweetalert2";
const NewBookingTable = () => {
  const [search, setSearch] = useState("");
  const [todayBookings, setTodayBookings] = useState(() => {
    return localStorage.getItem("new_booking_today") === "true";
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const DEFAULT_NEW_BOOKING_FILTERS = {
    teamCode: "",
    fullName: "",
    callingNo: "",
    whatsappNo: "",
    status: "",
    bookingType: "",
    sharingType: [],
    propertyId: "",
    propertyCode: "",
    propertyLocation: [],
    roomNo: "",
    bedNo: "",

    temporaryPropertyId: "",
    temporaryBedNo: "",

    clientDojFrom: "",
    clientDojTo: "",
    temporaryClientDojFrom: "",
    temporaryClientDojTo: "",

    monthlyRentMin: "",
    monthlyRentMax: "",
    depositAmountMin: "",
    depositAmountMax: "",
    processingFeesMin: "",
    processingFeesMax: "",
    totalAmountMin: "",
    totalAmountMax: "",
    bookingAmountMin: "",
    bookingAmountMax: "",
    balanceAmountMin: "",
    balanceAmountMax: "",
    bookingCreatedFrom: "",
    bookingCreatedTo: "",
  };

  const { filters, setFilters, removeFilter, resetFilters } =
    usePersistedFilters("new_booking_filters", DEFAULT_NEW_BOOKING_FILTERS);

  const [currentPage, setCurrentPage] = useState(() => {
    const savedPage = localStorage.getItem("new_booking_page");

    return savedPage ? Number(savedPage) : 1;
  });
  useEffect(() => {
    localStorage.setItem("new_booking_page", String(currentPage));
  }, [currentPage]);
  useEffect(() => {
    localStorage.setItem("new_booking_today", String(todayBookings));
  }, [todayBookings]);
  const filterLabels = useMemo(() => {
    const labels = [];

    if (filters.fullName) {
      labels.push({
        key: "fullName",
        title: "Client Name",
        value: filters.fullName,
      });
    }
    if (filters.bookingCreatedFrom) {
      labels.push({
        key: "bookingCreatedFrom",
        title: "Created From",
        value: filters.bookingCreatedFrom,
      });
    }
    if (filters.paymentStatus) {
      labels.push({
        key: "paymentStatus",
        title: "Payment Status",
        value: filters.paymentStatus,
      });
    }
    if (filters.bookingCreatedTo) {
      labels.push({
        key: "bookingCreatedTo",
        title: "Created To",
        value: filters.bookingCreatedTo,
      });
    }

    if (filters.callingNo) {
      labels.push({
        key: "callingNo",
        title: "Calling No",
        value: filters.callingNo,
      });
    }

    if (filters.whatsappNo) {
      labels.push({
        key: "whatsappNo",
        title: "WhatsApp No",
        value: filters.whatsappNo,
      });
    }

    if (filters.status) {
      labels.push({
        key: "status",
        title: "Status",
        value: filters.status,
      });
    }

    if (filters.bookingType) {
      labels.push({
        key: "bookingType",
        title: "Booking Type",
        value: filters.bookingType,
      });
    }

    if (filters.sharingType?.length) {
      labels.push({
        key: "sharingType",
        title: "Sharing Type",
        value: filters.sharingType.join(", "),
      });
    }
    if (filters.teamCode) {
      labels.push({
        key: "teamCode",
        title: "Team Code",
        value: filters.teamCode,
      });
    }

    if (filters.propertyId) {
      labels.push({
        key: "propertyId",
        title: "Property",
        value: filters.propertyCode || filters.propertyId,
      });
    }

 if (filters.propertyLocation?.length) {
      labels.push({
        key: "propertyLocation",
        title: "Location",
        value: filters.propertyLocation.join(", "),
      });
    }

    if (filters.roomNo) {
      labels.push({
        key: "roomNo",
        title: "Room No",
        value: filters.roomNo,
      });
    }

    if (filters.bedNo) {
      labels.push({
        key: "bedNo",
        title: "Bed No",
        value: filters.bedNo,
      });
    }

    if (filters.temporaryPropertyId) {
      labels.push({
        key: "temporaryPropertyId",
        title: "Temp Property",
        value: filters.temporaryPropertyCode || filters.temporaryPropertyId,
      });
    }

    if (filters.temporaryBedNo) {
      labels.push({
        key: "temporaryBedNo",
        title: "Temp Bed No",
        value: filters.temporaryBedNo,
      });
    }

    if (filters.clientDojFrom) {
      labels.push({
        key: "clientDojFrom",
        title: "DOJ From",
        value: filters.clientDojFrom,
      });
    }

    if (filters.clientDojTo) {
      labels.push({
        key: "clientDojTo",
        title: "DOJ To",
        value: filters.clientDojTo,
      });
    }

    if (filters.temporaryClientDojFrom) {
      labels.push({
        key: "temporaryClientDojFrom",
        title: "Temp DOJ From",
        value: filters.temporaryClientDojFrom,
      });
    }

    if (filters.temporaryClientDojTo) {
      labels.push({
        key: "temporaryClientDojTo",
        title: "Temp DOJ To",
        value: filters.temporaryClientDojTo,
      });
    }

    const amountFilters = [
      ["monthlyRentMin", "Rent ≥"],
      ["monthlyRentMax", "Rent ≤"],
      ["depositAmountMin", "Deposit ≥"],
      ["depositAmountMax", "Deposit ≤"],
      ["processingFeesMin", "Proc. Fee ≥"],
      ["processingFeesMax", "Proc. Fee ≤"],
      ["totalAmountMin", "Total Amt ≥"],
      ["totalAmountMax", "Total Amt ≤"],
      ["bookingAmountMin", "Booking Amt ≥"],
      ["bookingAmountMax", "Booking Amt ≤"],
      ["balanceAmountMin", "Balance Amt ≥"],
      ["balanceAmountMax", "Balance Amt ≤"],
    ];

    amountFilters.forEach(([key, title]) => {
      if (filters[key]) {
        labels.push({
          key,
          title,
          value: `₹${filters[key]}`,
        });
      }
    });

    return labels;
  }, [filters]);


 const hasActiveFilters = useMemo(() => {
    const hasFilters = Object.values(filters).some((value) => {
      if (Array.isArray(value)) {
        return value.length > 0;
      }

      return value !== "" && value !== null && value !== undefined;
    });

    return hasFilters || todayBookings;
  }, [filters, todayBookings]);



  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const debouncedSearch = useDebounce(search, 500);
  const { canAdd, canEdit, canDelete, canSingleView } = useAuthorization();

  const canAddBooking = canAdd("new_booking");
  const canEditBooking = canEdit("new_booking");
  const canDeleteBooking = canDelete("new_booking");
  const canViewBooking = canSingleView("new_booking");

  const showActions = canViewBooking || canEditBooking || canDeleteBooking;
  const [resetTrigger, setResetTrigger] = useState(0);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const rowsPerPage = 20;
  const { user } = useAuth();
  const apiFilters = useMemo(() => {
    const { propertyCode, temporaryPropertyCode, ...rest } = filters;

    return {
      ...rest,
      todayBookings,
    };
  }, [filters, todayBookings]);

  const { data: newBooking, isLoading } = useNewBooking({
    page: currentPage,
    limit: rowsPerPage,
    search: debouncedSearch,
    ...apiFilters,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm();

  // const onSubmit = (data) => {
  //   createClientFromBooking(
  //     {
  //       bookingId: selectedBooking._id,
  //       ...data,
  //     },
  //     {
  //       onSuccess: (response) => {
  //         toast.success(
  //           response?.message || "Client created successfully!"
  //         );

  //         reset();
  //         setShowPaymentModal(false);
  //       },

  //       onError: (error) => {
  //         toast.error(
  //           error?.response?.data?.message ||
  //           "Failed to create client. Please try again."
  //         );
  //       },
  //     }
  //   );
  // };

  const onSubmit = (data) => {
    createClientFromBooking(
      {
        bookingId: selectedBooking._id,
        narration: `${user?.name} - Amount: ₹${data.paymentAmount || 0} - Narration: ${data.narration || ""}${data.remarks ? ` - Remarks: ${data.remarks}` : ""
          }`,
        paymentAmount: data.paymentAmount,
        remarks: data.remarks,

        // User ne jo Paid Amount dala hai wahi jayega
        paidAmount: Number(data.paymentAmount || 0),
      },
      {
        onSuccess: (response) => {
          toast.success(response?.message || "Client created successfully!");

          reset();
          setShowPaymentModal(false);
          setSelectedBooking(null);
        },

        onError: (error) => {
          toast.error(
            error?.response?.data?.message || "Failed to create client",
          );
        },
      },
    );
  };

  const { mutate: toggleClientLogin, isPendingToggleClientLogin } =
    useToggleClientLogin();
  const { mutate: updateNewBookingForBooked, isPending } =
    useUpdateNewBookingForBooked();
  const { mutate: deleteNewBooking, isPending: isLoadingDelete } =
    useDeleteNewBookingData();
  const { mutate: createClientFromBooking, isPending: isCreateClientLoading } =
    useClientFromNewBooking();
  const { mutate: cancelBooking, isPending: isCancelBookingLoading } =
    useCancelNewBooking();

  // Safely get bookings data
  // Safely get bookings data
  const bookings = newBooking?.data || [];
  const totalPages = newBooking?.totalPages || 1;
  const totalRecords = newBooking?.total || 0;
  // Filter logic - fixed to include all fields properly

  useEffect(() => {
    const handleOutsideClick = () => {
      setOpenMenuId(null);
    };

    document.addEventListener("click", handleOutsideClick);

    return () => {
      document.removeEventListener("click", handleOutsideClick);
    };
  }, []);

  const handleReset = () => {
    // Clear persisted filters
    resetFilters();

    // Clear search
    setSearch("");

    // Clear filter chips
    // Reset pagination
    setTodayBookings(false);
    // Clear filter chips
    // Reset pagination
    setCurrentPage(1);

    // Tell filter drawer to reset its form
    setResetTrigger((prev) => prev + 1);

    // Remove persisted page
    localStorage.removeItem("new_booking_page");
    localStorage.removeItem("new_booking_today");
  };

  const handleRemoveFilter = (key) => {
    removeFilter(key);

    setCurrentPage(1);
  };

  // Handle delete function
  // Open Delete Confirmation Modal
  const handleDelete = (id) => {
    if (!canDeleteBooking) return;
    setDeleteId(id);
    setShowDeleteModal(true);
  };

  // Confirm Delete
  const confirmDelete = () => {
    if (!deleteId || !canDeleteBooking) return;

    deleteNewBooking(deleteId, {
      onSuccess: (response) => {
        toast.dismiss();
        toast.success(response?.message || "Booking deleted successfully");
        setShowDeleteModal(false);
        setDeleteId(null);
      },

      onError: (error) => {
        toast.dismiss();
        toast.error(
          error?.response?.data?.message ||
          error?.message ||
          "Something went wrong",
        );
        setShowDeleteModal(false);
        setDeleteId(null);
      },
    });
  };

  const handlePaymentVerification = (item) => {
    if (!canEditBooking) {
      toast.dismiss();
      toast.error("You don't have permission to verify");
      return;
    }
    // Verify
    if (!item.loginEnabled) {
      if (item.status !== "Booked") {
        toast.dismiss();
        toast.error("Booking must be marked as 'Booked'.");
        return;
      }

      setSelectedBooking(item);
      setShowPaymentModal(true);
    }

    // Unverify
    else {
      cancelBooking(item._id, {
        onSuccess: (response) => {
          toast.success(response?.message || "Booking cancelled successfully");
        },
        onError: (error) => {
          toast.error(
            error?.response?.data?.message || "Failed to cancel booking",
          );
        },
      });
    }
  };

  // const handleVerifySubmit = (formData) => {
  //   createClientFromBooking(
  //     {
  //       bookingId: selectedBooking._id,
  //       ...formData,
  //     },
  //     {
  //       onSuccess: (response) => {
  //         toast.success(response?.message || "Client created successfully");

  //         setShowPaymentModal(false);
  //         setSelectedBooking(null);
  //       },
  //       onError: (error) => {
  //         toast.error(
  //           error?.response?.data?.message || "Failed to create client"
  //         );
  //       },
  //     }
  //   );
  // };
  const userName =
    user?.Name || user?.name || user?.fullName || user?.username || "System";
    

const handleStatusToggle = (item) => {
  if (!canEditBooking) {
    toast.dismiss();
    toast.error("You don't have permission to Update Status");
    return;
  }

  if (item.status === "Booked" && item.loginEnabled) {
    toast.dismiss();
    toast.error(
      "This booking cannot be marked as Not Booked because the client's payment has already been verified.",
    );
    return;
  }

  Swal.fire({
    title: "Are you sure?",
    text: "Have you confirmed that the client's payment is done?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#16a34a",
    cancelButtonColor: "#6b7280",
    confirmButtonText: "Yes, Update Status",
    cancelButtonText: "Cancel",
  }).then((result) => {
    if (result.isConfirmed) {
      updateNewBookingForBooked(
        {
          id: item._id,
          data: {
            status: item.status === "Booked" ? "Not Booked" : "Booked",
            user: userName,
          },
        },
        {
          onSuccess: (response) => {
            toast.dismiss();
            toast.success(
              response?.message ||
                response?.data?.message ||
                "Status updated successfully",
            );
          },
          onError: (error) => {
            toast.dismiss();
            toast.error(
              error?.response?.data?.message || "Failed to update status",
            );
          },
        },
      );
    }
  });
};


  return (
    <>
      <div className="space-y-5">
        {/* HEADER */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 py-2">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold uppercase">
                {todayBookings ? "Today's Bookings" : "New Bookings"}
              </h1>
              <p className="text-sm text-gray-500">
                Manage all client bookings
              </p>
            </div>

            {canAddBooking && (
              <Link to="/new-bookings/create">
                <button className="theme-btn text-white px-4 py-2 rounded-lg hover:bg-gray-700">
                  + New Booking
                </button>
              </Link>
            )}
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">
          {/* SEARCH */}
          {/* SEARCH, FILTER CHIPS AND ACTION BUTTONS */}
          <div className="border-b border-gray-200 px-3 py-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-3">
              {/* SEARCH */}
              <div className="relative w-full lg:w-80 lg:shrink-0">
                <input
                  className="border px-3 py-2 pr-10 rounded-lg w-full"
                  placeholder="Search booking..."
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

              {/* FILTER CHIPS */}
              {filterLabels.length > 0 && (
                <div className="w-full min-w-0 lg:flex-1">
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
                    {filterLabels.map((filter) => (
                      <div
                        key={filter.key}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs shadow-sm"
                      >
                        <span className="font-semibold text-slate-500">
                          {filter.title}:
                        </span>

                        <span className="max-w-28 truncate font-medium text-slate-800">
                          {filter.value}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            handleRemoveFilter(filter.key);
                            setCurrentPage(1);
                          }}
                          className="ml-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-red-100 hover:text-red-600"
                          aria-label={`Remove ${filter.title} filter`}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* RESET AND ACTION BUTTONS */}
              <div className="flex w-full flex-wrap items-center gap-2 lg:ml-auto lg:w-auto lg:shrink-0">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex-1 rounded-lg border border-red-200 px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 lg:flex-none"
                  >
                    Reset
                  </button>
                )}

                {/* TODAY'S BOOKINGS */}
                <button
                  type="button"
                  onClick={() => {
                    setTodayBookings((prev) => !prev);
                    setCurrentPage(1);
                  }}
                  className={`flex-1 whitespace-nowrap rounded-lg border px-3 py-2.5 text-sm font-medium lg:flex-none ${
                    todayBookings
                      ? "border-green-600 bg-green-600 text-white"
                      : "border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  Today's Bookings
                </button>

                {/* CLIENTS LIST */}
                <Link to="/clients" className="flex-1 lg:flex-none">
                  <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <RiTelegram2Line size={19} />
                    Clients List
                  </button>
                </Link>

                {/* FILTER BUTTON */}
                <button
                  type="button"
                  onClick={() => setFilterOpen(true)}
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 lg:flex-none"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Filter size={16} />
                    Filters
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-hidden">
            {/* MOBILE CARD VIEW */}
            <div className="h-full overflow-y-auto space-y-3 p-3 md:hidden">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="mb-4 h-5 w-2/3 rounded bg-slate-200" />

                    <div className="mb-3 grid grid-cols-2 gap-3">
                      <div className="h-12 rounded-lg bg-slate-100" />
                      <div className="h-12 rounded-lg bg-slate-100" />
                    </div>

                    <div className="mb-3 h-20 rounded-lg bg-slate-100" />
                    <div className="h-28 rounded-lg bg-slate-100" />
                  </div>
                ))
              ) : bookings?.length > 0 ? (
                bookings.map((item) => (
                  <NewBookingMobileCard
                    key={item._id}
                    item={item}
                    onStatusToggle={handleStatusToggle}
                    onPaymentVerification={handlePaymentVerification}
                    onDelete={handleDelete}
                    isPending={isPending}
                    isPendingDelete={isLoadingDelete}
                    canEditBooking={canEditBooking}
                    canViewBooking={canViewBooking}
                    canDeleteBooking={canDeleteBooking}
                  />
                ))
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-12">
                  <NoDataFound
                    title="No Bookings Found"
                    description="No booking records available"
                  />
                </div>
              )}
            </div>

            {/* DESKTOP TABLE - EXISTING CODE */}
            <div className="hidden h-full overflow-auto md:block">
              <table className="min-w-max w-full whitespace-nowrap border-collapse">
                <thead className="sticky top-0 bg-gray-100 z-10">
                  <tr>
                    <th className="p-3 text-center">Date</th>
                    <th className="p-3 text-center">Client Name</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Calling No</th>
                    <th className="p-3 text-center">Whatsapp No</th>
                    <th className="p-3 text-center">P.Property</th>
                    <th className="p-3 text-center">Location</th>
                    <th className="p-3 text-center">P.Bed</th>
                    <th className="p-3 text-center">P.Room</th>
                    <th className="p-3 text-center">Client DOJ</th>
                    <th className="p-3 text-center">Payment Verification</th>
                    <th className="p-3 text-center">Monthly Rent</th>
                    <th className="p-3 text-center">Deposit</th>
                    <th className="p-3 text-center">Proc. Fee</th>
                    <th className="p-3 text-center">T.Property</th>
                    <th className="p-3 text-center">T.Bed</th>
                    <th className="p-3 text-center">T.DOJ</th>
                    <th className="p-3 text-center">Total Amt</th>
                    <th className="p-3 text-center">Booking Amt</th>
                    <th className="p-3 text-center">Balance Amt</th>
                    <th className="p-3 text-center">Team Code</th>

                    {/* Sticky Header */}
                    {showActions && (
                      <th className="p-3 text-center sticky right-0 bg-gray-100 z-80 min-w-30 shadow-[-4px_0_6px_rgba(0,0,0,0.1)] whitespace-nowrap">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                {isLoading ? (
                  <TableSkeleton rows={20} columns={17} />
                ) : (
                  <tbody>
                    {bookings?.length > 0 ? (
                      bookings.map((item, index) => {
                        return (
                          <tr
                            key={item._id}
                            className="border-t border-gray-300 hover:bg-gray-50"
                          >
                            <td className="p-3 font-medium">
                              {formatDate(item.createdAt)}
                            </td>

                            <td className="p-3">{item.fullName || "-"}</td>

                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={item.status === "Booked"}
                                    onChange={() => handleStatusToggle(item)}
                                    disabled={isPending}
                                  />
                                  <div className="w-11 h-5 bg-gray-300 rounded-full peer-checked:bg-green-500 transition-colors">
                                    <div
                                      className={`h-4 w-5 bg-white rounded-full shadow transform transition-transform mt-0.5 ${
                                        item.status === "Booked"
                                          ? "translate-x-5"
                                          : "translate-x-0.5"
                                      }`}
                                    />
                                  </div>
                                </label>

                                <span
                                  className={`text-sm font-medium ${
                                    item.status === "Booked"
                                      ? "text-green-600"
                                      : "text-red-600"
                                  }`}
                                >
                                  {item.status === "Booked"
                                    ? "Booked"
                                    : "Not Booked"}
                                </span>
                              </div>
                            </td>
                            <td className="p-3">{item.callingNo || "-"}</td>

                            <td className="p-3">{item.whatsappNo || "-"}</td>

                            <td className="p-3">
                              {item.propertyId?.propertyCode || "-"}
                            </td>
                            <td className="p-3">
                              {item.propertyId?.propertyLocation || "-"}
                            </td>

                            <td className="p-3">{item.bedId?.bedNo || "-"}</td>
                            <td className="p-3">{item.bedId?.roomNo || "-"}</td>

                            <td className="p-3">
                              {item.clientDoj
                                ? formatDate(item.clientDoj)
                                : "-"}
                            </td>

                            <td className="p-3">
                              <div className="flex items-center justify-center gap-3">
                                {!item.loginEnabled && (
                                  <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                      type="checkbox"
                                      className="sr-only peer"
                                      checked={item.loginEnabled}
                                      onChange={() =>
                                        handlePaymentVerification(item)
                                      }
                                      disabled={isPending}
                                    />

                                    <div className="w-11 h-5 bg-gray-300 rounded-full peer peer-checked:bg-green-500 transition-colors duration-300"></div>

                                    <div className="absolute left-0.5 top-0.5 w-5 h-4 bg-white rounded-full shadow-md transition-transform duration-300 peer-checked:translate-x-5"></div>
                                  </label>
                                )}

                                {item.loginEnabled ? (
                                  <div className="flex items-center gap-2">
                                    <img
                                      src={image}
                                      alt="Verified"
                                      className="w-6 h-6 object-contain"
                                    />

                                    <span className="text-sm font-semibold text-green-600">
                                      Verified
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-sm font-semibold text-red-600">
                                    Pending
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-3">
                              ₹{(item.monthlyRent || 0).toLocaleString("en-IN")}
                            </td>

                            <td className="p-3">
                              ₹
                              {(item.depositAmount || 0).toLocaleString(
                                "en-IN",
                              )}
                            </td>

                            <td className="p-3">
                              ₹
                              {(item.processingFees || 0).toLocaleString(
                                "en-IN",
                              )}
                            </td>

                            <td className="p-3">
                              {item.temporaryPropertyId?.propertyCode || "-"}
                            </td>

                            <td className="p-3">
                              {item.temporaryBedId?.bedNo || "-"}
                            </td>

                            <td className="p-3">
                              {item.temporaryClientDoj
                                ? formatDate(item.temporaryClientDoj)
                                : "-"}
                            </td>

                            <td className="p-3 font-medium">
                              ₹{item.totalAmount?.toLocaleString("en-IN") || 0}
                            </td>

                            <td className="p-3 text-green-600 font-medium">
                              ₹
                              {item.bookingAmount?.toLocaleString("en-IN") || 0}
                            </td>

                            <td className="p-3 text-red-600 font-medium">
                              ₹
                              {item.balanceAmount?.toLocaleString("en-IN") || 0}
                            </td>
                            <td className="p-3 text-center">
                              {item.teamCode || "-"}
                            </td>
                            {/* Sticky Actions Column */}
                            {showActions && (
                              <td
                                className={`p-3 sticky right-0 bg-white ${
                                  openMenuId === item._id ? "z-[9999]" : "z-0"
                                } min-w-[150px] shadow-[-4px_0_6px_rgba(0,0,0,0.05)]`}
                              >
                                <div className="flex justify-center relative">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();

                                      setOpenMenuId(
                                        openMenuId === item._id
                                          ? null
                                          : item._id,
                                      );
                                    }}
                                    className={`p-2 rounded-md transition-colors ${
                                      openMenuId === item._id
                                        ? "bg-blue-100 text-blue-600"
                                        : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                                    }`}
                                  >
                                    <MoreVertical size={20} />
                                  </button>

                                  {openMenuId === item._id && (
                                    <div
                                      className="absolute right-22 top-8 w-44 bg-white border border-gray-300 rounded-lg shadow-xl z-[9999]"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      {/* View */}
                                      {canViewBooking && (
                                        <Link
                                          to={`/new-bookings/view/${item._id}`}
                                          onClick={() => setOpenMenuId(null)}
                                          className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 hover:bg-gray-100"
                                        >
                                          <Eye size={17} />
                                          <span>View</span>
                                        </Link>
                                      )}

                                      {/* Edit */}
                                      {canEditBooking && !item.loginEnabled && (
                                        <Link
                                          to={`/new-bookings/edit/${item._id}`}
                                          onClick={() => setOpenMenuId(null)}
                                          className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 hover:bg-gray-100"
                                        >
                                          <Pencil size={17} />
                                          <span>Edit</span>
                                        </Link>
                                      )}

                                      {/* Delete */}
                                      {canDeleteBooking && (
                                        <button
                                          onClick={() => {
                                            setOpenMenuId(null);
                                            handleDelete(item._id);
                                          }}
                                          className="w-full flex items-center gap-2 px-4 py-3 hover:bg-gray-100 text-red-600"
                                        >
                                          <Trash2 size={17} />
                                          <span>Delete</span>
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={showActions ? 21 : 20}>
                          <NoDataFound
                            title="No Bookings Found"
                            description="No booking records available"
                          />
                        </td>
                      </tr>
                    )}
                  </tbody>
                )}
              </table>
            </div>
          </div>

          {/* PAGINATION */}
          {bookings.length > 0 && (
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
          )}
        </div>
      </div>

      {showPaymentModal && (
        <PaymentVerificationModal
          booking={selectedBooking}
          register={register}
          handleSubmit={handleSubmit}
          errors={errors}
          onSubmit={onSubmit}
          onClose={() => {
            reset();
            setShowPaymentModal(false);
          }}
          watch={watch}
          setValue={setValue}
          isCreateClientLoading={isCreateClientLoading}
        />
      )}
      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete Booking"
        message="Are you sure you want to delete this booking?"
        loading={isLoadingDelete}
        onConfirm={confirmDelete}
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteId(null);
        }}
      />
      <NewBookingFilter
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        apiData={bookings}
        initialFilters={filters}
        onApply={(data) => {
          setFilters(data);
          setCurrentPage(1);
        }}
        handleReset={handleReset}
        resetTrigger={resetTrigger}
      />
    </>
  );
};

export default NewBookingTable;