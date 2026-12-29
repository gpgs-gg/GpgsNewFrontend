import { useState, useMemo, useEffect, useRef } from "react";
import { Pencil, Filter, Info, FileText, Download } from "lucide-react";
import { Link } from "react-router-dom";
import Pagination from "../common/Pagination";
import NoDataFound from "../common/NoDataFound";
import useDebounce from "../hooks/useDebounce";
import {
  useClients,
  useGenerateMonthlyRentForAllClient,
  useGenerateSingleClientMonthlyRent,
  useRentGenerationLogs,
  useEnableClientLogin,
  exportMissingClientDocuments,
} from "./services";
import ClientMobileCard from "./ClientMobileCard";
import usePersistedFilters from "../hooks/usePersistedFilters";
import { AsyncPaginate } from "react-select-async-paginate";
import { formatDate } from "../../utils/dateFormatter";
import { toast } from "react-toastify";
import { FaEllipsisV } from "react-icons/fa";
import BedShiftModal from "./BedShiftModal";
import BedHistoryModal from "./BedHistoryModal";
import ClientsFilter from "./ClientsFilter";
import ClientVacationModal from "./ClientVacationModal";
import { useAuthorization } from "../../context/AuthorizationContext";
import TableSkeleton from "../common/TableSkelton";
import { useAuth } from "../../context/authContext";
import RentGenerationLogPopup from "./RentGenerationLogPopup";
import Loader from "../common/Loader";
import { Play, File } from "lucide-react";
import { TableFilePreview } from "../common/FilePreview";
import { IoClose } from "react-icons/io5";
const ClientsTable = () => {
  const { canAdd, canEdit, canDelete, canSingleView } = useAuthorization();
  const { user } = useAuth();
  const canAddClient = canAdd("clients");
  const canEditClient = canEdit("clients");
  const canDeleteClient = canDelete("clients");
  const canViewClient = canSingleView("clients");
  //console.log("caneditclient", canEditClient, canDeleteClient, canViewClient);
  const showActions = canViewClient || canEditClient || canDeleteClient;
  const [search, setSearch] = useState(() => {
    return sessionStorage.getItem("clients_search") || "";
  });
  const [enablingClientId, setEnablingClientId] = useState(null);
  const [generatingRentClientId, setGeneratingRentClientId] = useState(null);
  const [previewFiles, setPreviewFiles] = useState([]);
  const { mutate: enableClientLogin, isPending: isEnablingClientLogin } =
    useEnableClientLogin();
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

  useEffect(() => {
    if (search.trim()) {
      sessionStorage.setItem("clients_search", search);
    } else {
      sessionStorage.removeItem("clients_search");
    }
  }, [search]);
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
  };
  const {
    filters,
    setFilters,
    removeFilter: removePersistedFilter,
    resetFilters,
  } = usePersistedFilters("clients_filters", DEFAULT_CLIENT_FILTERS);

  const [openMenuId, setOpenMenuId] = useState(null);
  const [showBedShiftModal, setShowBedShiftModal] = useState(false);
  const [showClientVacationModal, setShowClientVacationModal] = useState(false);
  const [showBedHistoryModal, setShowBedHistoryModal] = useState(false);
  const [selectedRentLog, setSelectedRentLog] = useState(null);
  const [selectedClient, setSelectedClient] = useState();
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
    return Object.entries(filters).some(
      ([key, value]) =>
        key !== "sortByCurrentDues" &&
        value !== "" &&
        value !== null &&
        value !== undefined
    );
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
  const { data: clients, isPending: isClients } = useClients({
    page: currentPage,
    limit: rowsPerPage,
    search: debouncedSearch,
    filters: apiFilters,
  });

  const { mutate: generateMonthlyRent, isPending: isGeneratingRent } =
    useGenerateSingleClientMonthlyRent();

  const {
    mutate: generateMonthlyRentForAllClient,
    isPending: isGeneratingRentAllClients,
  } = useGenerateMonthlyRentForAllClient();

  const {
    data: rentGenerationLogsResponse,
    isLoading: isRentGenerationLogsLoading,
    isError: isRentGenerationLogsError,
  } = useRentGenerationLogs();

  const handleGenerateMonthlyRent = (clientId) => {
    setGeneratingRentClientId(clientId);
    generateMonthlyRent(clientId, {
      onSuccess: (response) => {
        toast.dismiss();

        const message =
          response?.message ||
          response?.data?.message ||
          response?.data?.data?.message ||
          "Monthly rent generated successfully";

        toast.success(message);
        setGeneratingRentClientId(null);
      },

      onError: (error) => {
        toast.dismiss();

        toast.error(
          error?.response?.data?.message ||
          error?.message ||
          "Failed to generate monthly rent",
        );
        setGeneratingRentClientId(null);
      },
    });
  };

  const handleGenerateMonthlyRentForAllClients = () => {
    generateMonthlyRentForAllClient(undefined, {
      onSuccess: (data) => {
        toast.dismiss();

        toast.success(
          <div className="text-left space-y-1">
            <div>
              <strong>Success:</strong> {String(data?.success)}
            </div>

            <div>
              <strong>Inserted Count:</strong> {data?.insertedCount ?? 0}
            </div>

            <div>
              <strong>Failed Count:</strong> {data?.failedCount ?? 0}
            </div>

            <div>
              <strong>Total:</strong> {data?.total ?? 0}
            </div>

            <div>
              <strong>Message:</strong>{" "}
              {data?.message || "Monthly rent generation completed"}
            </div>
          </div>,
          {
            duration: 5000,
          },
        );
      },

      onError: (error) => {
        toast.dismiss();

        toast.error(
          error?.response?.data?.message || "Failed to generate monthly rent",
        );
      },
    });
  };

  // Safely get bookings data
  const bookings = clients?.data || [];

  const totalPages = clients?.totalPages || 1;

  const totalRecords = clients?.totalRecords || 0;
  const totalActiveClientCount = clients?.totalActiveClientCount || 0;
  const monthlyRentTotalAmount = clients?.monthlyRentTotalAmount || 0;
  const depositTotalAmount = clients?.depositTotalAmount || 0;
  const currentDueTotalAmount = clients?.currentDueTotalAmount || 0;

  const formatAmount = (amount) =>
    Number(amount).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });

  const paginatedData = bookings;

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
    sessionStorage.removeItem("clients_search");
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
      setOpenMenuId(null);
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

  const handleEnableClientLogin = (item) => {
    const bookingId = item?.bookingId?._id || item?.bookingId;
    setEnablingClientId(item._id);
    enableClientLogin(bookingId, {
      onSuccess: (response) => {
        toast.dismiss();
        toast.success(response?.message || "Client login enabled successfully");
      },
      onError: (error) => {
        toast.error(
          error?.response?.data?.message || "Failed to enable client login",
        );
      },
      onSettled: () => {
        setEnablingClientId(null);
      },
    });
  };

const [isExportingDocs, setIsExportingDocs] = useState(false);

const handleExportMissingDocs = async () => {
  try {
    setIsExportingDocs(true);

    await exportMissingClientDocuments();

    toast.success("Missing documents CSV downloaded successfully");
  } catch (error) {
    console.error("Export Missing Docs Error:", error);

    toast.error(
      error?.response?.data?.message ||
        "Failed to export missing documents"
    );
  } finally {
    setIsExportingDocs(false);
  }
};

  return (
    <>
      <div className="space-y-5">

   {/* HEADER */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 py-2">
          <div className="flex justify-between items-center">
            <div className="flex gap-6">
              <div>
                <h1 className="text-xl md:text-2xl font-bold uppercase">
                  Client Master
                </h1>
                <p className="text-sm text-gray-500">Manage all clients</p>
              </div>
              {/* CLIENT SUMMARY */}
           


            </div>

         
<div className="flex items-center gap-2 flex-wrap justify-end">

  {/* Export Missing Documents */}
                {user?.role?.toLowerCase() === "admin" && (
  <button
    type="button"
    onClick={handleExportMissingDocs}
    disabled={isExportingDocs}
    className="flex items-center gap-2 rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm font-semibold text-green-700 hover:bg-green-100 disabled:opacity-50"
  >
    {isExportingDocs ? (
      <Loader />
    ) : (
      <Download size={17} />
    )}

    {isExportingDocs ? "Exporting..." : "Export Missing Docs"}
  </button>
  )}

  {/* Rent Generation Logs */}
  <button
    type="button"
    onClick={() =>
      setSelectedRentLog(rentGenerationLogsResponse?.data)
    }
    className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-100"
  >
    Rent Generation Logs
  </button>

</div>

            
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
  {/* Active Clients */}
  <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
    <p className="text-[11px] font-medium text-gray-500">
      Active Clients
    </p>
    <h3 className="text-base font-bold text-gray-800 mt-0.5">
      {totalActiveClientCount.toLocaleString("en-IN")}
    </h3>
  </div>

  {/* Monthly Rent */}
  <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
    <p className="text-[11px] font-medium text-gray-500">
      Monthly Rent
    </p>
    <h3 className="text-base font-bold text-gray-800 mt-0.5">
      ₹{formatAmount(monthlyRentTotalAmount)}
    </h3>
  </div>

  {/* Deposit */}
  <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
    <p className="text-[11px] font-medium text-gray-500">
      Deposit Total
    </p>
    <h3 className="text-base font-bold text-gray-800 mt-0.5">
      ₹{formatAmount(depositTotalAmount)}
    </h3>
  </div>

  {/* Current Due */}
  <div className="rounded-lg border border-red-100 bg-red-50/50 px-3 py-2">
    <p className="text-[11px] font-medium text-gray-500">
      Current Due
    </p>
    <h3 className="text-base font-bold text-red-600 mt-0.5">
      ₹{formatAmount(currentDueTotalAmount)}
    </h3>
  </div>
</div>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">
          {/* SEARCH */}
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
                      sessionStorage.removeItem("clients_search");
                      setCurrentPage(1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-red-500"
                  >
                    ✕
                  </button>
                )}
              </div>

             {/* FILTER CHIPS */}
              {/* ACTIVE FILTER CHIPS */}
              {Object.entries(filters).some(
                ([key, value]) =>
                  key !== "propertyCode" &&
                  value !== "" &&
                  value !== null &&
                  value !== undefined,
              ) && (
                <div className="flex items-center mx-2 gap-2 shrink-0 max-w-[450px] overflow-x-auto overflow-y-hidden whitespace-nowrap px-2 py-1 scrollbar-thin">
                  {Object.entries(filters).map(([key, value]) => {
                    if (
                      key === "propertyCode" ||
                      value === "" ||
                      value === null ||
                      value === undefined
                    ) {
                      return null;
                    }

                    return (
                      <div
                        key={key}
                        className="flex items-center gap-2 bg-slate-100 border border-slate-300 text-slate-700 px-3 py-1.5 rounded-full text-sm whitespace-nowrap shrink-0"
                      >
                        <span className="font-medium">
                          {filterLabels[key] || key}:
                        </span>

                        <span>
                          {key === "loginEnabled"
                            ? value === true || value === "true"
                              ? "Enabled"
                              : "Disabled"
                            : Array.isArray(value)
                              ? value.join(", ")
                              : key === "propertyId"
                                ? filters.propertyCode || value
                                : value}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeFilter(key)}
                          className="text-gray-500 hover:text-red-600 shrink-0"
                          aria-label={`Remove ${filterLabels[key] || key} filter`}
                        >
                          <IoClose size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}  
              {/* RESET AND ACTION BUTTONS */}
              <div className="flex w-full flex-wrap items-center gap-2 lg:ml-auto lg:w-auto lg:shrink-0">
                {(hasActiveFilters ||
                  fnfClosedFilter ||
                  fnfCancelledFilter) && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="flex-1 rounded-lg border border-red-200 px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 sm:flex-none"
                    >
                      Reset
                    </button>
                  )}

                {user?.role?.toLowerCase() === "admin" && (
                  <button
                    type="button"
                    onClick={handleGenerateMonthlyRentForAllClients}
                    disabled={isGeneratingRentAllClients}
                    className="theme-btn flex-1 justify-center whitespace-nowrap sm:flex-none"
                  >
                    {isGeneratingRentAllClients ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader />
                        <span>Please Wait...</span>
                      </span>
                    ) : (
                      "Generate Monthly Rent"
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setFnfClosedFilter((prev) => {
                      const next = !prev;

                      if (next) {
                        setFnfCancelledFilter(false);
                      }

                      return next;
                    });

                    setCurrentPage(1);
                  }}
                  className={`flex-1 whitespace-nowrap rounded-lg border px-3 py-2.5 text-sm font-medium transition sm:flex-none ${fnfClosedFilter
                    ? "border-green-300 bg-green-50 text-green-700"
                    : "border-gray-300 text-gray-700 hover:bg-gray-50"
                    }`}
                >
                  F&F Closed List
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFnfCancelledFilter((prev) => {
                      const next = !prev;

                      if (next) {
                        setFnfClosedFilter(false);
                      }

                      return next;
                    });

                    setCurrentPage(1);
                  }}
                  className={`flex-1 whitespace-nowrap rounded-lg border px-3 py-2.5 text-sm font-medium transition sm:flex-none ${fnfCancelledFilter
                    ? "border-red-300 bg-red-50 text-red-700"
                    : "border-gray-300 text-gray-700 hover:bg-gray-50"
                    }`}
                >
                  Cancelled
                </button>

                <button
                  type="button"
                  onClick={() => setFilterOpen(true)}
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 sm:flex-none"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Filter size={16} />
                    Filters
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden">
            {/* MOBILE CARD VIEW */}
            <div className="h-full space-y-3 overflow-y-auto bg-slate-50 p-3 md:hidden">
              {isClients ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="mb-4 h-5 w-2/3 rounded bg-slate-200" />
                    <div className="mb-3 grid grid-cols-2 gap-3">
                      <div className="h-14 rounded-lg bg-slate-100" />
                      <div className="h-14 rounded-lg bg-slate-100" />
                    </div>
                    <div className="mb-2 h-4 w-full rounded bg-slate-100" />
                    <div className="h-4 w-3/4 rounded bg-slate-100" />
                  </div>
                ))
              ) : paginatedData?.length > 0 ? (
                paginatedData.map((item) => (
                  <ClientMobileCard
                    key={item._id}
                    item={item}
                    user={user}
                    canEditClient={canEditClient}
                    canViewClient={canViewClient}
                    generatingRentClientId={generatingRentClientId}
                    enablingClientId={enablingClientId}
                    handleGenerateMonthlyRent={handleGenerateMonthlyRent}
                    handleEnableClientLogin={handleEnableClientLogin}
                    setSelectedClient={setSelectedClient}
                    setShowBedShiftModal={setShowBedShiftModal}
                    setShowClientVacationModal={setShowClientVacationModal}
                    setShowBedHistoryModal={setShowBedHistoryModal}
                    setEditingVacation={setEditingVacation}
                  />
                ))
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-12">
                  <NoDataFound
                    title="No Clients Found"
                    description="No client records available"
                  />
                </div>
              )}
            </div>

            {/* DESKTOP TABLE - KEEP EXISTING TABLE MARKUP */}
            <div className="hidden h-full overflow-auto md:block">
              <table className="w-full whitespace-nowrap border-collapse">
                <thead className="sticky top-0 bg-gray-100 z-20">
                  <tr>
                    {/* <th className="p-3 text-center whitespace-nowrap">
                      Sr No.
                    </th> */}
                    <th className="p-2 text-center whitespace-nowrap">
                      Status
                    </th>
                    <th className="p-2 text-center whitespace-nowrap">
                      Stay Type
                    </th>

                    <th className="p-2 text-center whitespace-nowrap">
                      P.Info
                    </th>

                    <th className="p-2 text-center whitespace-nowrap">
                      Client Name
                    </th>

                    <th className="p-2 text-center whitespace-nowrap">
                      Contact No
                    </th>

                    <th className="p-2 text-center whitespace-nowrap">
                      Property
                    </th>
                    <th className="p-2 text-center whitespace-nowrap">
                      Room / <span className="font-end">Bed</span>
                    </th>

                    <th className="p-2 text-center whitespace-nowrap">
                      Rent DOJ
                    </th>
                    <th className="p-2 text-center whitespace-nowrap">EBDOJ</th>

                    <th className="p-2 text-center whitespace-nowrap">
                      Monthly Rent
                    </th>

                    <th className="p-2 text-center whitespace-nowrap">
                      Deposit
                    </th>
                    <th className="p-2 text-center whitespace-nowrap">
                      Current Due
                    </th>

                    <th className="p-2 text-center whitespace-nowrap">
                      Parking Charges
                    </th>
                    <th className="p-2 text-center whitespace-nowrap">NSD</th>
                    <th className="p-2 text-center whitespace-nowrap">NLD</th>
                    <th className="p-2 text-center whitespace-nowrap">CVD</th>

                    <th className="p-2 text-center whitespace-nowrap">
                      Vacations
                    </th>
                    <th className="p-2 text-center whitespace-nowrap">
                      Login Enabled
                    </th>
                    <th className="p-2 text-center whitespace-nowrap">Docs</th>
                    {/* <th className="p-3 text-center whitespace-nowrap">
                      Total Amount
                    </th>

                    <th className="p-3 text-center whitespace-nowrap">
                      Advance Amount
                    </th>

                    <th className="p-3 text-center whitespace-nowrap">
                      Balance Amount
                    </th> */}

                    {/* Sticky Header */}
                    {showActions && (
                      <th className="p-2 text-center sticky right-0 bg-gray-100 z-80 min-w-[120px] shadow-[-4px_0_6px_rgba(0,0,0,0.1)] whitespace-nowrap">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                {isClients ? (
                  <TableSkeleton rows={20} columns={20} />
                ) : (
                  <tbody>
                    {paginatedData?.length > 0 ? (
                      paginatedData.map((item, index) => {
                        const totalAmount =
                          (item?.bedId?.monthlyRent || 0) +
                          (item?.bedId?.depositAmount || 0) +
                          (item?.processingFees || 0) +
                          (item?.parkingCharges || 0);

                        // const bookingAmount =
                        //   item?.advanceAmount || 0;

                        // const balanceAmount =
                        //   totalAmount - bookingAmount;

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
                            <td className="p-2 text-center">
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
                                      statusFullForm[status.text] || status.text
                                    }
                                    className={`px-2.5 py-1 rounded-full text-sm font-semibold cursor-help ${status.className}`}
                                  >
                                    {status.text}
                                  </span>
                                );
                              })()}
                            </td>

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

                            {/* Client Name */}
                            <td className="p-1 text-center">
                              <>
                                {item.stayType === "T. Booked" &&
                                  item.permanentBooking ? (
                                  <div className="relative group inline-block">
                                    <Info
                                      size={18}
                                      className="text-indigo-600 cursor-pointer hover:text-indigo-800 transition-colors"
                                    />

                                    {/* Hover Details */}
                                    <div className="absolute left-0 top-full hidden group-hover:block z-50 w-80">
                                      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl">
                                        {/* Header */}
                                        <div className="flex items-center justify-between bg-gray-50 px-4 py-1 border-b border-gray-200">
                                          <div>
                                            <p className="text-sm font-semibold text-gray-900">
                                              Permanent Booking
                                            </p>
                                            <p className="text-xs text-gray-500 mt-0.5">
                                              Property & room details
                                            </p>
                                          </div>

                                          <span className="rounded-md bg-green-50 px-2 py-1 text-[11px] font-medium text-green-700 border border-green-100">
                                            Permanent
                                          </span>
                                        </div>

                                        {/* Details */}
                                        <div className="px-4 py-3">
                                          <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                                            {/* Property */}
                                            <div className="flex items-center justify-between border-b border-gray-100 py-2">
                                              <span className="text-xs font-medium text-gray-500">
                                                Property
                                              </span>
                                              <span className="ml-4 text-sm font-semibold text-gray-900">
                                                {item.permanentBooking
                                                  ?.propertyCode || "-"}
                                              </span>
                                            </div>

                                            {/* Room */}
                                            <div className="flex items-center justify-between border-b border-gray-100 py-2">
                                              <span className="text-xs font-medium text-gray-500">
                                                Room No
                                              </span>
                                              <span className="ml-4 text-sm font-medium text-gray-900">
                                                {item.permanentBooking
                                                  ?.roomNo || "-"}
                                              </span>
                                            </div>

                                            {/* Bed */}
                                            <div className="flex items-center justify-between border-b border-gray-100 py-2">
                                              <span className="text-xs font-medium text-gray-500">
                                                Bed No
                                              </span>
                                              <span className="ml-4 text-sm font-medium text-gray-900">
                                                {item.permanentBooking?.bedNo ||
                                                  "-"}
                                              </span>
                                            </div>

                                            {/* DOJ */}
                                            <div className="flex items-center justify-between border-b border-gray-100 py-2">
                                              <span className="text-xs font-medium text-gray-500">
                                                DOJ
                                              </span>
                                              <span className="ml-4 text-sm font-medium text-gray-900">
                                                {item?.permanentBooking?.clientDoj
                                                  ? formatDate(item?.permanentBooking?.clientDoj)
                                                  : "-"}
                                              </span>
                                            </div>

                                            {/* Monthly Rent */}
                                            <div className="flex items-center justify-between border-b border-gray-100 py-2">
                                              <span className="text-xs font-medium text-gray-500">
                                                Monthly Rent
                                              </span>
                                              <span className="ml-4 text-sm font-semibold text-gray-900">
                                                ₹
                                                {Number(
                                                  item.permanentBooking
                                                    ?.monthlyRent || 0,
                                                ).toLocaleString("en-IN")}
                                              </span>
                                            </div>

                                            {/* Deposit */}
                                            <div className="flex items-center justify-between border-b border-gray-100 py-2">
                                              <span className="text-xs font-medium text-gray-500">
                                                Deposit
                                              </span>
                                              <span className="ml-4 text-sm font-semibold text-gray-900">
                                                ₹
                                                {Number(
                                                  item.permanentBooking
                                                    ?.depositAmount || 0,
                                                ).toLocaleString("en-IN")}
                                              </span>
                                            </div>
                                          </div>
                                        </div>

                                        {/* Footer */}
                                        <div className="border-t border-gray-100 bg-gray-50 px-4 py-2">
                                          <p className="text-[11px] text-gray-400">
                                            Booking property information
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  ""
                                )}
                              </>
                            </td>

                            <td className="p-3 font-bold items-center">
                              {item.fullName || "-"}
                            </td>
                            {/* Status */}

                            {/* Contact No */}
                            <td className="p-3 whitespace-nowrap">
                              {item.callingNo === item.whatsappNo ? (
                                item.callingNo || "-"
                              ) : (
                                <>
                                  {item.callingNo}
                                  <br />
                                  {/* {item.whatsappNo} */}
                                </>
                              )}
                            </td>

                            {/* Property */}
                            <td className="p-3">
                              {item.propertyId?.propertyCode || "-"}
                            </td>

                            {/* Room No */}
                            <td className="p-3">
                              <span className="">
                                {item.bedId?.roomNo || "-"}
                              </span>{" "}
                              /{" "}
                              <span className="font-bold">
                                {item.bedId?.bedNo || "-"}
                              </span>
                            </td>

                            {/* Bed No */}
                            {/* <td className="p-3">{item.bedId?.bedNo || "-"}</td> */}

                            {/* Rent Start Date */}
                            <td className="p-3">
                              {item.clientDoj
                                ? formatDate(item.clientDoj)
                                : "-"}
                            </td>
                            <td className="p-3">
                              {item.ebDoj ? formatDate(item.ebDoj) : "-"}
                            </td>

                            {/* Monthly Rent */}
                            <td className="p-3">
                              ₹
                              {(item?.bedId?.monthlyRent || 0).toLocaleString(
                                "en-IN",
                              )}
                            </td>

                            {/* Deposit */}
                            <td className="p-3">
                              ₹
                              {(item?.bedId?.depositAmount || 0).toLocaleString(
                                "en-IN",
                              )}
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

                            {/* Parking Charges */}
                            <td className="p-3">
                              ₹
                              {(item?.parkingCharges || 0).toLocaleString(
                                "en-IN",
                              )}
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

                            <td className="p-3">
                              <div className="relative group inline-flex">
                                <button
                                  type="button"
                                  className="w-8 h-8 flex items-center justify-center rounded-full
               text-blue-600 hover:bg-blue-50 transition"
                                >
                                  <Info size={17} />
                                </button>

                                <div
                                  className="absolute  top-full left-1/2 -translate-x-1/2 mt-[-20]
               hidden group-hover:block z-50 w-[350px]"
                                >
                                  <div
                                    className="bg-white border border-gray-200 rounded-xl
                 shadow-xl overflow-auto p-2 text-sm max-h-[30vh]"
                                  >
                                    {/* Header */}

                                    {item.vacations?.filter(
                                      (vacation) =>
                                        vacation.vacationStartDate1 ||
                                        vacation.vacationLastDate1 ||
                                        vacation.vacationStartDate2 ||
                                        vacation.vacationLastDate2,
                                    ).length > 0 ? (
                                      <div className="space-y-3">
                                        {item.vacations
                                          .filter(
                                            (vacation) =>
                                              vacation.vacationStartDate1 ||
                                              vacation.vacationLastDate1 ||
                                              vacation.vacationStartDate2 ||
                                              vacation.vacationLastDate2,
                                          )
                                          .map((vacation, index) => (
                                            <div
                                              key={vacation._id || index}
                                              className="border border-gray-200 rounded-lg overflow-hidden"
                                            >
                                              {/* Month Header */}
                                              <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-b border-gray-200">
                                                <span className="font-semibold text-gray-700">
                                                  {new Date(
                                                    vacation.year,
                                                    vacation.month - 1,
                                                  ).toLocaleString("en-IN", {
                                                    month: "long",
                                                    year: "numeric",
                                                  })}
                                                </span>

                                                {/* Edit Button */}
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setEditingVacation(
                                                      vacation,
                                                    );
                                                    setSelectedClient(item);
                                                    setShowClientVacationModal(
                                                      true,
                                                    );
                                                  }}
                                                  className="flex items-center gap-1 px-2.5 py-1
                                                    text-xs font-medium text-blue-600
                                                   border border-blue-200 rounded-md
                                                    hover:bg-blue-50 transition"
                                                >
                                                  <Pencil size={13} />
                                                </button>
                                              </div>

                                              {/* Vacation Details */}
                                              <div className="p-3 space-y-2">
                                                {/* Vacation 1 */}
                                                {(vacation.vacationStartDate1 ||
                                                  vacation.vacationLastDate1) && (
                                                    <div className="flex items-center gap-5">
                                                      <span className="font-medium text-gray-700">
                                                        Vacation 1
                                                      </span>

                                                      <span className="text-gray-600">
                                                        {vacation.vacationStartDate1
                                                          ? formatDate(
                                                            vacation.vacationStartDate1,
                                                          )
                                                          : "-"}{" "}
                                                        <span className="text-gray-400">
                                                          →
                                                        </span>{" "}
                                                        {vacation.vacationLastDate1
                                                          ? formatDate(
                                                            vacation.vacationLastDate1,
                                                          )
                                                          : "-"}
                                                      </span>
                                                    </div>
                                                  )}

                                                {/* Vacation 2 */}
                                                {(vacation.vacationStartDate2 ||
                                                  vacation.vacationLastDate2) && (
                                                    <div className="flex items-center gap-5">
                                                      <span className="font-medium text-gray-700">
                                                        Vacation 2
                                                      </span>

                                                      <span className="text-gray-600">
                                                        {vacation.vacationStartDate2
                                                          ? formatDate(
                                                            vacation.vacationStartDate2,
                                                          )
                                                          : "-"}{" "}
                                                        <span className="text-gray-400">
                                                          →
                                                        </span>{" "}
                                                        {vacation.vacationLastDate2
                                                          ? formatDate(
                                                            vacation.vacationLastDate2,
                                                          )
                                                          : "-"}
                                                      </span>
                                                    </div>
                                                  )}
                                              </div>
                                              {/* Vacation Comments */}
                                              <div className="max-h-40 text-[5px] overflow-y-auto space-y-2 pr-1 p-5 border border-gray-200 rounded">
                                                {vacation.vacationComments
                                                  ?.slice()
                                                  .reverse()
                                                  .map(
                                                    (comment, commentIndex) => (
                                                      <div
                                                        key={
                                                          comment._id ||
                                                          commentIndex
                                                        }
                                                        className="text-sm text-gray-700 border-b border-gray-100 pb-2"
                                                      >
                                                        <span className="font-semibold text-xs text-gray-600">
                                                          [
                                                          {comment.createdAt
                                                            ? new Date(
                                                              comment.createdAt,
                                                            ).toLocaleString(
                                                              "en-IN",
                                                              {
                                                                day: "2-digit",
                                                                month:
                                                                  "short",
                                                                year: "numeric",
                                                                hour: "2-digit",
                                                                minute:
                                                                  "2-digit",
                                                                hour12: true,
                                                              },
                                                            )
                                                            : "-"}
                                                          ]
                                                        </span>{" "}
                                                        <span className="font-medium text-xs text-gray-800">
                                                          {comment.createdBy ||
                                                            "-"}
                                                        </span>{" "}
                                                        - {comment.message}
                                                      </div>
                                                    ),
                                                  )}
                                              </div>
                                            </div>
                                          ))}
                                      </div>
                                    ) : (
                                      <div className="text-gray-500 text-center py-3">
                                        No vacation records found
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td
                              className={`p-3 font-semibold ${item.loginEnabled
                                ? "text-green-600"
                                : "text-red-600"
                                }`}
                            >
                              {item.loginEnabled ? "Enabled" : "Disabled"}
                            </td>
                            {/* Total Amount */}
                            {/* <td className="p-3 font-medium">
                            ₹
                            {totalAmount.toLocaleString(
                              "en-IN"
                            )}
                          </td> */}

                            {/* Advance Amount */}
                            {/* <td className="p-3 text-green-600 font-medium">
                            ₹
                            {bookingAmount.toLocaleString(
                              "en-IN"
                            )}
                          </td> */}

                            {/* Balance Amount */}
                            {/* <td className="p-3 text-red-600 font-medium">
                            ₹
                            {balanceAmount.toLocaleString(
                              "en-IN"
                            )}
                          </td> */}
                            <td className="p-3">
                              <div className="flex ">
                                {[
                                  { label: "Photo", docs: item.photo },
                                  { label: "Aadhaar", docs: item.aadhaarCard },
                                  { label: "PAN", docs: item.pan },
                                  {
                                    label: "College ID",
                                    docs: item.collegeIdentification,
                                  },
                                  {
                                    label: "Company ID",
                                    docs: item.companyIdentification,
                                  },
                                  {
                                    label: "Rental Agreement",
                                    docs: item.clientRentalAgreement,
                                  },
                                  {
                                    label: "Police NOC",
                                    docs: item.clientPoliceNOC,
                                  },
                                  {
                                    label: "Attachments",
                                    docs: item.attachments,
                                  },
                                ].map(({ label, docs }) => {
                                  if (
                                    !docs ||
                                    (Array.isArray(docs) && docs.length === 0)
                                  )
                                    return null;

                                  return (
                                    <div key={label} className="min-w-0">
                                      {/* <p className="text-xs font-semibold text-gray-600 mb-1">
                                        {label}
                                      </p> */}

                                      <TableFilePreview files={docs} />
                                    </div>
                                  );
                                })}
                              </div>
                            </td>

                            <td
                              className={`p-3 sticky right-0 bg-white ${openMenuId === item._id ? "z-[9999]" : ""
                                } shadow-[-4px_0_6px_rgba(0,0,0,0.05)]`}
                            >
                              <div className="flex justify-center gap-2">
                                {canViewClient && (
                                  <Link
                                    to={`/rent-ledger/client/${item?._id}`}
                                    className="w-full flex items-center gap-1 px-2 py-1 rounded-lg border border-gray-300 hover:border-gray-800 text-left"
                                  >
                                    <span>💰</span>
                                    <span>Rent</span>
                                  </Link>
                                )}

                                {user?.role?.toLowerCase() === "admin" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleGenerateMonthlyRent(item?._id)
                                    }
                                    disabled={
                                      generatingRentClientId === item._id
                                    }
                                    className="w-full flex items-center justify-center gap-2 px-2 py-1 rounded-lg border border-gray-300 hover:border-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    {generatingRentClientId === item._id ? (
                                      <span className="flex items-center gap-2">
                                        <Loader />
                                      </span>
                                    ) : (
                                      <>
                                        <span>💰</span>
                                        <span>GEN</span>
                                      </>
                                    )}
                                  </button>
                                )}

                                {user?.role?.toLowerCase() === "admin" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleEnableClientLogin(item)
                                    }
                                    disabled={enablingClientId === item._id}
                                    className="w-full flex items-center gap-1 px-2 py-1 rounded-lg border border-gray-300 hover:border-gray-800 text-left"
                                  >
                                    {enablingClientId === item._id ? (
                                      <span className="flex items-center gap-2">
                                        <Loader />
                                        <span>Please wait...</span>
                                      </span>
                                    ) : (
                                      "Enable Login"
                                    )}
                                  </button>
                                )}

                                {showActions && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenMenuId(
                                        openMenuId === item._id
                                          ? null
                                          : item._id,
                                      );
                                    }}
                                    className={`p-2 rounded-md transition-colors ${openMenuId === item._id
                                      ? "bg-blue-100 text-blue-600"
                                      : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                                      }`}
                                  >
                                    <FaEllipsisV />
                                  </button>
                                )}
                                {openMenuId === item._id && (
                                  <div className="absolute right-33 top-0 mt-2 w-fit bg-white font-bold border border-gray-300 rounded-lg shadow-xl z-9999">

                                    {/* {canEditClient &&
                                      item?.bookingType !== "Daily" &&
                                      !item.noticeStartDate && (
                                        <>
                                          <button
                                            onClick={() => {
                                              setSelectedClient(item);
                                              setShowBedShiftModal(true);
                                              setOpenMenuId(null);
                                            }}
                                            className="w-full flex items-center gap-1 px-4 py-3 border-b border-gray-300 hover:bg-gray-100 text-left"
                                          >
                                            <span>🛏</span>
                                            <span>Bed Shift</span>
                                          </button>
                                        </>
                                      )} */}



                                    {/* Vacation */}
                                    <button
                                      onClick={() => {
                                        setSelectedClient(item);
                                        setShowClientVacationModal(true);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full flex items-center gap-1 px-4 py-3 border-b border-gray-300 hover:bg-gray-100 text-left"
                                    >
                                      <span>🛏</span>
                                      <span>Vacation</span>
                                    </button>

                                    {item.bedHistory?.length > 0 && (
                                      <button
                                        onClick={() => {
                                          setSelectedClient(item);
                                          setShowBedHistoryModal(true);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full flex items-center gap-1 px-4 py-3 border-b border-gray-300 hover:bg-gray-100 text-left"
                                      >
                                        <span>📜</span>
                                        <span>Bed History</span>
                                      </button>
                                    )}

                                    {/* <button className="w-full flex items-center gap-1 px-4 py-3 border-b border-gray-300 hover:bg-gray-100 text-left">
                                    <span>💰</span>
                                    <span>FNF</span>
                                  </button> */}

                                    <Link
                                      to={`/clients/view/${item._id}`}
                                      className="flex items-center border-b border-r border-gray-200 gap-1 px-4 py-3 hover:bg-gray-100"
                                    >
                                      <span>👁</span>
                                      <span>View</span>
                                    </Link>
                                    {canEditClient && (
                                      <Link
                                        to={`/clients/edit/${item._id}`}
                                        className="flex items-center gap-1 px-4 py-3 border-b border-r border-gray-200 hover:bg-gray-100"
                                      >
                                        <span>✏️</span>
                                        <span>Edit</span>
                                      </Link>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Actions */}
                            {/* <td className="p-3 sticky right-0 bg-white z-10 shadow-[-4px_0_6px_rgba(0,0,0,0.05)]">
                            <div className="flex justify-center gap-3">
                              <Link
                                to={`/clients/view/${item._id}`}
                              >
                                <button className="text-blue-600 hover:text-blue-800">
                                  <Eye size={18} />
                                </button>
                              </Link>

                              <Link
                                to={`/clients/edit/${item._id}`}
                              >
                                <button className="text-yellow-600 hover:text-yellow-800">
                                  <Pencil size={18} />
                                </button>
                              </Link>

                              <button
                                onClick={() =>
                                  handleDelete(item._id)
                                }
                                className="text-red-600 hover:text-red-800"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </td> */}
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

      <BedShiftModal
        isOpen={showBedShiftModal}
        onClose={() => {
          setShowBedShiftModal(false);
          setSelectedClient(null);
        }}
        client={selectedClient}
      />
      <ClientVacationModal
        isOpen={showClientVacationModal}
        onClose={() => {
          setShowClientVacationModal(false);
          setSelectedClient(null);
          setEditingVacation(null);
        }}
        client={selectedClient}
        vacation={editingVacation}
      />
      <BedHistoryModal
        isOpen={showBedHistoryModal}
        onClose={() => setShowBedHistoryModal(false)}
        client={selectedClient}
      />

      <ClientsFilter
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
      {selectedRentLog && (
        <RentGenerationLogPopup
          logs={selectedRentLog}
          onClose={() => setSelectedRentLog(null)}
        />
      )}
    </>
  );
};

export default ClientsTable;
