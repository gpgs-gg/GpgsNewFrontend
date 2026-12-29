import { useState, useMemo, useEffect } from "react";
import usePersistedFilters from "../hooks/usePersistedFilters";
import { Eye, Pencil, Filter, Trash2 } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import Pagination from "../common/Pagination";
import NoDataFound from "../common/NoDataFound";
import { LayoutDashboard } from "lucide-react";
import {
  exportTicketsData,
  useDeleteTicketData,
  useTicketsData,
  exportTicketsPDFData,
} from "./services";
import { formatDate, formatDateAndTime } from "../../utils/dateFormatter";
import TicketsFilter from "./TicketsFilter";
import { IoClose } from "react-icons/io5";
import { TableFilePreview } from "../common/FilePreview";
import useDebounce from "../hooks/useDebounce";
import ExportDrawer from "./ExportDrawer";
import TableSkeleton from "../common/TableSkelton";
import ConfirmModal from "../common/ConfirmModal";
import { toast } from "react-toastify";
import { useAuthorization } from "../../context/AuthorizationContext";
import TicketMobileCard from "../common/TicketMobileCard";
const TicketsList = () => {
  // const { data: apiResponse } = useTicketsData();

  // ✅ safe extraction
  const { mutate: deleteTicket, isPending } = useDeleteTicketData();
  const [filterOpen, setFilterOpen] = useState(false);
  const [resetTrigger, setResetTrigger] = useState(0);
  // Restore the selected ticket tab from localStorage
  const [selectedTicketTab, setSelectedTicketTab] = useState(() => {
    return localStorage.getItem("tickets_selected_tab") || "all";
  });

  // Persist the selected ticket tab
  useEffect(() => {
    localStorage.setItem("tickets_selected_tab", selectedTicketTab);
  }, [selectedTicketTab]);

  const DEFAULT_TICKETS_STATE = {
    search: "",
    filters: {},
    currentPage: 1,
  };

  const {
    filters: ticketsState,
    setFilters: setTicketsState,
    updateFilters: updateTicketsState,
    resetFilters: resetTicketsState,
  } = usePersistedFilters("tickets_list_state", DEFAULT_TICKETS_STATE);
  const { canAdd, canEdit, canDelete, canSingleView } = useAuthorization();

  const canAddTicket = canAdd("tickets");
  const canEditTicket = canEdit("tickets");
  const canDeleteTicket = canDelete("tickets");
  const canViewTicket = canSingleView("tickets");

  const showActions = canViewTicket || canEditTicket || canDeleteTicket;
  const search = ticketsState.search;
  const filters = ticketsState.filters;
  const currentPage = ticketsState.currentPage;
  const [selectedTickets, setSelectedTickets] = useState(new Set());
  const [selectedColumns, setSelectedColumns] = useState(new Set());
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingCSV, setIsExportingCSV] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const [previewFiles, setPreviewFiles] = useState([]);
  const rowsPerPage = 10;
  const debouncedSearch = useDebounce(search);

 const isTodayTarget = selectedTicketTab === "todayTarget";

 const today = new Date();
 const todayDate = [
   today.getFullYear(),
   String(today.getMonth() + 1).padStart(2, "0"),
   String(today.getDate()).padStart(2, "0"),
 ].join("-");

 const { data: apiResponse, isPending: isTicketData } = useTicketsData({
   page: currentPage,
   limit: rowsPerPage,
   search: debouncedSearch,
   ...filters,

   ...(selectedTicketTab !== "all" && !isTodayTarget
     ? { createdBy: selectedTicketTab }
     : {}),

   ...(isTodayTarget
     ? {
         targetDateFrom: todayDate,
         targetDateTo: todayDate,
       }
     : {}),
 });
  const apiData = apiResponse?.data || [];
  const totalPages = apiResponse?.totalPages || 1;
  const totalRecords = apiResponse?.totalRecords || 0;

  const handleReset = () => {
    resetTicketsState();
    setSelectedTicketTab("all");
    setResetTrigger((prev) => prev + 1);
  };

  const renderFilePreview = (urls) => {
    if (!urls) return null;

    const urlArray = urls
      .split(",")
      .map((url) => url.trim())
      .filter((url) => url !== "");

    return (
      <div className="flex gap-2 justify-center">
        {urlArray.map((url, index) => {
          const isPdf = url.toLowerCase().includes(".pdf");
          const fileName = url.split("/").pop();

          if (isPdf) {
            return (
              <div key={index} className="flex items-center justify-center">
                <i
                  className="fas fa-file-pdf text-red-600 text-3xl cursor-pointer hover:scale-110 transition"
                  title={fileName}
                  onClick={() => setPreviewFiles([url])}
                />
              </div>
            );
          }

          return (
            <img
              key={index}
              src={url}
              alt="preview"
              className="w-12 h-12 rounded-lg object-cover border cursor-pointer hover:scale-110 transition"
              title={fileName}
              onClick={() => setPreviewFiles([url])}
            />
          );
        })}
      </div>
    );
  };

  const fullHeaders = [
    { label: "Ticket ID", key: "ticketId" },
    { label: "Date Created", key: "dateCreated" },
    { label: "Property Code", key: "propertyCode" },
    { label: "Title", key: "title" },
    { label: "Description", key: "description" },
    { label: "Status", key: "status" },
    { label: "Customer Impacted", key: "customerImpacted" },
    { label: "Escalated", key: "escalated" },
    { label: "Target Date", key: "targetDate" },
    { label: "Category", key: "category" },
    { label: "Priority", key: "priority" },
    { label: "BedNo", key: "bedNo" },
    { label: "RoomNo", key: "roomNo" },
    { label: "Department", key: "department" },
    { label: "Manager", key: "manager" },
    { label: "Assignee", key: "assignee" },
    { label: "Created By Id", key: "createdById" },
    { label: "Created By Name", key: "createdByName" },
    { label: "Created By Role", key: "createdBy" },
    { label: "Updated By ID", key: "updatedById" },
    { label: "Updated By Name", key: "updatedByName" },
    { label: "Updated Date", key: "updatedDateTime" },
    { label: "Internal Comments", key: "internalComments" },
    { label: "Estimated Time", key: "estimatedTimeToResolve" },
    { label: "Actual Time", key: "actualTimeSpent" },
    { label: "Property Location", key: "propertyLocation" },
    { label: "Late Acknowledged", key: "lateAcknowledged" },
    { label: "Late Resolved", key: "lateResolved" },
  ];

  const handleDelete = (id) => {
    setDeleteId(id);
    setShowDeleteModal(true);
  };
  const confirmDelete = () => {
    deleteTicket(deleteId, {
      onSuccess: () => {
        toast.dismiss();
        toast.success("Ticket deleted successfully");
        setShowDeleteModal(false);
        setDeleteId(null);
      },
      onError: (error) => {
        toast.dismiss();
        toast.error(
          error?.response?.data?.message || "Failed to delete ticket",
        );
      },
    });
  };

  const handleSelectAll = () => {
    setSelectedTickets((prev) => {
      const newSet = new Set(prev);

      const currentPageIds = apiData.map((ticket) => ticket.ticketId);

      const allSelected = currentPageIds.every((id) => newSet.has(id));
      if (allSelected) {
        // current page unselect
        currentPageIds.forEach((id) => newSet.delete(id));
      } else {
        // current page select
        currentPageIds.forEach((id) => newSet.add(id));
      }
      return newSet;
    });
  };

  // Export functionality
  const handleSelectedColoum = () => {
    // Get selected tickets data
    setShowColumnSelector(!showColumnSelector);
  };

  const handleExport = async () => {
    try {
      setIsExportingCSV(true);
      const columnsToExport = fullHeaders.filter((header) =>
        selectedColumns.size > 0 ? selectedColumns.has(header.key) : true,
      );
      if (columnsToExport.length === 0) {
        toast.dismiss();
        toast.error("No columns selected for export!");
        return;
      }
      const blob = await exportTicketsData({
        search: debouncedSearch,
        filters,
        ticketIds: [...selectedTickets],
        columns: columnsToExport.map((column) => column.key),
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `tickets-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Tickets exported successfully");
      setShowColumnSelector(false);
    } catch (error) {
      toast.dismiss();
      toast.error(error?.response?.data?.message || "Failed to export tickets");
    } finally {
      setIsExportingCSV(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExportingPDF(true);

      const columnsToExport = fullHeaders.filter((header) =>
        selectedColumns.size > 0 ? selectedColumns.has(header.key) : true,
      );

      if (columnsToExport.length === 0) {
        toast.dismiss();
        toast.error("No columns selected for export!");
        return;
      }

      const blob = await exportTicketsPDFData({
        search: debouncedSearch,
        filters,
        ticketIds: [...selectedTickets],
        columns: columnsToExport.map((column) => column.key),
        createdBy: selectedTicketTab !== "all" ? selectedTicketTab : undefined,
      });

      if (!blob || blob.size === 0) {
        toast.error("No ticket records available to export.");
        return;
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `tickets-${new Date().toISOString().split("T")[0]}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      toast.success("Tickets exported to PDF successfully");
      setShowColumnSelector(false);
    } catch (error) {
      toast.dismiss();
      toast.error(
        error?.response?.data?.message || "Failed to export tickets to PDF",
      );
    } finally {
      setIsExportingPDF(false);
    }
  };

  const filterLabels = {
    propertyCode: "Property Code",
    propertyLocation: "Location",
    status: "Status",
    priority: "Priority",
    department: "Department",
    category: "Category",
    assignee: "Assignee",
    manager: "Manager",
    customerImpacted: "Customer Impacted",
    escalated: "Escalated",
    lateStatus: "Late Status",
    dateFrom: "Created From",
    dateTo: "Created To",
    targetDateFrom: "Target Date From",
    targetDateTo: "Target Date To",
  };

  const removeFilter = (key) => {
    const updatedFilters = { ...filters };
    delete updatedFilters[key];

    updateTicketsState({
      filters: updatedFilters,
      currentPage: 1,
    });
  };

  const convertStringToDateTime = (dateString) => {
    if (!dateString) return null;
    
    if (dateString instanceof Date) {
      return dateString;
    }

    const [datePart, timePart, ampm] = dateString.split(" ");

    const [year, month, day] = datePart.split("-").map(Number);

    let [hours, minutes] = timePart.split(":").map(Number);

    if (ampm === "PM" && hours !== 12) {
      hours += 12;
    }

    if (ampm === "AM" && hours === 12) {
      hours = 0;
    }
    return new Date(year, month - 1, day, hours, minutes);
  };

  return (
    <>
      <div className="space-y-5">
        {/* HEADER */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 py-3 sm:px-4">
          <div className="flex flex-col gap-3">
            {/* Header */}

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Left Section: Title + Dashboard */}
              <div className="flex items-center justify-between gap-3 sm:justify-start sm:gap-5 min-w-0">
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-2xl font-bold whitespace-nowrap">
                    Tickets List
                  </h1>

                  <p className="text-xs sm:text-sm text-gray-500 whitespace-nowrap">
                    Total Tickets: {totalRecords}
                  </p>
                </div>

             
              </div>

              {/* Right Section: Legend + Add Ticket */}
              <div className="flex items-center justify-between gap-3 sm:gap-5">
                {/* Status Legend */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-5">
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-200"></span>
                    <span className="text-xs sm:text-sm text-gray-600">
                      Late Resolved
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-green-200"></span>
                    <span className="text-xs sm:text-sm text-gray-600">
                      Resolved
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-yellow-200"></span>
                    <span className="text-xs sm:text-sm text-gray-600">
                      SLA Warning
                    </span>
                  </div>
                     {/* Dashboard Toggle */}
                <NavLink
                  to="/tickets/dashboard"
                  end
                  className="flex shrink-0 items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  <LayoutDashboard size={18} />
                  Dashboard
                </NavLink>
                </div>

                {/* Add Ticket */}
                {canAddTicket && (
                  <Link to="/tickets/create" className="shrink-0">
                    <button
                      type="button"
                      className="theme-btn whitespace-nowrap rounded-lg px-3 py-1.5 text-xs text-white hover:bg-gray-700 sm:px-4 sm:py-2 sm:text-sm"
                    >
                      + Add Ticket
                    </button>
                  </Link>
                )}
              </div>
            </div>

            {/* SLA Legend */}
          </div>
        </div>
        {/* TABLE */}
        <div className="bg-white rounded-xl border border-gray-500 shadow-sm overflow-hidden flex flex-col h-[75vh]">
          <div className="px-3 py-2 border-b border-gray-400 overflow-x-auto lg:overflow-visible">
            <div className="flex justify-between gap-3 min-w-max lg:min-w-0">
              {/* SEARCH */}
              <div className="relative w-fit  shrink-0">
                <input
                  className="border border-gray-200 px-3 py-2  rounded-lg md:w-full"
                  placeholder="Search Tickets..."
                  value={search}
                  onChange={(e) => {
                    updateTicketsState({
                      search: e.target.value,
                      currentPage: 1,
                    });
                  }}
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      updateTicketsState({
                        search: "",
                        currentPage: 1,
                      });
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-red-500"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* ACTIVE FILTER CHIPS */}
              {Object.keys(filters).length > 0 && (
                <div className="flex items-center mx-4 gap-2 shrink-0 max-w-[450px] overflow-x-auto overflow-y-hidden whitespace-nowrap px-2 py-1 scrollbar-thin">
                  {Object.entries(filters).map(([key, value]) => {
                    if (!value) return null;

                    return (
                      <div
                        key={key}
                        className="flex items-center gap-2 bg-slate-100 border border-slate-300 text-slate-700 px-3 py-1.5 rounded-full text-sm whitespace-nowrap shrink-0"
                      >
                        <span className="font-medium">
                          {filterLabels[key] || key}:
                        </span>

                        <span>
                          {Array.isArray(value) ? value.join(", ") : value}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeFilter(key)}
                          className="text-gray-500 hover:text-red-600 shrink-0"
                        >
                          <IoClose size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ACTIONS */}
              <div className="flex gap-2 shrink-0">
                <div className=" hidden md:flex flex-wrap gap-2 items-center">
                  {/* Ticket Creator Tabs */}
                  <div className="flex items-center gap-2">
                    {[
                      { label: "ALL", value: "all" },
                      { label: "CLIENTS TKT ", value: "Client" },
                      { label: "GPGS TKT", value: "Employee" },
                      { label: "TODAY'S TARGET", value: "todayTarget" },
                    ].map((tab) => (
                      <button
                        key={tab.value}
                        type="button"
                        onClick={() => {
                          setSelectedTicketTab(tab.value);
                          updateTicketsState({ currentPage: 1 });
                          setSelectedTickets(new Set());
                        }}
                        className={`flex cursor-pointer items-center font-bold gap-2 whitespace-nowrap rounded-lg border px-4 py-2 text-sm transition ${
                          selectedTicketTab === tab.value
                            ? tab.value === "Clients"
                              ? "border-green-300 bg-green-50 text-green-700"
                              : tab.value === "Employee"
                                ? "border-green-300 bg-green-50 text-green-700"
                                : "border-green-300 bg-green-50 text-green-700"
                            : "border-gray-300 text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleSelectedColoum}
                    className="border border-gray-300 px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap"
                  >
                    <i className="fas fa-download"></i>
                    Export{" "}
                    {selectedTickets.size > 0
                      ? `(${selectedTickets.size} selected)`
                      : "(All)"}
                  </button>

                  {selectedTickets.size > 0 && (
                    <span className="text-sm text-gray-600 whitespace-nowrap">
                      {selectedTickets.size} ticket(s) selected
                    </span>
                  )}
                </div>

                {Object.keys(filters).length > 0 && (
                  <button
                    onClick={handleReset}
                    className="border border-gray-300 px-4 py-2 rounded-lg text-red-500 flex items-center gap-2 whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}

                <button
                  onClick={() => setFilterOpen(true)}
                  className="border border-gray-300 px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap"
                >
                  <Filter size={16} />
                  Filters
                </button>
              </div>
            </div>
          </div>

          {/* TABLE CONTENT */}
          <div className="flex-1 overflow-auto">
            {/* ============================================================
        DESKTOP TABLE
    ============================================================ */}
            <div className="hidden md:block">
              <table className="w-max min-w-full">
                <thead className="sticky top-0 z-40 bg-gray-100 whitespace-nowrap">
                  <tr>
                    <th className="sticky  left-0  bg-gray-100 p-3 text-left shadow-md">
                      <input
                        type="checkbox"
                        checked={
                          apiData.length > 0 &&
                          apiData.every((ticket) =>
                            selectedTickets.has(ticket.ticketId),
                          )
                        }
                        onChange={handleSelectAll}
                        className="h-4 w-4 accent-gray-500 border-gray-300 rounded"
                      />
                    </th>
                    <th className="sticky  left-0  bg-gray-100 p-3 text-left shadow-md">
                      Ticket ID
                    </th>
                    <th className="p-3 text-left">Date Created</th>
                    <th className="p-3 text-left">Property Code</th>
                    <th className="p-3 text-left">Title</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-left">Department</th>
                    <th className="p-3 text-left">Priority</th>
                    <th className="p-3 text-center ">Attachment</th>
                    <th className="p-3 text-center">Customer Impacted</th>
                    <th className="p-3 text-center">Escalated</th>
                    <th className="p-3 text-center">Target Date</th>
                    <th className="p-3 text-left">Category</th>
                    <th className="p-3 text-left">Manager</th>
                    <th className="p-3 text-left">Ticket Manager</th>
                    <th className="p-3 text-left">Assignee</th>

                    <th className="p-3 text-left">Bed No</th>
                    <th className="p-3 text-left">Room No</th>
                    <th className="p-3 text-left">Created By</th>
                    {/* <th className="p-3 text-left">Updated By</th>
                    <th className="p-3 text-left">Updated Date Time</th> */}
                    <th className="p-3 text-left">workLogs</th>
                    <th className="p-3 text-left">Location</th>
                    {showActions && (
                      <th className="sticky right-0 bg-gray-100 p-3 text-center shadow-md">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                {isTicketData ? (
                  <TableSkeleton rows={20} columns={17} />
                ) : (
                  <tbody>
                    {apiData.length > 0 ? (
                      apiData.map((item) => (
                        <tr
                          key={item._id}
                          className="border-t border-gray-300 hover:bg-gray-50 whitespace-nowrap"
                        >
                          <td className="sticky left-0 z-20 bg-white p-3 shadow-md">
                            <input
                              type="checkbox"
                              checked={selectedTickets.has(item.ticketId)}
                              onChange={() => {
                                setSelectedTickets((prev) => {
                                  const newSet = new Set(prev);

                                  if (newSet.has(item.ticketId)) {
                                    newSet.delete(item.ticketId);
                                  } else {
                                    newSet.add(item.ticketId);
                                  }

                                  return newSet;
                                });
                              }}
                              className="h-4 w-4 accent-gray-500 border-gray-300 rounded "
                            />
                          </td>

                          <td
                            className={`sticky left-0 z-20 p-3 font-semibold  shadow-md ${(() => {
                              // Cancelled → White background
                              if (item.status === "Cancelled") {
                                return "bg-white text-black";
                              }
                              // Resolved late
                              if (item.lateResolved === "Yes") {
                                return "bg-red-200";
                              }

                              // Resolved on time
                              if (
                                item.status === "Resolved" ||
                                item.status === "Closed"
                              ) {
                                return "bg-green-200";
                              }

                              let slaHours = 0;

                              switch (item.priority?.toLowerCase()) {
                                case "low":
                                  slaHours = 72;
                                  break;

                                case "medium":
                                  slaHours = 48;
                                  break;

                                case "high":
                                  slaHours = 24;
                                  break;

                                case "critical":
                                  slaHours = 4;
                                  break;

                                default:
                                  return "text-black bg-white";
                              }

                              const createdDate = convertStringToDateTime(
                                item.dateCreated,
                              );

                              if (!createdDate) {
                                return "text-black";
                              }

                              const now = new Date();

                              const diffHours =
                                (now - new Date(createdDate)) /
                                (1000 * 60 * 60);

                              // 75% of SLA
                              const seventyFivePercentHours = slaHours * 0.75;

                              // 100% SLA crossed → RED
                              if (diffHours >= slaHours) {
                                return "bg-red-200";
                              }

                              // 75% SLA crossed → ORANGE
                              if (diffHours >= seventyFivePercentHours) {
                                return "bg-orange-200";
                              }

                              // Less than 75% SLA → BLACK
                              return "text-black bg-white";
                            })()}`}
                          >
                            {item.ticketId}
                          </td>

                          <td className="p-3">
                            {formatDateAndTime(new Date(item.dateCreated))}
                          </td>

                          <td className="p-3">
                            {item?.propertyId?.propertyCode}
                          </td>

                          <td className="p-3">
                            <div className="relative group w-72">
                              {/* Short title and description */}
                              <div className="font-medium truncate">
                                {item.title
                                  ? item.title.length > 25
                                    ? `${item.title.substring(0, 25)}...`
                                    : item.title
                                  : "N/A"}
                              </div>

                              <div className="text-xs text-gray-500 truncate">
                                {item.description
                                  ? item.description.length > 60
                                    ? `${item.description.substring(0, 60)}...`
                                    : item.description
                                  : "No Description"}
                              </div>

                              {/* Hover popup */}
                              <div
                                className="
                                    absolute left-0 top-full mt-2
                                     hidden group-hover:block
                                     w-122 max-w-[calc(100vw-2rem)]
                                      max-h-72 overflow-y-auto
                                      rounded-lg border border-gray-200
                                     bg-white shadow-xl p-4
                                          whitespace-normal wrap-break-word
                                           z-50
                                                "
                              >
                                <div className="text-sm font-semibold text-gray-900 mb-2 wrap-break-word">
                                  {item.title || "N/A"}
                                </div>

                                <div className="text-sm text-gray-600 whitespace-pre-wrap wrap-break-word leading-5">
                                  {item.description || "No Description"}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="p-3 text-center">
                            <span
                              className={`px-3 py-1 rounded-full text-sm ||
                                "bg-gray-100 text-gray-700"
                                }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="p-3">{item.department}</td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-1  text-sm  ||
                                "bg-gray-100 text-gray-700"
                                }`}
                            >
                              {item.priority}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="inline-flex">
                              <TableFilePreview files={item.attachment} />
                            </div>
                          </td>
                          <td className="p-3">{item.customerImpacted}</td>
                          <td className="p-3">{item.escalated}</td>
                          <td className="p-3">
                            {" "}
                            {formatDate(item.targetDate)}
                          </td>
                          <td className="p-3">{item.category}</td>
                          <td className="p-3">{item.manager}</td>
                          <td className="p-3">{item.ticketManager}</td>
                          <td className="p-3">{item.assignee}</td>

                          <td className="p-3">{item.bedNo}</td>
                          <td className="p-3">{item.roomNo}</td>
                          <td className="p-3">
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {item.createdByName || "-"}
                              </span>
                              <span className="text-xs text-gray-500">
                                {item.createdBy || "-"}
                              </span>
                            </div>
                          </td>
                          {/* <td className="p-3">
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {item.updatedByName || "-"}
                              </span>
                              <span className="text-xs text-gray-500">
                                {item.updatedById || "-"}
                              </span>
                            </div>
                          </td> */}
                          {/* <td className="p-3">{item.updatedDateTime}</td> */}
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
                                <div className="absolute right-0 top-4 hidden group-hover:block bg-white  shadow-xl rounded-lg p-3 w-80 max-h-62.5 overflow-y-auto text-xs z-50">
                                  {[...item.workLogs]
                                    .sort(
                                      (a, b) =>
                                        new Date(b.createdAt) -
                                        new Date(a.createdAt),
                                    )
                                    .map((log, index) => {
                                      const isClient = log.role === "Client";

                                      return (
                                        <div
                                          key={log._id || index}
                                          className={`flex mb-3 ${
                                            isClient
                                              ? "justify-start"
                                              : "justify-end"
                                          }`}
                                        >
                                          <div
                                            className={`max-w-[90%] rounded-lg px-2.5 py-2 ${
                                              isClient
                                                ? "bg-blue-50 border border-blue-200"
                                                : "bg-gray-50 border border-gray-200"
                                            }`}
                                          >
                                            <div className="text-gray-700 font-medium">
                                              {log.createdBy || "System"}

                                              <span className="mx-1">•</span>

                                              {formatDateAndTime(log.createdAt)}
                                            </div>

                                            <div className="mt-1 whitespace-pre-line break-words">
                                              {log.message}
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs text-gray-500">-</div>
                            )}
                          </td>
                          <td className="p-3">
                            {item?.propertyId?.propertyLocation}
                          </td>

                          {showActions && (
                            <td className="sticky right-0 z-20 bg-white p-3 shadow-md">
                              <div className="flex justify-center gap-2">
                                {/* View */}
                                {canViewTicket && (
                                  <Link
                                    to={`/tickets/edit/${item._id}`}
                                    state={{
                                      filters,
                                      search: debouncedSearch,
                                      selectedTicketTab,
                                    }}
                                  >
                                    <button className="p-2 bg-blue-100 rounded-lg hover:bg-blue-200">
                                      <Eye size={16} />
                                    </button>
                                  </Link>
                                )}

                                {/* Edit */}
                                {canEditTicket && (
                                  <Link
                                    to={`/tickets/edit/${item._id}`}
                                    state={{
                                      filters,
                                      search: debouncedSearch,
                                      selectedTicketTab,
                                    }}
                                  >
                                    <button className="p-2 bg-yellow-100 rounded-lg hover:bg-yellow-200">
                                      <Pencil size={16} />
                                    </button>
                                  </Link>
                                )}

                                {/* Delete */}
                                {canDeleteTicket && (
                                  <button
                                    onClick={() => handleDelete(item._id)}
                                    className="p-2 bg-red-100 rounded-lg hover:bg-red-200"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={10}>
                          <NoDataFound
                            title="No Tickets Found"
                            description="Try searching different keywords"
                          />
                        </td>
                      </tr>
                    )}
                  </tbody>
                )}
              </table>
            </div>

            {/* ============================================================
      MOBILE CARDS
  ============================================================ */}
            <div className="block md:hidden p-3">
              {isTicketData ? (
                <div className="space-y-3">
                  <TableSkeleton rows={5} columns={1} mobile />
                </div>
              ) : apiData.length > 0 ? (
                <div className="space-y-3">
                  {apiData.map((item) => (
                    <TicketMobileCard
                      key={item._id}
                      item={item}
                      selected={selectedTickets.has(item.ticketId)}
                      onSelect={() => {
                        setSelectedTickets((prev) => {
                          const newSet = new Set(prev);

                          if (newSet.has(item.ticketId)) {
                            newSet.delete(item.ticketId);
                          } else {
                            newSet.add(item.ticketId);
                          }

                          return newSet;
                        });
                      }}
                      canView={canViewTicket}
                      canEdit={canEditTicket}
                      canDelete={canDeleteTicket}
                      onDelete={() => handleDelete(item._id)}
                      filters={filters}
                      search={debouncedSearch}
                    />
                  ))}
                </div>
              ) : (
                <NoDataFound
                  title="No Tickets Found"
                  description="Try searching different keywords"
                />
              )}
            </div>
          </div>

          {/* PAGINATION */}
          <div className="border-t p-3 flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
            <span className="text-sm text-gray-500 text-center sm:text-left">
              Showing {(currentPage - 1) * rowsPerPage + 1} -{" "}
              {Math.min(currentPage * rowsPerPage, totalRecords)} of{" "}
              {totalRecords}
            </span>

            <div className="flex justify-center sm:justify-end w-full sm:w-auto">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => {
                  updateTicketsState({
                    currentPage: page,
                  });
                }}
              />
            </div>
          </div>
        </div>
      </div>
      <TicketsFilter
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        apiData={apiData}
        onApply={(data) => {
          updateTicketsState({
            filters: data,
            currentPage: 1,
          });
        }}
        handleReset={handleReset}
        initialFilters={filters}
        resetTrigger={resetTrigger}
      />
      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete Ticket"
        message="Are you sure you want to delete this Ticket? This action cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteId(null);
        }}
      />

      <ExportDrawer
        isOpen={showColumnSelector}
        onClose={() => setShowColumnSelector(false)}
        fullHeaders={fullHeaders}
        selectedColumns={selectedColumns}
        setSelectedColumns={setSelectedColumns}
        selectedTickets={selectedTickets}
        totalTickets={apiData.length}
        onExport={handleExport}
        isExporting={isExporting}
        onExportPDF={handleExportPDF}
        // onExportHindiPDF={handleExportHindiPDF}
        isExportingCSV={isExportingCSV}
        isExportingPDF={isExportingPDF}
      />
    </>
  );
};

export default TicketsList;