import { useState, useMemo, useEffect } from "react";
import usePersistedFilters from "../hooks/usePersistedFilters";
import {
  Eye,
  Pencil,
  Filter,
  Phone,
  MessageCircle,
  Trash2,
  X,
  Plus,
  Receipt,
  Download,
} from "lucide-react";
import { formatDate, formatDateAndTime } from "../../utils/dateFormatter";
import { Link } from "react-router-dom";
import Pagination from "../common/Pagination";
import PropertyFilter from "./PropertyFilter";
import NoDataFound from "../common/NoDataFound";
import { exportActivePropertiesWithoutAgreement, usePropertiesData } from "./services";

import { useForm } from "react-hook-form";
import { IoIosCall } from "react-icons/io";
import { FaWhatsapp } from "react-icons/fa";
import { PAGINATION } from "../../constants/appConfig";
import TableSkeleton from "../common/TableSkelton";
import useDebounce from "../hooks/useDebounce";
import {
  useDeletePropertyData,
  useDeleteMultiplePropertiesData,
  useCreatePropertySequenceData,
} from "./services/index";
import PropertySequenceModal from "./PropertySequenceModal";
import PropertyMobileCards from "./PropertyMobileCards";
import { useAuth } from "../../context/authContext";
import ConfirmModal from "../common/ConfirmModal";
import { toast } from "react-toastify";
import { useAuthorization } from "../../context/AuthorizationContext";
const PropertiesTable = () => {
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(() => {
    const savedPage = localStorage.getItem("property_page");

    return savedPage ? Number(savedPage) : 1;
  });
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";
  useEffect(() => {
    localStorage.setItem("property_page", String(currentPage));
  }, [currentPage]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [resetTrigger, setResetTrigger] = useState(0);

  const DEFAULT_PROPERTY_FILTERS = {
    propertyCode: "",
    propertyId: "",
    propertyLocation: "",
    bedCount: "",
    status: "",
  };

  const {
    filters,
    setFilters,
    resetFilters,
    removeFilter: removePersistedFilter,
  } = usePersistedFilters("property_filters", DEFAULT_PROPERTY_FILTERS);
  const debouncedSearch = useDebounce(search);
  const rowsPerPage = PAGINATION.PROPERTIES_PER_PAGE || 10;
  const { canAdd, canEdit, canDelete, canSingleView } = useAuthorization();

  const canAddProperty = canAdd("properties");
  const canEditProperty = canEdit("properties");
  const canDeleteProperty = canDelete("properties");
  const canViewProperty = canSingleView("properties");

  const showActions = canViewProperty || canEditProperty || canDeleteProperty;
  const apiFilters = useMemo(
    () => ({
      propertyId: filters.propertyId,
      propertyLocation: filters.propertyLocation,
      bedCount: filters.bedCount,
      status: filters.status,
    }),
    [
      filters.propertyId,
      filters.propertyLocation,
      filters.bedCount,
      filters.status,
    ],
  );

  const { data: apiResponse, isLoading } = usePropertiesData({
    page: currentPage,
    limit: rowsPerPage,
    search: debouncedSearch,
    filters: apiFilters,
  });
  // ✅ safe extraction
  const apiData = apiResponse?.data || [];
  const totalPages = apiResponse?.totalPages || 1;
  const totalRecords = apiResponse?.totalRecords || 0;
  const paginatedData = apiData;
  const [deleteId, setDeleteId] = useState(null);
  const [deleteType, setDeleteType] = useState("single");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedProperties, setSelectedProperties] = useState([]);
  const { mutate: deleteProperty, isPending: deleting } =
    useDeletePropertyData();
  const [sequenceModalOpen, setSequenceModalOpen] = useState(false);
  const [propertyCodes, setPropertyCodes] = useState("");
  const { mutate: deleteMultipleProperties } =
    useDeleteMultiplePropertiesData();
  const isAllSelected =
    paginatedData.length > 0 &&
    paginatedData.every((item) => selectedProperties.includes(item._id));
  const { mutate: createPropertySequence, isPending: sequenceLoading } =
    useCreatePropertySequenceData();
  // One State for Filter chips
  const filterLabels = useMemo(() => {
    const labels = [];

    if (filters.propertyId) {
      labels.push({
        key: "propertyId",
        title: "Property",
        value: filters.propertyCode || filters.propertyId,
      });
    }

    if (filters.propertyLocation) {
      labels.push({
        key: "propertyLocation",
        title: "Location",
        value: filters.propertyLocation,
      });
    }

    if (filters.bedCount) {
      labels.push({
        key: "bedCount",
        title: "Beds",
        value: filters.bedCount,
      });
    }

    if (filters.status) {
      labels.push({
        key: "status",
        title: "Status",
        value: filters.status,
      });
    }

    return labels;
  }, [filters]);
  const hasActiveFilters = useMemo(() => {
    return Object.values(filters).some(
      (value) => value !== "" && value !== null && value !== undefined,
    );
  }, [filters]);
  // Handle Reset
  const handleReset = () => {
    resetFilters();

    setSearch("");
    setCurrentPage(1);

    setResetTrigger((prev) => prev + 1);
  };

  const removeFilter = (key) => {
    removePersistedFilter(key);
    setCurrentPage(1);
  };
  // Handle Delete

  const handleDelete = () => {
    if (deleteType === "single") {
      deleteProperty(deleteId, {
        onSuccess: (data) => {
          toast.success(data?.message || "Property deleted successfully.");

          setDeleteId(null);
          setShowDeleteModal(false);
        },
        onError: (error) => {
          toast.error(
            error?.response?.data?.message || "Failed to delete property.",
          );
        },
      });
    } else {
      deleteMultipleProperties(selectedProperties, {
        onSuccess: (data) => {
          toast.success(
            data?.message || "Selected properties deleted successfully.",
          );

          setSelectedProperties([]);
          setShowDeleteModal(false);
        },
        onError: (error) => {
          toast.error(
            error?.response?.data?.message ||
            "Failed to delete selected properties.",
          );
        },
      });
    }
  };
  // Handle Select
  const handleSelect = (id) => {
    setSelectedProperties((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };
  const handleSelectAll = () => {
    const currentPageIds = paginatedData.map((item) => item._id);

    const isAllSelected = currentPageIds.every((id) =>
      selectedProperties.includes(id),
    );

    if (isAllSelected) {
      // Remove only current page selections
      setSelectedProperties((prev) =>
        prev.filter((id) => !currentPageIds.includes(id)),
      );
    } else {
      // Add only missing ids
      setSelectedProperties((prev) => [
        ...new Set([...prev, ...currentPageIds]),
      ]);
    }
  };

  const handleCreatePropertySequence = () => {
    if (!propertyCodes.trim()) {
      toast.error("Please enter property codes");
      return;
    }

    createPropertySequence(
      {
        propertyCodes: propertyCodes.trim(),
      },
      {
        onSuccess: (data) => {
          toast.success(
            data?.message || "Property sequence created successfully",
          );

          setPropertyCodes("");
          setSequenceModalOpen(false);
        },

        onError: (error) => {
          toast.error(
            error?.response?.data?.message ||
            "Failed to create property sequence",
          );
        },
      },
    );
  };
  const [isExporting, setIsExporting] = useState(false);

  const handleExportProperties = async () => {
    try {
      setIsExporting(true);

      await exportActivePropertiesWithoutAgreement();

      toast.success("Properties CSV exported successfully");
    } catch (error) {
      console.error("Property Export Error:", error);
      toast.error("Failed to export properties");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <div className="space-y-5">
        {/* HEADER */}

        <div className="rounded-xl border border-gray-400 bg-white px-3 py-3 shadow-sm sm:px-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Title */}
            <div className="min-w-0">
              <h1 className="text-lg font-bold uppercase sm:text-2xl">
                Properties Master
              </h1>
              <p className="text-xs text-gray-500 sm:text-sm">
                Manage all PG properties
              </p>
            </div>

            {/* Buttons */}
            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">  
              <button
                type="button"
                onClick={handleExportProperties}
                disabled={isExporting}
                className="flex items-center gap-2 rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm font-semibold text-green-700 hover:bg-green-100 disabled:opacity-50"
              >
                <Download size={17} />
                {isExporting ? "Exporting..." : "Export Missing Agreements"}
              </button>
              <button
                type="button"
                onClick={() => setSequenceModalOpen(true)}
                className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50 sm:w-auto sm:px-4"
              >
                <Plus size={17} />
                Add Property Sequence
              </button>

              {canAddProperty && (
                <Link to="/properties/create" className="w-full sm:w-auto">
                  <button className="theme-btn w-full whitespace-nowrap rounded-lg px-4 py-2 text-sm text-white hover:bg-gray-700 sm:w-auto">
                    + Add Property
                  </button>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">
          {/* SEARCH */}

          {/* SEARCH, FILTER CHIPS AND FILTER BUTTONS */}
          <div className="border-b border-gray-300 px-3 py-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-3">
              {/* SEARCH */}
              <div className="relative w-full lg:w-80 lg:shrink-0">
                <input
                  className="border px-3 py-2 pr-10 rounded-lg w-full"
                  placeholder="Search property..."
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
                    <X size={16} />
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
                          onClick={() => removeFilter(filter.key)}
                          className="ml-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-red-100 hover:text-red-600"
                          aria-label={`Remove ${filter.title} filter`}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* RESET AND FILTER BUTTONS */}
              <div className="flex w-full items-center gap-2 lg:ml-auto lg:w-auto lg:shrink-0">
                {filterLabels.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex-1 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 lg:flex-none"
                  >
                    Reset
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setFilterOpen(true)}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 lg:flex-none"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Filter size={16} />
                    Filters
                  </span>
                </button>
              </div>
            </div>
          </div>
          {/* Show Delete Selected Button */}
          {isAdmin && selectedProperties.length > 0 && (
            <button
              onClick={() => {
                setDeleteType("bulk");
                setShowDeleteModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 shadow-sm transition-all duration-200 hover:bg-red-100 hover:border-red-300 hover:shadow"
            >
              <Trash2 size={18} />
              <span>Delete Selected</span>

              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-2 text-xs font-semibold text-white">
                {selectedProperties.length}
              </span>
            </button>
          )}
          {/* TABLE CONTENT */}
          <div className="hidden flex-1 overflow-auto md:block">
            <table className="w-full min-w-[1700px]">
              <thead className="sticky top-0 z-40 bg-gray-100">
                <tr>
                  {/* CHECKBOX - STICKY LEFT */}
                  <th
                    className="
        sticky left-0 z-30
        bg-gray-100
        p-3 text-center
        w-[50px] min-w-[50px]
        shadow-[2px_0_4px_-2px_rgba(0,0,0,0.2)]
      "
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 cursor-pointer accent-red-600"
                      checked={isAllSelected}
                      onChange={handleSelectAll}
                    />
                  </th>

                  {/* PROPERTY CODE - STICKY LEFT */}
                  <th
                    className="
        sticky left-[50px] z-30
        bg-gray-100
        p-3 text-left
        w-[150px] min-w-[150px]
        shadow-[2px_0_4px_-2px_rgba(0,0,0,0.2)]
      "
                  >
                    Property Code
                  </th>

                  <th className="p-3 text-left min-w-[110px]">Beds Count</th>

                  <th className="p-3 text-left min-w-[150px]">Location</th>

                  <th className="p-3 text-left min-w-[130px]">ConsumerId</th>

                  <th className="p-3 text-left min-w-[220px]">
                    Internet Vendor Contact
                  </th>

                  <th className="p-3 text-left min-w-[170px]">
                    Property Start Date
                  </th>

                  <th className="p-3 text-left min-w-[170px]">
                    Property End Date
                  </th>

                  <th className="p-3 text-center min-w-[110px]">Status</th>

                  <th className="p-3 text-left min-w-[250px]">Work Logs</th>
                  <th className="p-3 text-left min-w-[250px]">Expense</th>

                  {/* ACTIONS - STICKY RIGHT */}
                  {showActions && (
                    <th
                      className="
      sticky right-0 z-30
      bg-gray-100
      p-3 text-center
      w-[150px] min-w-[150px]
      shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.2)]
    "
                    >
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              {isLoading ? (
                <TableSkeleton rows={8} columns={7} showStatus showActions />
              ) : (
                <tbody>
                  {paginatedData.length > 0 ? (
                    paginatedData.map((item) => (
                      <tr
                        key={item._id}
                        className="border-t border-gray-300 hover:bg-gray-50"
                      >
                        <td className="sticky left-0 z-20 bg-white p-3 text-center w-[50px] min-w-[50px]">
                          <input
                            type="checkbox"
                            className="h-4 w-4 cursor-pointer accent-red-600"
                            checked={selectedProperties.includes(item._id)}
                            onChange={() => handleSelect(item._id)}
                          />
                        </td>
                        <td className="sticky left-[50px] z-20 bg-white p-3 font-semibold w-[150px] min-w-[150px]">
                          {item.propertyCode}
                        </td>

                        <td className="p-3">{item.bedCount}</td>

                        <td className="p-3">{item.propertyLocation}</td>

                        <td className="p-3">{item?.internet?.consumerId}</td>

                        <td className="p-3">
                          <div className="flex flex-col gap-2">
                            {item?.internet?.contactNo1 && (
                              <div className="flex items-center gap-2">
                                <span>{item.internet.contactNo1}</span>
                                <a
                                  href={`tel:${item.internet.contactNo1}`}
                                  className="text-blue-600 hover:text-blue-800"
                                  title="Call"
                                >
                                  <IoIosCall size={19} />
                                </a>

                                <a
                                  href={`https://wa.me/91${item.internet.contactNo1}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-green-600 hover:text-green-800"
                                  title="WhatsApp"
                                >
                                  <FaWhatsapp size={16} />
                                </a>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          {formatDate(item?.agreement?.propertyStartDate)}
                        </td>

                        <td className="p-3">
                          {formatDate(item?.agreement?.propertyEndDate)}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${item.status === "Active"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                              }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        {/* WORKLOGS */}
                        <td className="p-3">
                          {item.workLogs?.length > 0 ? (
                            <div className="group relative cursor-pointer">
                              {/* Latest Work Log */}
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

                        <td className="p-3 text-center">
                          <div className="flex justify-center">
                            <Link to={`/properties/expense/${item._id}`}>
                              <button
                                type="button"
                                className="inline-flex items-center gap-2 rounded-lg bg-green-100 px-3 py-2 text-sm font-medium text-green-700 hover:bg-green-200 whitespace-nowrap"
                              >
                                <Receipt size={16} />
                                Expenses
                              </button>
                            </Link>
                          </div>
                        </td>
                        {/* ACTIONS */}
                        {showActions && (
                          <td className="sticky right-0 z-20 bg-white p-3 w-[150px] min-w-[150px]">
                            <div className="flex justify-center gap-2">
                              <Link to={`/properties/edit/${item._id}`}>
                                {/* <Link to={`/properties/view/${item._id}`}> */}
                                <button className="p-2 bg-blue-100 rounded-lg hover:bg-blue-200">
                                  <Eye size={16} />
                                </button>
                              </Link>
                              {canEditProperty && (
                                <Link to={`/properties/edit/${item._id}`}>
                                  <button className="p-2 bg-yellow-100 rounded-lg hover:bg-yellow-200">
                                    <Pencil size={16} />
                                  </button>
                                </Link>
                              )}
                              {canDeleteProperty && (
                                <button
                                  onClick={() => {
                                    setDeleteType("single");
                                    setDeleteId(item._id);
                                    setShowDeleteModal(true);
                                  }}
                                  disabled={deleting}
                                  className="p-2 bg-red-100 rounded-lg hover:bg-red-200 disabled:opacity-50"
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
                      <td colSpan={7}>
                        <NoDataFound
                          title="No Properties Found"
                          description="Try searching different keywords"
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              )}
            </table>
          </div>
          {/* MOBILE CARDS ONLY */}
          <div className="flex-1 min-h-0 overflow-y-auto md:hidden">
            <PropertyMobileCards
              properties={paginatedData}
              isLoading={isLoading}
              isAdmin={isAdmin}
              selectedProperties={selectedProperties}
              onSelect={handleSelect}
              showActions={showActions}
              canViewProperty={canViewProperty}
              canEditProperty={canEditProperty}
              canDeleteProperty={canDeleteProperty}
              deleting={deleting}
              onDelete={(id) => {
                setDeleteType("single");
                setDeleteId(id);
                setShowDeleteModal(true);
              }}
            />
          </div>
          {/* PAGINATION */}
          <div className="border-t p-3 flex flex-wrap justify-between items-center gap-2">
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
      <PropertyFilter
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        apiData={apiData}
        initialFilters={filters}
        onApply={(data) => {
          setFilters(data);
          setCurrentPage(1);
        }}
        handleReset={handleReset}
        resetTrigger={resetTrigger}
      />
      <ConfirmModal
        isOpen={showDeleteModal}
        title={
          deleteType === "single"
            ? "Delete Property"
            : `Delete ${selectedProperties.length} Properties`
        }
        message={
          deleteType === "single"
            ? "This property will be permanently deleted."
            : `You are about to permanently delete ${selectedProperties.length} properties. This action cannot be undone.`
        }
        onConfirm={handleDelete}
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteId(null);
        }}
      />
      {/* sequence model */}
      <PropertySequenceModal
        isOpen={sequenceModalOpen}
        onClose={() => setSequenceModalOpen(false)}
      />
    </>
  );
};

export default PropertiesTable;
