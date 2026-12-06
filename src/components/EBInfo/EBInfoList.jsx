import React, { useState } from "react";
import { Filter, Pencil, Save, Search } from "lucide-react";
import Pagination from "../common/Pagination";
import NoDataFound from "../common/NoDataFound";
import TableSkeleton from "../../components/common/TableSkelton";
import useDebounce from "../hooks/useDebounce";
import { PAGINATION } from "../../constants/appConfig";
import {
    useBulkTransferElectricityBill,
    useElectricityBillData,

} from "./services";

import Select from "react-select";
import { toast } from "react-toastify";
import { selectStyles } from "../../utils/selectStyles";
import { useCurrentUser } from "../../auth/services";
import { Link } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import EBInfoFilter from "./EBInfoFilter";
import { formatDateAndTime } from "../../utils/dateFormatter";
import { TableFilePreview } from "../common/FilePreview";
import { useEmployeeDetailsData } from "../EmployeeDetails/Services/index";
import usePersistedFilters from "../hooks/usePersistedFilters";
import { X } from "lucide-react";
import { useMemo } from "react";

function EBInfoList() {

    // ================= DEFAULT NEXT MONTH =================

    const getNextMonth = () => {
        const date = new Date();

        date.setMonth(date.getMonth() + 1);

        const months = [
            "Jan", "Feb", "Mar", "Apr", "May", "Jun",
            "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
        ];

        return `${months[date.getMonth()]}${date.getFullYear()}`;
    };

    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [filterOpen, setFilterOpen] = useState(false);

    const DEFAULT_EB_FILTERS = {
        propertyCode: "",
        status: "",
        ebPaidStatus: "",
        EBCycle: [],
        assignee: "",
        reviewer: "",
    };

    const {
        filters,
        setFilters,
        resetFilters,
        removeFilter: removePersistedFilter,
    } = usePersistedFilters("eb_info_filters", DEFAULT_EB_FILTERS);
    const [resetTrigger, setResetTrigger] = useState(0);
    const [selectedProperties, setSelectedProperties] = useState([]);
    const [showTransferModal, setShowTransferModal] = useState(false);
    const [selectedAssignee, setSelectedAssignee] = useState(null);
    const [transferComment, setTransferComment] = useState("");
    // Default = Current Month + 1
    // August 2026 -> Sep2026
    const [billingMonth, setBillingMonth] = useState(
        getNextMonth()
    );

    const { data: employeeData } = useEmployeeDetailsData({
        page: 1,
        limit: 1000,
    });
    const debouncedSearch = useDebounce(search);

    // const rowsPerPage =
    //     PAGINATION.PROPERTIES_PER_PAGE || 10;
    const rowsPerPage = 20;

    // ================= API =================

    const { data: currentUser } = useCurrentUser();

    const {
        mutate: bulkTransfer,
        isPending: isTransferPending,
    } = useBulkTransferElectricityBill();

    const {
        data: apiResponse,
        isLoading,
    } = useElectricityBillData({
        page: currentPage,
        limit: rowsPerPage,
        search: debouncedSearch,
        billingMonth,
        filters,
    });

    const apiData = apiResponse?.data || [];

    const totalPages =
        apiResponse?.totalPages || 1;

    const totalRecords =
        apiResponse?.totalRecords || 0;
    // ================= FILTER CHIPS =================

    const filterLabels = useMemo(() => {
        const labels = [];

        if (filters.propertyCode) {
            labels.push({
                key: "propertyCode",
                label: `Property : ${filters.propertyCode}`,
            });
        }

        if (filters.status) {
            labels.push({
                key: "status",
                label: `Status : ${filters.status}`,
            });
        }

        if (filters.ebPaidStatus) {
            labels.push({
                key: "ebPaidStatus",
                label: `EB Paid : ${filters.ebPaidStatus}`,
            });
        }

        if (filters.EBCycle?.length > 0) {
            labels.push({
                key: "EBCycle",
                label: `EB Cycle : ${filters.EBCycle.join(", ")}`,
            });
        }

        if (filters.assignee) {
            labels.push({
                key: "assignee",
                label: `Assignee : ${filters.assignee}`,
            });
        }

        if (filters.reviewer) {
            labels.push({
                key: "reviewer",
                label: `Reviewer : ${filters.reviewer}`,
            });
        }

        return labels;
    }, [filters]);

    const hasActiveFilters = useMemo(() => {
        return Object.values(filters).some(
            (value) => value !== "" && value !== null && value !== undefined,
        );
    }, [filters]);
    // ================= MONTHS =================

    const months = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];

    const assigneeOptions =
        employeeData?.data
            ?.filter(
                (employee) =>
                    employee.department?.trim().toLowerCase() === "account" &&
                    employee.status === "active",
            )
            .map((employee) => ({
                value: employee.employeeName,
                label: `${employee.employeeName}`,
            })) || [];
    // ================= CONVERT STRING TO DATE =================

    const selectedMonth = billingMonth
        ? (() => {
            const monthName =
                billingMonth.slice(0, 3);

            const year =
                Number(billingMonth.slice(3));

            const monthIndex =
                months.indexOf(monthName);

            return monthIndex !== -1 && year
                ? new Date(year, monthIndex, 1)
                : null;
        })()
        : null;

    // ================= SEARCH =================

    const handleSearch = (value) => {
        setSearch(value);
        setCurrentPage(1);
    };

    const removeFilter = (key) => {
        removePersistedFilter(key);
        setCurrentPage(1);
    };
    const handleReset = () => {
        setFilters({});
        setSearch("");
        setCurrentPage(1);
        setResetTrigger((prev) => prev + 1);
    };

    // ================= MONTH CHANGE =================

    const handleMonthChange = (date) => {

        if (!date) {
            return;
        }

        const value =
            `${months[date.getMonth()]}${date.getFullYear()}`;

        setBillingMonth(value);
        setCurrentPage(1);
    };

    const handleSelectAll = (checked) => {
        if (checked) {
            setSelectedProperties((prev) => [
                ...new Set([
                    ...prev,
                    ...apiData.map((item) => item.propertyId?._id).filter(Boolean),
                ]),
            ]);
        } else {
            setSelectedProperties((prev) =>
                prev.filter(
                    (id) =>
                        !apiData.some(
                            (item) => item.propertyId?._id === id
                        )
                )
            );
        }
    };
    const handleSelectProperty = (propertyId) => {
        setSelectedProperties((prev) =>
            prev.includes(propertyId)
                ? prev.filter((id) => id !== propertyId)
                : [...prev, propertyId]
        );
    };

    const handleTransfer = () => {
        if (selectedProperties.length === 0) {
            toast.error("Please select at least one property");
            return;
        }

        if (!selectedAssignee) {
            toast.error("Please select assignee");
            return;
        }

        if (!transferComment.trim()) {
            toast.error("Please enter transfer comment");
            return;
        }

        bulkTransfer(
            {
                propertyIds: selectedProperties,
                billingMonth,
                assignee: selectedAssignee.value,
                comment: transferComment.trim(),
                UpdatedBy: currentUser?.user?.name || "System",
            },
            {
                onSuccess: () => {
                    toast.success(
                        "Properties transferred successfully"
                    );

                    setSelectedProperties([]);
                    setSelectedAssignee(null);
                    setTransferComment("");
                    setShowTransferModal(false);
                },

                onError: (error) => {
                    toast.error(
                        error?.response?.data?.message ||
                        "Failed to transfer properties"
                    );
                },
            }
        );
    };

    return (
        <div className="space-y-5">

            {/* ================= HEADER ================= */}

            <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 py-2">

                <div className="flex justify-between items-center">

                    <div>
                        <h1 className="text-2xl font-bold">
                            Electricity Bill Info
                        </h1>

                        <p className="text-sm text-gray-500">
                            Manage monthly electricity bill data
                        </p>
                    </div>
                </div>

            </div>

            {/* ================= TABLE ================= */}

            <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">

                {/* ================= SEARCH + MONTH ================= */}

                <div className="border-b border-gray-200 px-3 py-3">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-3">
                        {/* SEARCH */}
                        <div className="relative w-full lg:w-80 lg:shrink-0">
                            <Search
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            />

                            <input
                                className="border px-3 py-2 pl-10 pr-10 rounded-lg w-full"
                                placeholder="Search Property..."
                                value={search}
                                onChange={(e) => handleSearch(e.target.value)}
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
                                <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 lg:pb-0">
                                    {filterLabels.map((filter) => (
                                        <div
                                            key={filter.key}
                                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs shadow-sm"
                                        >
                                            <span className="font-semibold text-slate-500">
                                                {filter.label.split(" : ")[0]}:
                                            </span>

                                            <span className="max-w-28 truncate font-medium text-slate-800">
                                                {filter.label.split(" : ").slice(1).join(" : ")}
                                            </span>

                                            <button
                                                type="button"
                                                onClick={() => removeFilter(filter.key)}
                                                className="ml-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-red-100 hover:text-red-600"
                                                aria-label={`Remove ${filter.key} filter`}
                                            >
                                                <X size={13} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {selectedProperties.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setShowTransferModal(true)}
                                className="border border-gray-300 text-gray-500 px-4 py-2 rounded-lg"
                            >
                                Transfer ({selectedProperties.length})
                            </button>
                        )}
                        {/* MONTH + RESET + FILTER BUTTONS */}
                        <div className="flex w-full items-center gap-2 lg:ml-auto lg:w-auto lg:shrink-0">
                            <div className="has-value min-w-0">
                                <label className="datepicker-label">Month</label>
                                <DatePicker
                                    selected={selectedMonth}
                                    onChange={handleMonthChange}
                                    dateFormat="MMM yyyy"
                                    showMonthYearPicker
                                    className="custom-datepicker"
                                    placeholderText="Select Month"
                                />
                            </div>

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

                {/* ================= TABLE CONTENT ================= */}

                <div className="flex-1 overflow-auto">



                    <table className="w-max min-w-full">

                        <thead className="sticky top-0 z-40 bg-gray-100 whitespace-nowrap">

                            <tr>
                                <th className="p-3 text-center">
                                    <input
                                        type="checkbox"
                                        checked={
                                            apiData.length > 0 &&
                                            apiData.every((item) =>
                                                selectedProperties.includes(
                                                    item.propertyId?._id
                                                )
                                            )
                                        }
                                        onChange={(e) =>
                                            handleSelectAll(e.target.checked)
                                        }
                                        className="w-4 h-4 cursor-pointer"
                                    />
                                </th>

                                <th className="p-3 text-left">
                                    Property Code
                                </th>

                                <th className="p-3 text-left">
                                    EB Cycle
                                </th>

                                <th className="p-3 text-left">
                                    Sub Meter Details
                                </th>

                                <th className="p-3 text-left">
                                    EB Caln Date
                                </th>

                                <th className="p-3 text-left">
                                    Flat Units
                                </th>

                                <th className="p-3 text-left">
                                    Flat EB
                                </th>

                                <th className="p-3 text-left">
                                    Assignee
                                </th>

                                <th className="p-3 text-left">
                                    reviewer
                                </th>

                                <th className="p-3 text-left">
                                    Attachment
                                </th>

                                <th className="p-3 text-left">
                                    Status
                                </th>

                                <th className="p-3 text-left">
                                    WorkLog
                                </th>

                                <th className="sticky right-0 bg-gray-100 p-3 text-center shadow-md">
                                    Actions
                                </th>

                            </tr>

                        </thead>
                        {isLoading ? (

                            <TableSkeleton rows={13} columns={13} />

                        ) : (
                            <tbody>

                                {apiData.length > 0 ? (

                                    apiData.map((item) => (

                                        <tr
                                            key={item.propertyId?._id}
                                            className="border-t border-gray-300 hover:bg-gray-50 whitespace-nowrap"
                                        >
                                            <td className="p-3 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedProperties.includes(
                                                        item.propertyId?._id
                                                    )}
                                                    onChange={() =>
                                                        handleSelectProperty(
                                                            item.propertyId?._id
                                                        )
                                                    }
                                                    className="w-4 h-4 cursor-pointer"
                                                />
                                            </td>

                                            <td className="p-3 font-semibold">
                                                {item.propertyId?.propertyCode || "-"}
                                            </td>

                                            <td className="p-3">
                                                {item.EBCycle ?? "-"}
                                            </td>

                                            <td
                                                className="p-3 max-w-30 truncate"
                                                title={item.SubMeterDetails || "-"}
                                            >
                                                {item.SubMeterDetails || "-"}
                                            </td>

                                            <td className="p-3">
                                                {item.EBCalnDate ?? "-"}
                                            </td>

                                            <td className="p-3">
                                                {item.flatUnits ?? "-"}
                                            </td>

                                            <td className="p-3">
                                                {item.flatEB ?? "-"}
                                            </td>

                                            <td className="p-3">
                                                {item.assignee || "-"}
                                            </td>

                                            <td className="p-3">
                                                {item.reviewer || "-"}
                                            </td>

                                            <td className="p-3">
                                                <div className="inline-flex">
                                                    <TableFilePreview files={item.attachment} />
                                                </div>
                                            </td>

                                            <td className="p-3">

                                                {item.status ? (

                                                    <span
                                                        className={`px-3 py-1 rounded-full text-xs font-semibold ${item.status === "Submitted"
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-yellow-100 text-yellow-700"
                                                            }`}
                                                    >
                                                        {item.status}
                                                    </span>

                                                ) : (
                                                    "-"
                                                )}

                                            </td>

                                            <td className="px-2">
                                                {item.workLogs?.length > 0 ? (
                                                    <div className="group relative cursor-pointer">
                                                        {/* Short Text */}
                                                        <div className="truncate max-w-28 text-xs">
                                                            {[...item.workLogs]
                                                                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0]?.message}
                                                        </div>

                                                        {/* Hover Popup */}
                                                        <div className="absolute right-0 top-4 hidden group-hover:block bg-white border shadow-xl rounded-lg p-3 w-80 max-h-62.5 overflow-y-auto whitespace-pre-line text-xs z-50">
                                                            {[...item.workLogs]
                                                                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                                                                .map((log, index) => (
                                                                    <div key={log._id || index} className="mb-3">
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

                                            {/* ================= ACTION ================= */}

                                            <td className="sticky right-0 z-20 bg-white p-3 shadow-md">

                                                <div className="flex justify-center gap-2">

                                                    {item.monthlyRecordId ? (

                                                        <Link
                                                            to={`/eb-info/edit/${item.monthlyRecordId}`}
                                                        >

                                                            <button
                                                                type="button"
                                                                className="p-2 bg-yellow-100 rounded-lg hover:bg-yellow-200"
                                                                title="Update"
                                                            >
                                                                <Pencil size={16} />
                                                            </button>

                                                        </Link>

                                                    ) : (

                                                        <Link
                                                            to="/eb-info/create"
                                                            state={{
                                                                propertyId: item.propertyId,

                                                                billingMonth:
                                                                    item.billingMonth,

                                                                EBCycle:
                                                                    item.EBCycle,
                                                            }}
                                                        >

                                                            <button
                                                                type="button"
                                                                className="p-2 bg-green-100 rounded-lg hover:bg-green-200"
                                                                title="Create"
                                                            >
                                                                <Save size={16} />
                                                            </button>

                                                        </Link>

                                                    )}

                                                </div>

                                            </td>

                                        </tr>

                                    ))

                                ) : (

                                    <tr>

                                        <td colSpan={9}>

                                            <NoDataFound
                                                title="No Properties Found"
                                                description="Try searching different property codes"
                                            />

                                        </td>

                                    </tr>

                                )}

                            </tbody>
                        )}
                    </table>



                </div>

                {/* ================= PAGINATION ================= */}

                <div className="border-t p-3 flex justify-between items-center">

                    <span className="text-sm text-gray-500">

                        Showing{" "}

                        {totalRecords === 0
                            ? 0
                            : (currentPage - 1) *
                            rowsPerPage +
                            1}

                        {" - "}

                        {Math.min(
                            currentPage * rowsPerPage,
                            totalRecords
                        )}

                        {" of "}

                        {totalRecords}

                    </span>

                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={setCurrentPage}
                    />

                </div>

            </div>

            <EBInfoFilter
                isOpen={filterOpen}
                onClose={() => setFilterOpen(false)}
                apiData={apiData}
                onApply={(data) => setFilters(data)}
                handleReset={handleReset}
                resetTrigger={resetTrigger}
            />

            {showTransferModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40">
                    <div className="bg-white w-[420px] rounded-xl shadow-xl p-5">

                        <div className="flex justify-between items-center mb-5">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    Transfer Properties
                                </h2>

                                <p className="text-sm text-gray-500">
                                    {selectedProperties.length}{" "}
                                    {selectedProperties.length > 1
                                        ? "properties"
                                        : "property"}{" "}
                                    selected
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setShowTransferModal(false);
                                    setSelectedAssignee(null);
                                    setTransferComment("");
                                }}
                                className="text-gray-500 hover:text-red-500 text-xl"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="mb-4">
                            <div
                                className={`select-group ${selectedAssignee ? "has-value" : ""
                                    }`}
                            >
                                <label className="select-label form-label required-label">
                                    Select Assignee
                                </label>

                                <Select
                                    value={selectedAssignee}
                                    onChange={setSelectedAssignee}
                                    options={assigneeOptions}
                                    placeholder=""
                                    isClearable
                                    styles={selectStyles}
                                />
                            </div>
                        </div>

                        <div className="mb-5">
                            <div className="form-group">
                                <textarea
                                    value={transferComment}
                                    onChange={(e) =>
                                        setTransferComment(e.target.value)
                                    }
                                    className="form-input resize-none"
                                    placeholder=" "
                                    rows={3}
                                />

                                <label className="form-label required-label">
                                    Transfer Comment
                                </label>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2">

                            <button
                                type="button"
                                onClick={() => {
                                    setShowTransferModal(false);
                                    setSelectedAssignee(null);
                                    setTransferComment("");
                                }}
                                className="border border-gray-300 px-4 py-2 rounded-lg hover:bg-gray-100"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                disabled={
                                    !selectedAssignee ||
                                    !transferComment.trim() ||
                                    isTransferPending
                                }
                                onClick={handleTransfer}
                                className="theme-btn text-white px-4 py-2 rounded-lg disabled:opacity-50"
                            >
                                {isTransferPending
                                    ? "Transferring..."
                                    : "Transfer"}
                            </button>

                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}

export default EBInfoList;

// import React, { useState } from "react";
// import { Filter, Pencil, Save, Search } from "lucide-react";
// import Pagination from "../common/Pagination";
// import NoDataFound from "../common/NoDataFound";
// import TableSkeleton from "../../components/common/TableSkelton";
// import useDebounce from "../hooks/useDebounce";
// import { PAGINATION } from "../../constants/appConfig";
// import { useElectricityBillData } from "./services";
// import { Link } from "react-router-dom";
// import DatePicker from "react-datepicker";
// import "react-datepicker/dist/react-datepicker.css";
// import EBInfoFilter from "./EBInfoFilter";
// import { formatDateAndTime } from "../../utils/dateFormatter";
// import { TableFilePreview } from "../common/FilePreview";

// function EBInfoList() {

//     // ================= DEFAULT NEXT MONTH =================

//     const getNextMonth = () => {
//         const date = new Date();

//         date.setMonth(date.getMonth() + 1);

//         const months = [
//             "Jan", "Feb", "Mar", "Apr", "May", "Jun",
//             "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
//         ];

//         return `${months[date.getMonth()]}${date.getFullYear()}`;
//     };

//     const [search, setSearch] = useState("");
//     const [currentPage, setCurrentPage] = useState(1);
//     const [filterOpen, setFilterOpen] = useState(false);
//     const [filters, setFilters] = useState({});
//     const [resetTrigger, setResetTrigger] = useState(0);

//     // Default = Current Month + 1
//     // August 2026 -> Sep2026
//     const [billingMonth, setBillingMonth] = useState(
//         getNextMonth()
//     );

//     const debouncedSearch = useDebounce(search);

//     const rowsPerPage =
//         PAGINATION.PROPERTIES_PER_PAGE || 10;

//     // ================= API =================

//     const {
//         data: apiResponse,
//         isLoading,
//     } = useElectricityBillData({
//         page: currentPage,
//         limit: rowsPerPage,
//         search: debouncedSearch,
//         billingMonth,
//         filters,
//     });

//     const apiData = apiResponse?.data || [];

//     const totalPages =
//         apiResponse?.totalPages || 1;

//     const totalRecords =
//         apiResponse?.totalRecords || 0;

//     // ================= MONTHS =================

//     const months = [
//         "Jan", "Feb", "Mar", "Apr", "May", "Jun",
//         "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
//     ];

//     // ================= CONVERT STRING TO DATE =================

//     const selectedMonth = billingMonth
//         ? (() => {
//             const monthName =
//                 billingMonth.slice(0, 3);

//             const year =
//                 Number(billingMonth.slice(3));

//             const monthIndex =
//                 months.indexOf(monthName);

//             return monthIndex !== -1 && year
//                 ? new Date(year, monthIndex, 1)
//                 : null;
//         })()
//         : null;

//     // ================= SEARCH =================

//     const handleSearch = (value) => {
//         setSearch(value);
//         setCurrentPage(1);
//     };

//     const handleReset = () => {
//         setFilters({});
//         setSearch("");
//         setCurrentPage(1);
//         setResetTrigger((prev) => prev + 1);
//     };

//     // ================= MONTH CHANGE =================

//     const handleMonthChange = (date) => {

//         if (!date) {
//             return;
//         }

//         const value =
//             `${months[date.getMonth()]}${date.getFullYear()}`;

//         setBillingMonth(value);
//         setCurrentPage(1);
//     };

//     return (
//         <div className="space-y-5">

//             {/* ================= HEADER ================= */}

//             <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 py-2">

//                 <div className="flex justify-between items-center">

//                     <div>
//                         <h1 className="text-2xl font-bold">
//                             Electricity Bill Info
//                         </h1>

//                         <p className="text-sm text-gray-500">
//                             Manage monthly electricity bill data
//                         </p>
//                     </div>
//                 </div>

//             </div>

//             {/* ================= TABLE ================= */}

//             <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">

//                 {/* ================= SEARCH + MONTH ================= */}

//                 <div className="px-3 py-2 border-b border-gray-400 flex justify-between gap-3">

//                     {/* SEARCH */}

//                     <div className="relative w-80">

//                         <Search
//                             size={18}
//                             className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
//                         />

//                         <input
//                             className="border px-3 py-2 pl-10 pr-10 rounded-lg w-full"
//                             placeholder="Search Property..."
//                             value={search}
//                             onChange={(e) =>
//                                 handleSearch(e.target.value)
//                             }
//                         />

//                         {search && (
//                             <button
//                                 type="button"
//                                 onClick={() => {
//                                     setSearch("");
//                                     setCurrentPage(1);
//                                 }}
//                                 className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-red-500"
//                             >
//                                 ✕
//                             </button>
//                         )}

//                     </div>

//                     {/* MONTH PICKER */}

//                     <div className="flex gap-2">
//                         <div className="has-value  ">

//                             <label className=" datepicker-label">
//                                 Month
//                             </label>

//                             <DatePicker
//                                 selected={selectedMonth}
//                                 onChange={handleMonthChange}
//                                 dateFormat="MMM yyyy"
//                                 showMonthYearPicker
//                                 className="custom-datepicker"
//                                 placeholderText="Select Month"
//                             />

//                         </div>
//                         {Object.keys(filters).length > 0 && (
//                             <button
//                                 onClick={handleReset}
//                                 className="border border-gray-300 px-4 py-2 rounded-lg text-red-500 flex items-center gap-2"
//                             >
//                                 {/* <Filter size={16} /> */}
//                                 Reset
//                             </button>
//                         )}
//                         <button
//                             onClick={() => setFilterOpen(true)}
//                             className="border border-gray-300 px-4 py-2 rounded-lg flex items-center gap-2"
//                         >
//                             <Filter size={16} />
//                             Filters
//                         </button>
//                     </div>

//                 </div>

//                 {/* ================= TABLE CONTENT ================= */}

//                 <div className="flex-1 overflow-auto">



//                     <table className="w-max min-w-full">

//                         <thead className="sticky top-0 z-40 bg-gray-100 whitespace-nowrap">

//                             <tr>

//                                 <th className="p-3 text-left">
//                                     Property Code
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     EB Cycle
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     Sub Meter Details
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     EB Caln Date
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     Flat Units
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     Flat EB
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     Assignee
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     reviewer
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     Attachment
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     Status
//                                 </th>

//                                 <th className="p-3 text-left">
//                                     WorkLog
//                                 </th>

//                                 <th className="sticky right-0 bg-gray-100 p-3 text-center shadow-md">
//                                     Actions
//                                 </th>

//                             </tr>

//                         </thead>
//                         {isLoading ? (

//                             <TableSkeleton />

//                         ) : (
//                             <tbody>

//                                 {apiData.length > 0 ? (

//                                     apiData.map((item) => (

//                                         <tr
//                                             key={item.propertyCode}
//                                             className="border-t border-gray-300 hover:bg-gray-50 whitespace-nowrap"
//                                         >

//                                             <td className="p-3 font-semibold">
//                                                 {item.propertyCode || "-"}
//                                             </td>

//                                             <td className="p-3">
//                                                 {item.EBCycle ?? "-"}
//                                             </td>

//                                             <td
//                                                 className="p-3 max-w-30 truncate"
//                                                 title={item.SubMeterDetails || "-"}
//                                             >
//                                                 {item.SubMeterDetails || "-"}
//                                             </td>

//                                             <td className="p-3">
//                                                 {item.EBCalnDate ?? "-"}
//                                             </td>

//                                             <td className="p-3">
//                                                 {item.flatUnits ?? "-"}
//                                             </td>

//                                             <td className="p-3">
//                                                 {item.flatEB ?? "-"}
//                                             </td>

//                                             <td className="p-3">
//                                                 {item.assignee || "-"}
//                                             </td>

//                                             <td className="p-3">
//                                                 {item.reviewer || "-"}
//                                             </td>

//                                             <td className="p-3">
//                                                 <div className="inline-flex">
//                                                     <TableFilePreview files={item.attachment} />
//                                                 </div>
//                                             </td>

//                                             <td className="p-3">

//                                                 {item.status ? (

//                                                     <span
//                                                         className={`px-3 py-1 rounded-full text-xs font-semibold ${item.status === "Submitted"
//                                                             ? "bg-green-100 text-green-700"
//                                                             : "bg-yellow-100 text-yellow-700"
//                                                             }`}
//                                                     >
//                                                         {item.status}
//                                                     </span>

//                                                 ) : (
//                                                     "-"
//                                                 )}

//                                             </td>

//                                             <td className="px-2">
//                                                 {item.workLogs?.length > 0 ? (
//                                                     <div className="group relative cursor-pointer">
//                                                         {/* Short Text */}
//                                                         <div className="truncate max-w-28 text-xs">
//                                                             {[...item.workLogs]
//                                                                 .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0]?.message}
//                                                         </div>

//                                                         {/* Hover Popup */}
//                                                         <div className="absolute right-0 top-4 hidden group-hover:block bg-white border shadow-xl rounded-lg p-3 w-80 max-h-62.5 overflow-y-auto whitespace-pre-line text-xs z-50">
//                                                             {[...item.workLogs]
//                                                                 .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
//                                                                 .map((log, index) => (
//                                                                     <div key={log._id || index} className="mb-3">
//                                                                         <div className="text-gray-700">
//                                                                             {log.createdBy}
//                                                                             <span className="mx-1">•</span>
//                                                                             {formatDateAndTime(log.createdAt)}
//                                                                         </div>

//                                                                         <div className="mt-1 font-medium">
//                                                                             {log.message}
//                                                                         </div>
//                                                                     </div>
//                                                                 ))}
//                                                         </div>
//                                                     </div>
//                                                 ) : (
//                                                     <div className="text-xs text-gray-500">-</div>
//                                                 )}
//                                             </td>

//                                             {/* ================= ACTION ================= */}

//                                             <td className="sticky right-0 z-20 bg-white p-3 shadow-md">

//                                                 <div className="flex justify-center gap-2">

//                                                     {item.monthlyRecordId ? (

//                                                         <Link
//                                                             to={`/eb-info/edit/${item.monthlyRecordId}`}
//                                                         >

//                                                             <button
//                                                                 type="button"
//                                                                 className="p-2 bg-yellow-100 rounded-lg hover:bg-yellow-200"
//                                                                 title="Update"
//                                                             >
//                                                                 <Pencil size={16} />
//                                                             </button>

//                                                         </Link>

//                                                     ) : (

//                                                         <Link
//                                                             to="/eb-info/create"
//                                                             state={{
//                                                                 propertyCode:
//                                                                     item.propertyCode,

//                                                                 billingMonth:
//                                                                     item.billingMonth,

//                                                                 EBCycle:
//                                                                     item.EBCycle,
//                                                             }}
//                                                         >

//                                                             <button
//                                                                 type="button"
//                                                                 className="p-2 bg-green-100 rounded-lg hover:bg-green-200"
//                                                                 title="Create"
//                                                             >
//                                                                 <Save size={16} />
//                                                             </button>

//                                                         </Link>

//                                                     )}

//                                                 </div>

//                                             </td>

//                                         </tr>

//                                     ))

//                                 ) : (

//                                     <tr>

//                                         <td colSpan={9}>

//                                             <NoDataFound
//                                                 title="No Properties Found"
//                                                 description="Try searching different property codes"
//                                             />

//                                         </td>

//                                     </tr>

//                                 )}

//                             </tbody>
//                         )}
//                     </table>



//                 </div>

//                 {/* ================= PAGINATION ================= */}

//                 <div className="border-t p-3 flex justify-between items-center">

//                     <span className="text-sm text-gray-500">

//                         Showing{" "}

//                         {totalRecords === 0
//                             ? 0
//                             : (currentPage - 1) *
//                             rowsPerPage +
//                             1}

//                         {" - "}

//                         {Math.min(
//                             currentPage * rowsPerPage,
//                             totalRecords
//                         )}

//                         {" of "}

//                         {totalRecords}

//                     </span>

//                     <Pagination
//                         currentPage={currentPage}
//                         totalPages={totalPages}
//                         onPageChange={setCurrentPage}
//                     />

//                 </div>

//             </div>

//             <EBInfoFilter
//                 isOpen={filterOpen}
//                 onClose={() => setFilterOpen(false)}
//                 apiData={apiData}
//                 onApply={(data) => setFilters(data)}
//                 handleReset={handleReset}
//                 resetTrigger={resetTrigger}
//             />

//         </div>
//     );
// }

// export default EBInfoList;