import { useState, useMemo, useEffect, useRef } from "react";
import {
  Pencil,
  Filter,
  MessageSquarePlus,
  Phone,
  MessageCircle,
} from "lucide-react";
import AOS from "aos";
import "aos/dist/aos.css";
import { Link } from "react-router-dom";
import Pagination from "../common/Pagination";
import NoDataFound from "../common/NoDataFound";
import useDebounce from "../hooks/useDebounce";
import { useClients } from "./services";
import { useCreateRentNotReceivedComment } from "../RNR/services/index";
import usePersistedFilters from "../hooks/usePersistedFilters";
import { formatDate } from "../../utils/dateFormatter";
import { toast } from "react-toastify";

import { useAuthorization } from "../../context/AuthorizationContext";
import TableSkeleton from "../common/TableSkelton";
import { useAuth } from "../../context/authContext";
import RnrFilter from "./RnrFilter";
import { FaWhatsapp } from "react-icons/fa";
import RnrClientMobileCard from "./RnrClientMobileCard";
const RNRTable = () => {
  const { canEdit, canDelete, canSingleView } = useAuthorization();
  const { user } = useAuth();
  const canEditClient = canEdit("clients");
  const canDeleteClient = canDelete("clients");
  const canViewClient = canSingleView("clients");
  const [commentClient, setCommentClient] = useState(null);
  const [commentText, setCommentText] = useState("");
  const { mutate: createRentNotReceivedComment, isPending: isAddingComment } =
    useCreateRentNotReceivedComment();
  useEffect(() => {
    AOS.init({
      duration: 200,
      once: true,
      easing: "ease-out-cubic",
    });

    AOS.refresh();
  }, []);

  const handleAddComment = () => {
    if (!commentText.trim()) {
      toast.error("Please enter comment");
      return;
    }

    createRentNotReceivedComment(
      {
        clientId: commentClient?._id,
        comment: commentText.trim(),
        user: user?.name || null,
      },
      {
        onSuccess: (response) => {
          toast.dismiss();
          toast.success(response?.message || "Comment added successfully");

          setCommentText("");
          setCommentClient(null);
        },
        onError: (error) => {
          toast.error(
            error?.response?.data?.message || "Failed to add comment",
          );
        },
      },
    );
  };
  //console.log("caneditclient", canEditClient, canDeleteClient, canViewClient);
  const showActions = canViewClient || canEditClient || canDeleteClient;
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(() => {
    const savedPage = localStorage.getItem("clients_page");

    return savedPage ? Number(savedPage) : 1;
  });
  const [fnfClosedFilter, setFnfClosedFilter] = useState(() => {
    return localStorage.getItem("clients_fnf_closed") === "true";
  });

  const [fnfCancelledFilter, setFnfCancelledFilter] = useState(() => {
    return localStorage.getItem("clients_fnf_cancelled") === "true";
  });
  useEffect(() => {
    localStorage.setItem("clients_page", String(currentPage));
  }, [currentPage]);

  useEffect(() => {
    localStorage.setItem("clients_fnf_closed", String(fnfClosedFilter));
  }, [fnfClosedFilter]);

  useEffect(() => {
    localStorage.setItem("clients_fnf_cancelled", String(fnfCancelledFilter));
  }, [fnfCancelledFilter]);
  const [filterOpen, setFilterOpen] = useState(false);

  const DEFAULT_CLIENT_FILTERS = {
    propertyId: "",
    propertyCode: "",
    propertyLocation: "",
    roomNo: "",
    bedNo: "",
    stayType: "",
    loginEnabled: "",
    clientStatus: "",
    clientDojFrom: "",
    clientDojTo: "",
    fnfStatus: "",
    sortByCurrentDues: false,
  };
  const {
    filters,
    setFilters,
    removeFilter: removePersistedFilter,
    resetFilters,
  } = usePersistedFilters("clients_filters", DEFAULT_CLIENT_FILTERS);
  const debouncedSearch = useDebounce(search, 500);
  const filterLabels = useMemo(() => {
    const labels = [];

    if (filters.propertyId) {
      labels.push({
        key: "propertyId",
        title: "Property",
        value: filters.propertyCode || filters.propertyId,
      });
    }
    if (filters.fnfStatus) {
      labels.push({
        key: "fnfStatus",
        title: "FNF Status",
        value: filters.fnfStatus,
      });
    }
    if (filters.sortByCurrentDues) {
      labels.push({
        key: "sortByCurrentDues",
        title: "Sort",
        value: "Current Dues: Highest First",
      });
    }
    if (filters.clientDojFrom || filters.clientDojTo) {
      labels.push({
        key: "clientDoj",
        title: "DOJ",
        value: `${filters.clientDojFrom || "Any"} - ${filters.clientDojTo || "Any"}`,
      });
    }
    if (filters.propertyLocation) {
      labels.push({
        key: "propertyLocation",
        title: "Location",
        value: filters.propertyLocation,
      });
    }

    if (filters.roomNo) {
      labels.push({
        key: "roomNo",
        title: "Room",
        value: filters.roomNo,
      });
    }

    if (filters.bedNo) {
      labels.push({
        key: "bedNo",
        title: "Bed",
        value: filters.bedNo,
      });
    }

    if (filters.stayType) {
      labels.push({
        key: "stayType",
        title: "Stay Type",
        value: filters.stayType,
      });
    }

    if (filters.loginEnabled !== "") {
      labels.push({
        key: "loginEnabled",
        title: "Login",
        value: filters.loginEnabled ? "Enabled" : "Disabled",
      });
    }

    if (filters.clientStatus) {
      labels.push({
        key: "clientStatus",
        title: "Status",
        value: filters.clientStatus,
      });
    }

    return labels;
  }, [filters]);
  const hasActiveFilters = useMemo(() => {
    return Object.entries(filters).some(([key, value]) => {
      if (key === "sortByCurrentDues") return value === true;

      return value !== "" && value !== null && value !== undefined;
    });
  }, [filters]);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [editingVacation, setEditingVacation] = useState(null);
  const [isVacationModalOpen, setIsVacationModalOpen] = useState(false);
  const rowsPerPage = 20;
  const apiFilters = useMemo(() => {
    const { propertyCode, ...rest } = filters;

    return {
      ...rest,
      ...(fnfClosedFilter && {
        fnfStatus: "F&F Closed",
      }),
      ...(fnfCancelledFilter && {
        fnfStatus: "Cancelled",
      }),
    };
  }, [filters, fnfClosedFilter, fnfCancelledFilter]);

  const cleanSearch = debouncedSearch
    .replace(/₹/g, "")
    .replace(/,/g, "")
    .trim();

  const { data: clients, isPending: isClients } = useClients({
    page: currentPage,
    limit: rowsPerPage,
    search: cleanSearch,
    filters: apiFilters,
  });

  // Safely get bookings data
  const bookings = clients?.data || [];

  const totalPages = clients?.totalPages || 1;

  const totalRecords = clients?.totalRecords || 0;

  const paginatedData = bookings;
  //console.log(paginatedData);

  // Reset to page 1 when filters or search changes
  const isInitialFilterLoad = useRef(true);

  useEffect(() => {
    if (isInitialFilterLoad.current) {
      isInitialFilterLoad.current = false;
      return;
    }

    setCurrentPage(1);
  }, [debouncedSearch, filters]);
  const handleReset = () => {
    resetFilters();

    setSearch("");
    setFnfClosedFilter(false);
    setFnfCancelledFilter(false);
    setCurrentPage(1);

    localStorage.setItem("clients_page", "1");
    localStorage.removeItem("clients_fnf_closed");
    localStorage.removeItem("clients_fnf_cancelled");

    setResetTrigger((prev) => prev + 1);
  };
  const removeFilter = (key) => {
    if (key === "propertyId") {
      setFilters((prev) => ({
        ...prev,
        propertyId: "",
        propertyCode: "",
      }));
    } else if (key === "clientDoj") {
      setFilters((prev) => ({
        ...prev,
        clientDojFrom: "",
        clientDojTo: "",
      }));
    } else {
      removePersistedFilter(key);
    }

    setCurrentPage(1);
  };

  useEffect(() => {
    const handleOutsideClick = () => {

    };

    document.addEventListener("click", handleOutsideClick);

    return () => {
      document.removeEventListener("click", handleOutsideClick);
    };
  }, []);

  const statusFullForm = {
    RFH: "Ready for Handover",
    "F&F C": "F&F Closed",
    BDR: "Bank Details Revised",
    "F&F DS": "F&F Details Sent",
    HD: "Handover Done",
  };

  return (
    <>
      <div className="space-y-5">
        {/* HEADER */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 py-2">
          <div className="flex gap-3 lg:flex-row lg:justify-between lg:items-center">
            {/* TITLE */}
            <div>
              <h1 className="text-xl lg:text-2xl font-bold">
                Rent Not Received
              </h1>
              <p className="text-sm text-gray-500">
                Manage all rent Not received
              </p>
            </div>

            {/* TOTAL DUE */}
            <div className="px-0 py-1 text-base lg:px-4 lg:py-2 lg:text-lg font-bold">
              <div className="flex flex-wrap items-center gap-1">
                Total Due Amt :
                <span className="text-red-500">
                  ₹{" "}
                  {Number(clients?.totalCurrentDue || 0).toLocaleString(
                    "en-IN",
                  )}
                </span>
              </div>
            </div>

            <Link to="/tickets/create">
              {/* Keep your existing button here if needed */}
            </Link>
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">
          {/* SEARCH */}
          <div className="border-b border-gray-400 px-3 py-3 lg:py-2">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* SEARCH */}
              <div className="relative w-full shrink-0 lg:w-80">
                <input
                  className="w-full rounded-lg border px-3 py-2 pr-10"
                  placeholder="Search booking..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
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

              {/* FILTER CHIPS */}
              {filterLabels.length > 0 && (
                <div className="w-full min-w-0 lg:flex-1">
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
                    {filterLabels.map((filter) => (
                      <div
                        key={filter.key}
                        className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-sm lg:py-1.5"
                      >
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 lg:text-xs">
                          {filter.title}
                        </span>

                        <span className="max-w-[130px] truncate text-xs font-medium text-slate-800 lg:max-w-none lg:text-sm">
                          {filter.value}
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
              )}

              {/* ACTION BUTTONS */}
              <div className="flex w-full gap-2 lg:w-auto lg:shrink-0">
                {(hasActiveFilters ||
                  fnfClosedFilter ||
                  fnfCancelledFilter) && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-red-500 hover:bg-gray-50 lg:flex-none"
                    >
                      Reset
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => setFilterOpen(true)}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 lg:flex-none"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Filter size={16} />
                    Filters
                  </span>
                </button>
              </div>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            {/* MOBILE CARDS */}
            <div className="h-full space-y-3 overflow-y-auto bg-slate-50 p-3 md:hidden">
              {isClients ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-xl border bg-white p-4"
                  >
                    <div className="mb-4 h-5 w-2/3 rounded bg-slate-200" />
                    <div className="mb-3 grid grid-cols-2 gap-3">
                      <div className="h-10 rounded bg-slate-100" />
                      <div className="h-10 rounded bg-slate-100" />
                    </div>
                    <div className="h-20 rounded bg-slate-100" />
                  </div>
                ))
              ) : paginatedData?.length > 0 ? (
                paginatedData.map((item) => (
                  <RnrClientMobileCard
                    key={item._id}
                    item={item}
                    statusFullForm={statusFullForm}
                    onAddComment={(client) => {
                      setCommentClient(client);
                      setCommentText("");
                    }}
                  />
                ))
              ) : (
                <div className="rounded-xl border bg-white py-10">
                  <NoDataFound
                    title="No Clients Found"
                    description="No client records available"
                  />
                </div>
              )}
            </div>

            {/* DESKTOP TABLE */}
            <div className="hidden h-full overflow-hidden md:block">
              <div className="h-full overflow-auto">
                <table className="w-full whitespace-nowrap border-collapse">
                  <thead className="sticky top-0 bg-gray-100 z-20">
                    <tr>
                      {/* <th className="p-3 text-center whitespace-nowrap">
                      Sr No.
                    </th> */}

                      <th className="
        sticky left-0 z-30
        bg-gray-100
        p-3 text-center
        w-[50px] min-w-[50px]
        shadow-[2px_0_4px_-2px_rgba(0,0,0,0.2)]
      ">
                        Property Code
                      </th>
                      <th className="p-3 text-start whitespace-nowrap">
                        Room No
                      </th>

                      <th className="p-3 text-start whitespace-nowrap">
                        Bed No
                      </th>
                      <th className="p-3 text-start whitespace-nowrap">
                        Client Name
                      </th>
                      <th className="p-3 text-start whitespace-nowrap">
                        WhatsApp No
                      </th>

                      <th className="p-3 text-start whitespace-nowrap">
                        Calling No
                      </th>
                      <th className="p-3 text-start whitespace-nowrap">
                        Stay Type
                      </th>
                      <th className="p-3 text-start whitespace-nowrap">
                        Status
                      </th>
                      <th className="p-3 text-start whitespace-nowrap">
                        Month/Year
                      </th>
                      <th className="p-3 text-start whitespace-nowrap">
                        Rent Date
                      </th>

                      <th className="p-3 text-start whitespace-nowrap">DOJ</th>

                      <th className="p-3 text-start whitespace-nowrap">NSD</th>
                      <th className="p-3 text-start whitespace-nowrap">NLD</th>
                      <th className="p-3 text-start whitespace-nowrap">CVD</th>
                      <th className="p-3 text-start whitespace-nowrap">
                        Current Due
                      </th>
                      <th className="
      sticky right-0 z-30
      bg-gray-100
      p-3 text-center
      w-[150px] min-w-[150px]
      shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.2)]
    ">
                        Comment
                      </th>

                      {/* <th className="p-3 text-start whitespace-nowrap">
                      Total Amount
                    </th>

                    <th className="p-3 text-start whitespace-nowrap">
                      Advance Amount
                    </th>

                    <th className="p-3 text-start whitespace-nowrap">
                      Balance Amount
                    </th> */}
                    </tr>
                  </thead>
                  {isClients ? (
                    <TableSkeleton rows={20} columns={20} />
                  ) : (
                    <tbody>
                      {paginatedData?.length > 0 ? (
                        paginatedData.map((item, index) => {
                          const getClientStatus = (item) => {
                            const today = new Date();

                            if (item.isBookingCancelled) {
                              return {
                                text: "Cancelled",
                                className:
                                  "bg-red-50 text-red-700 border border-red-200",
                              };
                            }

                            // Vacated highest priority
                            if (item.clientVacatingDate) {
                              const vacatedDate = new Date(
                                item.clientVacatingDate,
                              );

                              if (vacatedDate <= today) {
                                return {
                                  text: "RFH",
                                  className:
                                    "bg-orange-100 text-orange-700 border border-orange-200",
                                };
                              }
                            }

                            // Permanent Notice
                            if (item.noticeStartDate) {
                              return {
                                text: "Notice",
                                className:
                                  "bg-amber-50 text-amber-700 border border-amber-200",
                              };
                            }

                            return {
                              text: "Active",
                              className:
                                "bg-emerald-50 text-emerald-700 border border-emerald-200",
                            };
                          };

                          return (
                            <tr
                              key={item._id}
                              className="border-t text-center border-gray-300 hover:bg-gray-50"
                            >
                              {/* Sr No */}
                              {/* <td className="p-3 font-medium">
                            {(currentPage - 1) * rowsPerPage +
                              index +
                              1}
                          </td> */}

                              {/* Status */}

                              {/* Property */}
                              <td className="sticky left-0  bg-white p-3 text-center w-[50px] min-w-[50px]">
                                {item.propertyId?.propertyCode || "-"}
                              </td>

                              {/* Room No */}
                              <td className="p-3">
                                {item.bedId?.roomNo || "-"}
                              </td>

                              {/* Bed No */}
                              <td className="p-3">
                                {item.bedId?.bedNo || "-"}
                              </td>

                              {/* Client Name */}
                              <td className="p-3 font-bold text-start">
                                {item.fullName || "-"}
                              </td>
                              {/* Contact No */}

                              <td className="p-3 whitespace-nowrap">
                                {item?.callingNo ? (
                                  <a
                                    href={`tel:${String(item.callingNo).replace(/[^\d+]/g, "")}`}
                                    className="inline-flex items-center gap-2 "
                                    title={`Call ${item.callingNo}`}
                                  >
                                    <span>{item.callingNo}</span>
                                    <Phone
                                      size={16}
                                      className="text-blue-500"
                                    />
                                  </a>
                                ) : (
                                  "-"
                                )}
                              </td>

                              <td className="p-3 whitespace-nowrap">
                                {item?.whatsappNo ? (
                                  <a
                                    href={`https://wa.me/${String(item.whatsappNo).replace(/\D/g, "")}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 "
                                    title={`WhatsApp ${item.whatsappNo}`}
                                  >
                                    <span>{item.whatsappNo}</span>
                                    <FaWhatsapp
                                      size={16}
                                      className="text-green-500"
                                    />
                                  </a>
                                ) : (
                                  "-"
                                )}
                              </td>

                              {/* stay type */}
                              <td className="p-3 text-center">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-md font-semibold ${item.bookingType === "Daily"
                                      ? " text-indigo-700"
                                      : item.stayType === "P. Booked"
                                        ? " text-emerald-700"
                                        : item.stayType === "T. Booked"
                                          ? " text-amber-700"
                                          : " text-gray-700"
                                    }`}
                                >
                                  {item.bookingType === "Daily"
                                    ? "Daily"
                                    : item.stayType || "-"}
                                </span>
                              </td>
                              {/* status */}
                              <td className="p-3 text-center">
                                {(() => {
                                  const fnfStatus = item?.fnf?.status;

                                  if (fnfStatus && fnfStatus.trim() !== "") {
                                    return (
                                      <span
                                        title={
                                          statusFullForm[fnfStatus] || fnfStatus
                                        }
                                        className="px-2.5 py-1 text-sm rounded-full font-semibold bg-gray-100 text-gray-700 cursor-help"
                                      >
                                        {fnfStatus}
                                      </span>
                                    );
                                  }

                                  const status = getClientStatus(item);

                                  return (
                                    <span
                                      title={
                                        statusFullForm[status.text] ||
                                        status.text
                                      }
                                      className={`px-2.5 py-1 rounded-full text-sm font-semibold cursor-help ${status.className}`}
                                    >
                                      {status.text}
                                    </span>
                                  );
                                })()}
                              </td>

                              {/*  month/year */}
                              {/* month/year */}
                              <td className="p-3 text-center">
                                {new Date(
                                  item.latestRentHistory?.year,
                                  item.latestRentHistory?.month - 1,
                                ).toLocaleString("en-US", {
                                  month: "long",
                                })}{" "}
                                {item.latestRentHistory?.year}
                              </td>
                              {/*  Rent Date */}
                              <td className="p-3 text-center">{item.rentDate ?? 1}</td>
                              {/* Rent Start Date */}
                              <td className="p-3">
                                {item.clientDoj
                                  ? formatDate(item.clientDoj)
                                  : "-"}
                              </td>

                              <td className="p-3">
                                {formatDate(item.noticeStartDate) || "-"}
                              </td>
                              <td className="p-3">
                                {formatDate(item.noticeLastDate) || "-"}
                              </td>
                              <td className="p-3">
                                {formatDate(item.clientVacatingDate) || "-"}
                              </td>

                              <td
                                className={`p-3 ${Number(
                                  item?.latestRentHistory?.currentDue || 0,
                                ) < 0
                                    ? "text-green-600"
                                    : "text-red-600"
                                  }`}
                              >
                                ₹
                                {Number(
                                  item?.latestRentHistory?.currentDue || 0,
                                ).toLocaleString("en-IN")}
                              </td>

                              <td className="sticky right-0  bg-white p-3 w-[150px] min-w-[150px]">
                                <div className="flex items-center gap-2">
                                  {/* Comments */}
                                  <div className="relative group flex-1 min-w-0">
                                    {(() => {
                                      // API response mein rentNotReceivedComment array hai
                                      const comments =
                                        item?.rentNotReceivedComment?.[0]
                                          ?.comments || [];

                                      if (!comments.length) {
                                        return (
                                          <span className="text-gray-400 text-sm">
                                            No comment
                                          </span>
                                        );
                                      }

                                      const latestComment =
                                        comments[comments.length - 1];

                                      const formatDateTime = (value) => {
                                        if (!value) return "";

                                        const date = new Date(value);

                                        if (isNaN(date.getTime())) return "";

                                        const formattedDate =
                                          date.toLocaleDateString("en-GB", {
                                            day: "2-digit",
                                            month: "short",
                                            year: "numeric",
                                            timeZone: "Asia/Kolkata",
                                          });

                                        const formattedTime =
                                          date.toLocaleTimeString("en-US", {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                            hour12: true,
                                            timeZone: "Asia/Kolkata",
                                          });

                                        return `${formattedDate} ${formattedTime}`;
                                      };

                                      const words = (
                                        latestComment?.comment || ""
                                      )
                                        .trim()
                                        .split(/\s+/)
                                        .filter(Boolean);

                                      return (
                                        <>
                                          {/* Latest comment */}
                                          <div className="text-sm text-gray-700 cursor-pointer truncate">
                                            <span className="font-semibold text-gray-700">
                                              {formatDateTime(
                                                latestComment?.date,
                                              )}
                                            </span>{" "}
                                            {words.slice(0, 2).join(" ")}
                                            {words.length > 2 ? "..." : ""}
                                          </div>

                                          {/* Hover Worklog */}
                                          <div className="hidden group-hover:block absolute right-full top-0 mr-2 w-[520px] max-w-[80vw] max-h-[300px] overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-xl z-[9999] p-3">
                                            <div className="font-semibold text-gray-800 text-sm mb-3 border-b border-gray-300 pb-2">
                                              RNR Comments
                                            </div>

                                            <div className="">
                                              {[...comments]
                                                .reverse()
                                                .map((comment, index) => (
                                                  <div
                                                    key={comment?._id || index}
                                                    className="text-sm text-start text-gray-700 leading-relaxed whitespace-normal break-words"
                                                  >
                                                    <span className="font-semibold text-gray-800">
                                                      [
                                                      {formatDateTime(
                                                        comment?.date,
                                                      )}
                                                      {comment?.addedBy
                                                        ? ` - ${comment.addedBy}`
                                                        : ""}
                                                      ]
                                                    </span>{" "}
                                                    {comment?.comment || ""}
                                                  </div>
                                                ))}
                                            </div>
                                          </div>
                                        </>
                                      );
                                    })()}
                                  </div>

                                  {/* Add Comment */}
                                  <button
                                    type="button"
                                    title="Add Comment"
                                    onClick={() => {
                                      setCommentClient(item);
                                      setCommentText("");
                                    }}
                                    className="shrink-0 p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-md transition"
                                  >
                                    <MessageSquarePlus size={17} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={15}>
                            <NoDataFound
                              title="No Clients Found"
                              description="No client records available"
                            />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  )}
                </table>
              </div>
            </div>
          </div>

          {/* PAGINATION */}
          {totalRecords > 0 && (
            <div className="flex flex-col gap-2 border-t border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-gray-500">
                Showing {(currentPage - 1) * rowsPerPage + 1} - {"  "}
                {Math.min(currentPage * rowsPerPage, totalRecords)} {"  "}
                of {totalRecords}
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

      {commentClient && (
        <div data-aos="fade-left" className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50">
          <div data-aos="fade-left" className="bg-white w-[500px] rounded-xl shadow-2xl">
            {/* Header */}
            <div className="flex justify-between items-center px-5 py-4 border-b">
              <div>
                <h2 className="text-lg font-bold">Rent Not Received Comment</h2>

                <p className="text-sm text-gray-500 mt-1">
                  {commentClient?.fullName}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCommentClient(null);
                  setCommentText("");
                }}
                className="text-gray-500 hover:text-red-500 text-xl"
              >
                ✕
              </button>
            </div>

            {/* New comment */}
            <div className="p-5">
              <label className="block text-sm font-semibold mb-2">
                Add Comment
              </label>

              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Enter rent not received comment..."
                rows={4}
                className="w-full border border-gray-300 rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-gray-00"
              />
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 px-5 py-4 border-t">
              <button
                type="button"
                onClick={() => {
                  setCommentClient(null);
                  setCommentText("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isAddingComment || !commentText.trim()}
                onClick={handleAddComment}
                className="theme-btn"
              >
                {isAddingComment ? "Adding..." : "Add Comment"}
              </button>
            </div>
          </div>
        </div>
      )}
      <RnrFilter
        isOpen={filterOpen}
        initialFilters={filters}
        resetTrigger={resetTrigger}
        onClose={() => setFilterOpen(false)}
        onApply={(data) => {
          setFilters((prev) => ({
            ...prev,
            propertyId: data.propertyId || "",
            propertyCode: data.propertyCode || "",
            fnfStatus: data.fnfStatus || "",
            sortByCurrentDues: data.sortByCurrentDues || false,
          }));

          setCurrentPage(1);
        }}
        handleReset={handleReset}
      />
    </>
  );
};

export default RNRTable;