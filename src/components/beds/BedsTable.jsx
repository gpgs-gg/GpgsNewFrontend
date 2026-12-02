import { useState, useEffect, useMemo } from "react";
import { Eye, Pencil, Filter, MoreVertical, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import Pagination from "../common/Pagination";
import NoDataFound from "../common/NoDataFound";
import { formatDate } from "../../utils/dateFormatter";
import { useForm } from "react-hook-form";
import { IoIosCall } from "react-icons/io";
import { FaWhatsapp } from "react-icons/fa";
import BedFilter from "./BedFilter";
import {
  useBedsData,
  useDeleteBedData,
  useDeleteMultipleBedsData,
} from "./services";
import BedMobileCard from "./BedMobileCard";
import ConfirmModal from "../common/ConfirmModal";
import { PAGINATION } from "../../constants/appConfig";
import useDebounce from "../hooks/useDebounce";
import TableSkeleton from "../../components/common/TableSkelton";
import { toast } from "react-toastify";
import usePersistedFilters from "../hooks/usePersistedFilters";
import { useAuthorization } from "../../context/AuthorizationContext";
import { useAuth } from "../../context/authContext";
const BedsTable = () => {
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(() => {
    const savedPage = localStorage.getItem("beds_page");

    return savedPage ? Number(savedPage) : 1;
  });
  useEffect(() => {
    localStorage.setItem("beds_page", String(currentPage));
  }, [currentPage]);
  const [filterOpen, setFilterOpen] = useState(false);
  const DEFAULT_BED_FILTERS = {
    propertyId: "",
    propertyLocation: "",
    roomNo: "",
    bedNo: "",
    gender: "",
    sharingType: "",
    bathAttached: "",
    acRoom: "",

    monthlyRentMin: "",
    monthlyRentMax: "",

    depositAmountMin: "",
    depositAmountMax: "",
sortByAlphanumeric: false,
    status: "",
  };

  const { filters, setFilters, removeFilter, resetFilters } =
    usePersistedFilters("bed_filters", DEFAULT_BED_FILTERS);
  const { user } = useAuth();
  const isAdmin = user?.role?.toLowerCase() === "admin";
  const [resetTrigger, setResetTrigger] = useState(0);
  const rowsPerPage = PAGINATION.BEDS_PER_PAGE || 10;
  const debouncedSearch = useDebounce(search);
  const { canAdd, canEdit, canDelete, canSingleView } = useAuthorization();

  const canAddBed = canAdd("beds");
  const canEditBed = canEdit("beds");
  const canDeleteBed = canDelete("beds");
  const canViewBed = canSingleView("beds");

  const showActions = canViewBed || canEditBed || canDeleteBed;
  const filterLabels = useMemo(() => {
    const labels = [];

    if (filters.propertyId) {
      labels.push({
        key: "propertyId",
        title: "Property",
        value: filters.propertyCode || filters.propertyId,
      });
    }
if (filters.sortByAlphanumeric) {
  labels.push({
    key: "sortByAlphanumeric",
    title: "Sorting",
    value: "Property Code A–Z",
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

    if (filters.gender) {
      labels.push({
        key: "gender",
        title: "Gender",
        value: filters.gender,
      });
    }

    if (filters.sharingType) {
      labels.push({
        key: "sharingType",
        title: "Sharing",
        value: filters.sharingType,
      });
    }

    if (filters.bathAttached) {
      labels.push({
        key: "bathAttached",
        title: "Bath",
        value: filters.bathAttached,
      });
    }

    if (filters.acRoom) {
      labels.push({
        key: "acRoom",
        title: "AC",
        value: filters.acRoom,
      });
    }

    if (filters.monthlyRentMin) {
      labels.push({
        key: "monthlyRentMin",
        title: "Rent ≥",
        value: filters.monthlyRentMin,
      });
    }

    if (filters.monthlyRentMax) {
      labels.push({
        key: "monthlyRentMax",
        title: "Rent ≤",
        value: filters.monthlyRentMax,
      });
    }

    if (filters.depositAmountMin) {
      labels.push({
        key: "depositAmountMin",
        title: "Deposit ≥",
        value: filters.depositAmountMin,
      });
    }

    if (filters.depositAmountMax) {
      labels.push({
        key: "depositAmountMax",
        title: "Deposit ≤",
        value: filters.depositAmountMax,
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
  const { propertyCode, ...apiFilters } = filters;

  const { data: apiResponse, isLoading } = useBedsData({
    page: currentPage,
    limit: rowsPerPage,
    search: debouncedSearch,
    filters: apiFilters,
  });
  const apiData = apiResponse?.data || [];

  const totalPages = apiResponse?.totalPages || 1;
  const totalRecords = apiResponse?.totalRecords || 0;
  const totalActiveBedCount = apiResponse?.totalActiveBedCount || 0;
  const rentTotalAmount = apiResponse?.rentTotalAmount || 0;
  const depositTotalAmount = apiResponse?.depositTotalAmount || 0;

  const formatAmount = (amount) =>
    Number(amount).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });

  const paginatedData = apiData;
  const [deleteId, setDeleteId] = useState(null);
  const [deleteType, setDeleteType] = useState("single");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedBeds, setSelectedBeds] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  const { mutate: deleteBed, isPending: deleting } = useDeleteBedData();

  const { mutate: deleteMultipleBeds } = useDeleteMultipleBedsData();

  const isAllSelected =
    paginatedData.length > 0 &&
    paginatedData.every((item) => selectedBeds.includes(item._id));

  const handleReset = () => {
    resetFilters();

    setSearch("");
    setCurrentPage(1);

    setResetTrigger((prev) => prev + 1);
  };
  // for removing filter chips
  const handleRemoveFilter = (key) => {
    removeFilter(key);
    setCurrentPage(1);
  };

  const handleDelete = () => {
    if (deleteType === "single") {
      deleteBed(deleteId, {
        onSuccess: (response) => {
          toast.success(response?.message || "Bed deleted successfully.");

          setDeleteId(null);
          setShowDeleteModal(false);
        },
        onError: (error) => {
          toast.error(
            error?.response?.data?.message || "Failed to delete bed.",
          );
        },
      });
    } else {
      deleteMultipleBeds(selectedBeds, {
        onSuccess: (response) => {
          toast.success(
            response?.message || "Selected beds deleted successfully.",
          );

          setSelectedBeds([]);
          setShowDeleteModal(false);
        },
        onError: (error) => {
          toast.error(
            error?.response?.data?.message || "Failed to delete selected beds.",
          );
        },
      });
    }
  };

  const handleSelect = (id) => {
    setSelectedBeds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    const currentPageIds = paginatedData.map((item) => item._id);

    const isAllSelected = currentPageIds.every((id) =>
      selectedBeds.includes(id),
    );

    if (isAllSelected) {
      setSelectedBeds((prev) =>
        prev.filter((id) => !currentPageIds.includes(id)),
      );
    } else {
      setSelectedBeds((prev) => [...new Set([...prev, ...currentPageIds])]);
    }
  };

  // OUTSIDE-CLICK HANDALING
  useEffect(() => {
    const handleOutsideClick = () => {
      setOpenMenuId(null);
    };

    document.addEventListener("click", handleOutsideClick);

    return () => {
      document.removeEventListener("click", handleOutsideClick);
    };
  }, []);
  return (
    <>
      <div className="space-y-5">
        {/* HEADER */}

        {/* HEADER */}

        <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 py-2">
          <div className="flex justify-between items-center">
            <div className="flex gap-6">
              <div>
                <h1 className="text-2xl font-bold uppercase">Bed Master</h1>
                <p className="text-sm text-gray-500">Manage all PG Beds</p>
              </div>
              {/* SUMMARY */}
            
            </div>

            <div>
              {canAddBed && (
                <Link to="/bed/create">
                  <button className="theme-btn text-white px-4 py-2 rounded-lg hover:bg-gray-700">
                    + Add Bed
                  </button>
                </Link>
              )}
            </div>
          </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Active Beds */}
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-2">
                  <p className="text-xs font-medium text-gray-500">
                    Total Active Bed Count
                  </p>
                  <span className="text-lg font-bold text-gray-800 mt-1">
                    {totalActiveBedCount.toLocaleString("en-IN")}
                  </span>
                </div>

                {/* Total Rent */}
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-2">
                  <p className="text-xs font-medium text-gray-500">
                    Rent Total Amount
                  </p>
                  <h2 className="text-lg font-bold text-gray-800 mt-1">
                    ₹ {formatAmount(rentTotalAmount)}
                  </h2>
                </div>

                {/* Total Deposit */}
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-2">
                  <p className="text-xs font-medium text-gray-500">
                    Deposit Total Amount
                  </p>
                  <h2 className="text-lg font-bold text-gray-800 mt-1">
                    ₹ {formatAmount(depositTotalAmount)}
                  </h2>
                </div>
              </div>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">
          {/* SEARCH, FILTER CHIPS AND FILTER BUTTONS */}
          <div className="border-b border-gray-200 px-3 py-3">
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
                          onClick={() => handleRemoveFilter(filter.key)}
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
          {/* {canDeleteBed && selectedBeds.length > 0 && (
            <button
              onClick={() => {
                setDeleteType("bulk");
                setShowDeleteModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 shadow-sm hover:bg-red-100"
            >
              <Trash2 size={18} />

              <span>Delete Selected</span>

              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-2 text-xs font-semibold text-white">
                {selectedBeds.length}
              </span>
            </button>
          )} */}
          {/* TABLE CONTENT */}
          <div className="flex-1 overflow-auto ">
            {/* MOBILE CARD VIEW */}
            <div className="space-y-3 p-3 md:hidden">
              {isLoading ? (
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
              ) : paginatedData.length > 0 ? (
                paginatedData.map((item) => (
                  <BedMobileCard
                    key={item._id}
                    item={item}
                    isSelected={selectedBeds.includes(item._id)}
                    onSelect={handleSelect}
                    isAdmin={isAdmin}
                    canViewBed={canViewBed}
                    canEditBed={canEditBed}
                    canDeleteBed={canDeleteBed}
                    deleting={deleting}
                    onDelete={(bed) => {
                      setDeleteType("single");
                      setDeleteId(bed._id);
                      setShowDeleteModal(true);
                    }}
                  />
                ))
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-12">
                  <NoDataFound
                    title="No Beds Found"
                    description="Try searching or changing your filters."
                  />
                </div>
              )}
            </div>
            {/* DESKTOP TABLE — KEEP YOUR EXISTING TABLE MARKUP */}
            <table className="hidden md:table min-w-max w-full">
              <thead className="z-30 sticky top-0 bg-gray-100 whitespace-nowrap">
                <tr>
                  {isAdmin && (
                    <th className="p-3 text-left whitespace-nowrap sticky left-0 z-20 bg-gray-100">
                      <input
                        type="checkbox"
                        className="h-4 w-4 cursor-pointer accent-red-600"
                        checked={isAllSelected}
                        onChange={handleSelectAll}
                      />
                    </th>
                  )}
                  <th
                    className={`p-3 text-left whitespace-nowrap sticky z-20 bg-gray-100 ${
                      isAdmin ? "left-[48px]" : "left-0"
                    }`}
                  >
                    Property Code
                  </th>
                  <th className="p-3 text-center">Room No </th>
                  <th className="p-3 text-center">Bed No</th>
                  <th className="p-3 text-center">Location</th>
                  <th className="p-3 text-center">Gender</th>
                  <th className="p-3 text-center">Sharing Type</th>
                  <th className="p-3 text-center">Bath Attached</th>
                  <th className="p-3 text-center">AC Room</th>
                  <th className="p-3 text-center">Monthly Rent</th>
                  <th className="p-3 text-center">SDMF</th>
                  <th className="p-3 text-center">DA</th>
                  <th className="p-3 text-center">Free EB</th>
                  <th className="p-3 text-center">URHD</th>
                  <th className="p-3 text-center">URHA</th>
                  <th className="p-3 text-center">PRHD</th>
                  <th className="p-3 text-center">Status</th>
                  {/* <th className="p-3 text-center">Comment</th> */}
                  {showActions && (
                    <th className="p-3 text-center sticky right-0 bg-gray-100 z-30 min-w-37.5 shadow-[-4px_0_6px_rgba(0,0,0,0.1)]">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              {isLoading ? (
                <TableSkeleton rows={8} columns={13} showStatus showActions />
              ) : (
                <tbody>
                  {paginatedData.length > 0 ? (
                    paginatedData.map((item) => (
                      <tr
                        key={item._id}
                        className="border-t border-gray-300 whitespace-nowrap text-center hover:bg-gray-50"
                      >
                        {isAdmin && (
                          <td className="p-3 text-center sticky bg-white left-0 z-10">
                            <input
                              type="checkbox"
                              className="h-4 w-4 cursor-pointer accent-red-600"
                              checked={selectedBeds.includes(item._id)}
                              onChange={() => handleSelect(item._id)}
                            />
                          </td>
                        )}
                        <td
                          className={`p-3 sticky z-10 bg-white text-center font-semibold ${
                            isAdmin ? "left-[48px]" : "left-0"
                          }`}
                        >
                          {item?.propertyId?.propertyCode || "-"}
                        </td>
                        <td className="p-3 text-center">{item.roomNo}</td>
                        <td className="p-3 text-center">{item.bedNo}</td>
                        <td className="p-3 text-center">
                          {item?.propertyId?.propertyLocation}
                        </td>
                        <td className="p-3 text-center">{item?.gender}</td>
                        <td className="p-3 text-center">{item?.sharingType}</td>
                        <td className="p-3 text-center">
                          {item?.bathAttached}
                        </td>
                        <td className="p-3 text-center">{item?.acRoom}</td>
                        <td className="p-3 text-center">{item?.monthlyRent}</td>
                        <td className="p-3 text-center">
                          {item?.securityDepositMultiplicationFactor}
                        </td>
                        <td className="p-3 text-center">
                          {item?.depositAmount}
                        </td>
                        <td className="p-3 text-center">
                          {item?.freeEbAsPerBed}
                        </td>
                        <td className="p-3 text-center">
                          {formatDate(item?.upcomingRentHikeDate)}
                        </td>
                        <td className="p-3">{item?.upcomingRentHikeAmount}</td>
                        <td className="p-3">
                          {formatDate(item?.previousRentHikeDate)}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              item.status === "Active"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        {/* <td className="p-3">{item?.comment}</td> */}
                        {/* action */}
                        <td
                          className={`p-3 sticky right-0 bg-white ${
                            openMenuId === item._id ? "z-[9999]" : "z-20"
                          } shadow-[-4px_0_6px_rgba(0,0,0,0.05)]`}
                        >
                          <div className="flex font-bold justify-center relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();

                                setOpenMenuId(
                                  openMenuId === item._id ? null : item._id,
                                );
                              }}
                              className={`p-2 rounded-md transition-colors ${
                                openMenuId === item._id
                                  ? "bg-blue-100 text-blue-600"
                                  : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                              }`}
                            >
                              {" "}
                              {showActions && <MoreVertical size={20} />}
                            </button>

                            {openMenuId === item._id && (
                              <div
                                className="absolute right-12 top-8 w-44 bg-white border border-gray-300 rounded-lg shadow-xl z-[9999]"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {/* View */}
                                {canViewBed && (
                                  <Link
                                    to={`/bed/edit/${item._id}`}
                                    onClick={() => setOpenMenuId(null)}
                                    className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 hover:bg-gray-100"
                                  >
                                    <span>👁</span>
                                    <span>View</span>
                                  </Link>
                                )}

                                {/* Edit */}
                                {/* Edit */}
                                {canEditBed && (
                                  <Link
                                    to={`/bed/edit/${item._id}`}
                                    onClick={() => setOpenMenuId(null)}
                                    className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 hover:bg-gray-100"
                                  >
                                    <span>✏️</span>
                                    <span>Edit</span>
                                  </Link>
                                )}

                                {/* Delete */}
                                {canDeleteBed && (
                                  <button
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setDeleteType("single");
                                      setDeleteId(item._id);
                                      setShowDeleteModal(true);
                                    }}
                                    disabled={deleting}
                                    className="w-full flex items-center gap-2 px-4 py-3 hover:bg-gray-100 text-red-600 disabled:opacity-50"
                                  >
                                    <span>🗑</span>
                                    <span>Delete</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={16} className="h-64">
                        <div className="flex items-center justify-center h-full">
                          <NoDataFound
                            title="No Properties Found"
                            description="Try searching different keywords"
                          />
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              )}
            </table>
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
              onPageChange={(page) => {
                setCurrentPage(page);
              }}
            />
          </div>
        </div>
      </div>
      <BedFilter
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
            ? "Delete Bed"
            : `Delete ${selectedBeds.length} Beds`
        }
        message={
          deleteType === "single"
            ? "This bed will be permanently deleted."
            : `You are about to permanently delete ${selectedBeds.length} beds. This action cannot be undone.`
        }
        onConfirm={handleDelete}
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteId(null);
        }}
      />
    </>
  );
};

export default BedsTable;