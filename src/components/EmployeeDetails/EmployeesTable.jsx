import React, { useMemo, useState, useEffect, useRef } from "react";
import Select from "react-select";
import { TableFilePreview } from "../../components/common/FilePreview";
import { Link } from "react-router-dom";
import EmployeeFilter from "./EmployeeFilter";
import {
  useEmployeeDetailsData,
  useUpdateEmployee,
  useCreateEmployee,
  useUploadEmployeeDocs,
  useDeleteEmployee,
  useToggleEmployeeLogin,
} from "./Services/index";
import {
  EmployeesTableSkeleton,
  SearchSkeleton,
  DashboardSkeleton,
} from "./EmployeesTableSkeleton";
import TableSkeleton from "../../components/common/TableSkelton";
import { useForm } from "react-hook-form";
import EmployeesCreate from "./EmployeesCreate";
import { formatDate } from "../../utils/dateFormatter";
import { toast } from "react-toastify";
import NoDataFound from "../common/NoDataFound";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Dashboard from "./Dashboard";
import { useAuth } from "../../context/authContext";
import { useAuthorization } from "../../context/AuthorizationContext";
import EmployeeTabs from "./EmployeeTabs";
import { MobileCardSkeleton } from "../common/MobileCardSkelton";
import useDebounce from "../hooks/useDebounce";
import { Filter, Eye, Pencil, Trash2, ShieldCheck } from "lucide-react";
import usePersistedFilters from "../hooks/usePersistedFilters";
import Pagination from "../common/Pagination";
import ConfirmModal from "../common/ConfirmModal";
import EmployeesMobileCard from "./EmployeesMobileCard";
const MAX_FILES = { aadhaar: 2, photo: 1, bank: 1 };

const schema = yup.object().shape({
  EmployeeID: yup.string().required("Employee ID is required"),
  Name: yup.string().required("Full Name is required"),
  Department: yup.string().required("Department is required"),
  Designation: yup.string().required("Designation is required"),
  DOJ: yup.string().required("Date of Joining is required"),
  DOB: yup.string().required("Date of Birth is required"),
  ParentCompany: yup.string().required("Parent Company is required"),
  Role: yup.string().required("Role is required"),
  Subsidiary: yup.string().required("Subsidiary is required"),
  WhatsAppNo: yup.string().required("WhatsApp No is required"),
  CallingNo: yup.string().required("Calling No is required"),
  Email: yup.string().required("Email is required"),
  PermanentAddress: yup.string().required("Permanent Address is required"),
  TemporaryAddress: yup.string().required("Temporary Address is required"),
  EmgyCont1FullName: yup
    .string()
    .required("Emergency Contact 1 Name is required"),
  EmgyCont1No: yup.string().required("Emergency Contact 1 No is required"),
  EmgyCont2FullName: yup
    .string()
    .required("Emergency Contact 2 Name is required"),
  EmgyCont2No: yup.string().required("Emergency Contact 2 No is required"),
  LoginID: yup.string().required("Login ID is required"),
});

const SR_WIDTH = 70;
const EMPID_COL_WIDTH = 120;
const DEFAULT_WIDTH = 180;
const ACTION_COL_WIDTH = 70;

const getColumnWidth = (key) => {
  if (key === "SrNo") return SR_WIDTH;
  if (key === "EmployeeID") return EMPID_COL_WIDTH;
  return DEFAULT_WIDTH;
};

const TOOLTIP_FIELDS = [
  "Designation",
  "Subsidiary",
  "Email",
  "LoginID",
  "Password",
  "Worklogs",
];

const EmployeesTable = () => {
  //const employeesData = useMemo(() => employeesDetail?.data || [], [employeesDetail]);

  const { mutate: updateEmployee, isPending: isUpdating } = useUpdateEmployee();
  const { mutate: createEmployee, isPending: isCreating } = useCreateEmployee();
  const { user } = useAuth();
  const [search, setSearch] = useState("");

  const { mutate: toggleEmployeeLogin, isPending: isTogglingLogin } =
    useToggleEmployeeLogin();
 const DEFAULT_EMPLOYEE_FILTERS = {
   departmentId: "",
   teamCodeId: "",
   statusId: "",
 };

 const [currentPage, setCurrentPage] = useState(() => {
   const savedPage = localStorage.getItem("employees_page");
   return savedPage ? Number(savedPage) : 1;
 });

 useEffect(() => {
   localStorage.setItem("employees_page", String(currentPage));
 }, [currentPage]);

 const {
   filters,
   setFilters,
   resetFilters,
   removeFilter: removePersistedFilter,
 } = usePersistedFilters("employees_filters", DEFAULT_EMPLOYEE_FILTERS);
  const [editingRow, setEditingRow] = useState(null);
  const rowsPerPage = 10;
  
  const debouncedSearch = useDebounce(search);
  const {
    data: employeesDetail,
    isPending,
    isFetching,
  } = useEmployeeDetailsData({
    page: currentPage,
    limit: rowsPerPage,
    search: debouncedSearch,
    filters,
  });

  // Keep login-enabled state synchronized with API data
  const employeesData = useMemo(
    () => employeesDetail?.data || [],
    [employeesDetail],
  );
  const displayedEmployees = employeesData;
  //console.log("employeesDetail: ", employeesDetail);
  const [deleteId, setDeleteId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  // mutation
  const { mutate: deleteEmployee, isPending: deletingEmployee } =
    useDeleteEmployee();

  const { canView, canAdd, canEdit, canDelete, canSingleView } =
    useAuthorization();

  const canViewEmployees = canView("employees");
  const canAddEmployee = canAdd("employees");
  const canEditEmployee = canEdit("employees");
  const canDeleteEmployee = canDelete("employees");
  const canViewEmployee = canSingleView("employees");
  const hasEmployeeActions = canEditEmployee || canDeleteEmployee;
  const handleDelete = () => {
    if (!deleteId) return;

    deleteEmployee(deleteId, {
      onSuccess: (data) => {
        toast.dismiss();
        toast.success(data?.message || "Employee deleted successfully.");

        setDeleteId(null);
        setShowDeleteModal(false);

        if (employeesData.length === 1 && currentPage > 1) {
          setCurrentPage((prev) => prev - 1);
        }
      },

      onError: (error) => {
        console.error("Delete employee error:", error);

        toast.error(
          error?.response?.data?.message || "Failed to delete employee.",
        );
      },
    });
  };
const [filterLabels, setFilterLabels] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem("employees_filter_labels") || "[]");
  } catch {
    return [];
  }
});
const hasActiveFilters = useMemo(() => {
  return Object.values(filters).some(
    (value) => value !== "" && value !== null && value !== undefined,
  );
}, [filters]);
  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    // setValue,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
  });

  const SelectStylesfilter = {
    control: (base, state) => ({
      ...base,
      width: "250px",
      paddingTop: "0.20rem",
      paddingBottom: "0.0 rem",
      paddingLeft: "0.20rem",
      paddingRight: "0.50rem",
      marginTop: "0.30rem",
      borderWidth: "2px",
      borderStyle: "solid",
      borderColor: state.isFocused ? "#fb923c" : "#fdba74",
      borderRadius: "0.375rem",
      boxShadow: state.isFocused
        ? "0 0 0 2px rgba(251,146,60,0.5)"
        : "0 1px 2px rgba(0,0,0,0.05)",
      backgroundColor: "white",
      minHeight: "40px",
      "&:hover": { borderColor: "#fb923c" },
    }),

    option: (provided, state) => ({
      ...provided,
      color: state.isSelected ? "white" : "#fb923c",
      backgroundColor: state.isSelected ? "#fb923c" : "white",
      "&:hover": { backgroundColor: "#fed7aa" },
    }),
    menu: (provided) => ({
      ...provided,
      zIndex: 9999,
      maxHeight: "200px",
      // overflowY: "auto",
    }),
    menuPortal: (base) => ({
      ...base,
      zIndex: 9999,
    }),
  };

  // ============================================================
  // EMPLOYEE SELECTION
  // ============================================================

  // ============================================================
  // DELETE EMPLOYEE
  // ============================================================

  //========================FILTER========================

  const [filterOpen, setFilterOpen] = useState(false);

  const [resetTrigger, setResetTrigger] = useState(0);

  const totalPages = employeesDetail?.pagination?.totalPages || 1;
  const totalRecords = employeesDetail?.pagination?.total || 0;

  //====================On Submit===================

  //================ Handle Edit===================

  const handleEdit = (row) => {
    if (!row?.EmployeeID) return;

    const selectedEmployee = employeesData.find(
      (emp) => emp.EmployeeID === row.EmployeeID,
    );

    if (!selectedEmployee) return;

    setEditingRow(selectedEmployee);

    const parseDate = (dateStr) => (dateStr ? new Date(dateStr) : null);

    reset({
      ...selectedEmployee,
      DOJ: parseDate(selectedEmployee.dateOfJoining),
      DOB: parseDate(selectedEmployee.dateOfBirth),
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  //====================TABLE_COLUMNS====================
  const TABLE_COLUMNS = [
    { key: "SrNo", label: "Sr No" },
    { key: "EmployeeID", label: "Employee ID" },
    // { key: "status", label: "Is Active" },
    { key: "EmployeeName", label: "Employee Name" },
    { key: "loginEnabled", label: "Enabled Login" },
    { key: "DepartmentName", label: "Department" },
    { key: "TeamCode", label: "Team Code" },
    { key: "Designation", label: "Designation" },
    { key: "dateOfJoining", label: "Date of Joining" },
    { key: "dateOfBirth", label: "Date of Birth" },
    { key: "ParentCompany", label: "Parent Company" },
    { key: "Role", label: "Role" },
    { key: "Subsidiary", label: "Subsidiary" },
    { key: "WhatsAppNo", label: "WhatsApp No." },
    { key: "CallingNo", label: "Calling No." },
    { key: "Email", label: "Email" },
    { key: "AadharCard", label: "Aadhar Card" },
    { key: "Photo", label: "Photo" },
    { key: "BankDetails", label: "Bank Details" },
    { key: "PermanentAddress", label: "Permanent Address" },
    { key: "TemporaryAddress", label: "Temporary Address" },
    { key: "LoginID", label: "Login ID" },
    { key: "workingHours", label: "Working Hours" },
    { key: "halfDayHours", label: "Half Hours" },
  ];

  // 🔹 Get current index of editing row
  const currentIndex = editingRow
    ? employeesData.findIndex((emp) => emp.EmployeeID === editingRow.EmployeeID)
    : -1;

  const goToNext = () => {
    if (currentIndex >= 0 && currentIndex < employeesData.length - 1) {
      handleEdit(employeesData[currentIndex + 1]);
    }
  };

  const goToPrevious = () => {
    if (currentIndex > 0) {
      handleEdit(employeesData[currentIndex - 1]);
    }
  };

  // Generate Next EmployeeID
  const getNextEmployeeID = () => {
    if (!employeesData?.length) return 240001;

    const lastEmployee = employeesData[0];
    return Number(lastEmployee.EmployeeID) + 1;
  };

  //=======================Document Upload===============================

  const [pendingDocType, setPendingDocType] = useState(null);
  const [uploadedDocs, setUploadedDocs] = useState({
    aadhaar: [],
    photo: [],
    bank: [],
  });
  const [existingDocs, setExistingDocs] = useState({
    aadhaar: [],
    photo: [],
    bank: [],
  });

  // ✅ ADD HERE (RIGHT AFTER STATES)
  const isDocAvailable = (type) => {
    return uploadedDocs[type]?.length > 0 || existingDocs[type]?.length > 0;
  };

  const allDocsUploaded =
    isDocAvailable("aadhaar") &&
    isDocAvailable("photo") &&
    isDocAvailable("bank");

  //console.log("existingDocs: ", existingDocs);
  //     const [savedDocs, setSavedDocs] = useState({
  //     aadhaar: false,
  //     photo: false,
  //     bank: false,
  // });

  const fileInputRefs = {
    aadhaar: useRef(),
    photo: useRef(),
    bank: useRef(),
  };

  const { mutate: uploadEmployeeDocs } = useUploadEmployeeDocs();
  // const {
  //   data: employeeDetailsForDocuments,
  //   isLoading: isDocument,
  //   refetch,
  // } = useEmployeeDetailsData();
  // 🔁 Load existing documents on component mount
  // useEffect(() => {
  //   if (!employeeDetailsForDocuments?.data || !editingRow) {
  //     setExistingDocs({
  //       aadhaar: [],
  //       photo: [],
  //       bank: [],
  //     });
  //     return;
  //   }

  //   const selectedEmployee = employeeDetailsForDocuments.data.find(
  //     (ele) => ele.EmployeeID === editingRow.EmployeeID,
  //   );

  //   if (selectedEmployee) {
  //     setExistingDocs({
  //       //aadhaar: selectedEmployee.AadharCard ? [selectedEmployee.AadharCard] : [],
  //       aadhaar: selectedEmployee.AadharCard
  //         ? selectedEmployee.AadharCard.split(",")
  //         : [],
  //       photo: selectedEmployee.Photo ? [selectedEmployee.Photo] : [],
  //       bank: selectedEmployee.BankDetails
  //         ? [selectedEmployee.BankDetails]
  //         : [],
  //     });
  //   }
  // }, [employeeDetailsForDocuments, editingRow]);

  useEffect(() => {
    // Employee change → clear unsaved uploads
    setUploadedDocs({
      aadhaar: [],
      photo: [],
      bank: [],
    });

    setPendingDocType(null);
  }, [editingRow?.EmployeeID]);

  const handleFileChange = (type, event) => {
    const newFiles = Array.from(event.target.files);
    if (!newFiles.length) return;

    setUploadedDocs((prev) => {
      const currentFiles = prev[type] || [];
      const existingCount = existingDocs[type]?.length || 0;

      const totalFiles = currentFiles.length + newFiles.length + existingCount;
      if (totalFiles > MAX_FILES[type]) {
        toast.dismiss();
        toast.error(
          `You can upload a maximum of ${MAX_FILES[type]} files for ${type.toUpperCase()}.`,
        );
        return prev;
      }

      // Rename files to ensure uniqueness
      const uniqueNewFiles = newFiles.map((file) => {
        const timestamp = Date.now();
        const uniqueSuffix = `${timestamp}-${Math.floor(Math.random() * 10000)}`;
        const fileExtension = file.name.split(".").pop();
        const baseName =
          file.name.substring(0, file.name.lastIndexOf(".")) || file.name;
        const newFileName = `${uniqueSuffix}_${baseName}.${fileExtension}`;
        return new File([file], newFileName, { type: file.type });
      });
      return {
        ...prev,
        [type]: [...currentFiles, ...uniqueNewFiles],
      };
    });

    // Reset the input so selecting the same file again will trigger onChange
    event.target.value = "";
  };

  const handleUploadClick = (type) => {
    fileInputRefs[type].current.click();
  };

  const generateDocumentWorklog = () => {
    const now = new Date();

    const formattedDate = now.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const formattedTime = now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    const header = `[${formattedDate}, ${formattedTime} - (${user?.employee?.EmployeeID}) ${user?.employee?.Name || ""}]`;

    const newBlock = `${header}
  Documents Uploaded`;

    return newBlock;
  };

 const handleReset = () => {
   resetFilters();

   setFilterLabels([]);
   localStorage.removeItem("employees_filter_labels");

   setSearch("");
   setCurrentPage(1);

   setResetTrigger((prev) => prev + 1);
 };

const removeFilter = (key) => {
  // Remove filter from persisted filters
  removePersistedFilter(key);

  // Remove corresponding chip
  setFilterLabels((prev) => {
    const updatedLabels = prev.filter((filter) => filter.key !== key);

    localStorage.setItem(
      "employees_filter_labels",
      JSON.stringify(updatedLabels),
    );

    return updatedLabels;
  });

  // Reset pagination
  setCurrentPage(1);
};
const handleToggleEmployeeLogin = (row) => {
  const isLoginEnabled = row.loginEnabled === true;

  toggleEmployeeLogin(row._id, {
    onSuccess: (data) => {
      toast.dismiss();
      toast.success(
        data?.message ||
          (isLoginEnabled
            ? "Employee login disabled successfully."
            : "Employee login enabled successfully."),
      );
    },
    onError: (error) => {
      toast.error(
        error?.response?.data?.message || "Failed to update employee login.",
      );
    },
  });
  };
  const handleMobileDelete = (row) => {
    if (row.loginEnabled === true) {
      toast.dismiss();
      toast.warning(
        "Employee cannot be deleted while login is enabled. Please disable login first.",
      );
      return;
    }

    setDeleteId(row._id);
    setShowDeleteModal(true);
  };
  return (
    <div className=" w-auto bg-gray-50 ">
      <>
        {/* ================= HEADER ================= */}

        <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-3 sm:px-4 py-3">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            {/* Heading */}
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold uppercase">
                Employees Master
              </h1>

              <p className="text-xs sm:text-sm text-gray-500">
                Manage all employees
              </p>
            </div>

            {/* Add Employee Button */}
            {canAddEmployee && (
              <Link to="/employees/create" className="self-start sm:self-auto">
                <button className="theme-btn px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base rounded-lg whitespace-nowrap">
                  + Add Employee
                </button>
              </Link>
            )}
          </div>
        </div>

        {/* ================= TABLE ================= */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh] mt-2">
          {/* ================= SEARCH + FILTER ================= */}

          <div className="px-3 py-2 border-b border-gray-400 flex justify-between gap-3">
            {/* SEARCH */}

            <div className="relative w-80">
              <input
                className="border px-3 py-2 pr-10 rounded-lg w-full"
                placeholder="Search employee..."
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

            <div className="flex flex-wrap items-center gap-2 flex-1">
              {filterLabels.map((filter) => (
                <div
                  key={filter.key}
                  className="group inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm shadow-sm"
                >
                  <span className="mr-2 font-medium text-slate-700">
                    {filter.label}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFilter(filter.key)}
                    className="flex h-5 w-5 items-center justify-center rounded-full text-slate-400 hover:bg-red-100 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {/* RESET + FILTER */}

            <div className="flex gap-2 items-center">
              {Object.keys(filters).some((key) => filters[key]) && (
                <button
                  onClick={handleReset}
                  className="border border-gray-300 px-4 py-2 rounded-lg text-red-500"
                >
                  Reset
                </button>
              )}

              <button
                onClick={() => setFilterOpen(true)}
                className="border border-gray-300 px-4 py-2 rounded-lg flex items-center gap-2"
              >
                <Filter size={16} />
                Filters
              </button>
            </div>
          </div>

          {/* ================= TABLE CONTENT ================= */}

          <div className="flex-1 overflow-auto hidden md:block">
            <table className="w-full">
              <thead className="sticky top-0 bg-gray-100 z-30">
                <tr>
                  {TABLE_COLUMNS.map((col) => (
                    <th
                      key={col.key}
                      className={`p-3 text-left whitespace-nowrap ${
                        col.key === "EmployeeID"
                          ? "sticky left-0 z-20 bg-gray-100"
                          : ""
                      }`}
                    >
                      {col.label}
                    </th>
                  ))}
                  {hasEmployeeActions && (
                    <th className="p-3 text-center sticky right-0 z-20 bg-gray-100">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>

              {isPending ? (
                <TableSkeleton
                  rows={8}
                  columns={TABLE_COLUMNS.length + (hasEmployeeActions ? 1 : 0)}
                  showActions={hasEmployeeActions}
                />
              ) : (
                <tbody>
                  {displayedEmployees.length > 0 ? (
                    displayedEmployees.map((row, idx) => (
                      <tr
                        key={row?._id || row?.EmployeeID || idx}
                        className="border-t border-gray-300 hover:bg-gray-50"
                      >
                        {TABLE_COLUMNS.map((col) => (
                          <td
                            key={col.key}
                            className={`p-3 text-left whitespace-nowrap ${
                              col.key === "EmployeeID"
                                ? "sticky left-0 z-10 bg-white"
                                : ""
                            }`}
                          >
                            {col.key === "SrNo" ? (
                              (currentPage - 1) * rowsPerPage + idx + 1
                            ) : ["Photo", "AadharCard", "BankDetails"].includes(
                                col.key,
                              ) ? (
                              (() => {
                                const value = row?.[col.key];

                                if (!value) {
                                  return (
                                    <span className="text-xs text-gray-400">
                                      --
                                    </span>
                                  );
                                }

                                let files = [];

                                if (Array.isArray(value)) {
                                  files = value
                                    .flat(Infinity)
                                    .map((item) => {
                                      if (typeof item === "string") {
                                        return {
                                          url: item,
                                          originalName: item.split("/").pop(),
                                        };
                                      }

                                      if (item && typeof item === "object") {
                                        return {
                                          url:
                                            item.url ||
                                            item.fileUrl ||
                                            item.path ||
                                            "",
                                          publicId: item.publicId,
                                          originalName:
                                            item.originalName || item.name,
                                          mimeType: item.mimeType || item.type,
                                          size: item.size,
                                        };
                                      }

                                      return null;
                                    })
                                    .filter((file) => file?.url);
                                } else if (typeof value === "string") {
                                  files = value
                                    .split(/\n|,/)
                                    .map((url) => url.trim())
                                    .filter(Boolean)
                                    .map((url) => ({
                                      url,
                                      originalName: url.split("/").pop(),
                                    }));
                                }

                                return files.length > 0 ? (
                                  <TableFilePreview files={files} />
                                ) : (
                                  <span className="text-xs text-gray-400">
                                    --
                                  </span>
                                );
                              })()
                            ) : col.key === "status" ? (
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                  row.status === "active"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {row.status || "-"}
                              </span>
                            ) : col.key === "loginEnabled" ? (
                              canEditEmployee ? (
                                (() => {
                                  const isLoginEnabled =
                                    row.loginEnabled === true;

                                  return (
                                    <button
                                      type="button"
                                      disabled={isTogglingLogin}
                                      onClick={() => {
                                        toggleEmployeeLogin(row._id, {
                                          onSuccess: (data) => {
                                            toast.dismiss();
                                            toast.success(
                                              data?.message ||
                                                (isLoginEnabled
                                                  ? "Employee login disabled successfully."
                                                  : "Employee login enabled successfully."),
                                            );
                                          },

                                          onError: (error) => {
                                            console.error(
                                              "Toggle employee login error:",
                                              error,
                                            );

                                            toast.error(
                                              error?.response?.data?.message ||
                                                "Failed to update employee login.",
                                            );
                                          },
                                        });
                                      }}
                                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                        isLoginEnabled
                                          ? "bg-green-500 hover:bg-green-600"
                                          : "bg-gray-300 hover:bg-gray-400"
                                      } ${
                                        isTogglingLogin
                                          ? "opacity-50 cursor-not-allowed"
                                          : "cursor-pointer"
                                      }`}
                                      title={
                                        isLoginEnabled
                                          ? "Disable Login"
                                          : "Enable Login"
                                      }
                                    >
                                      <span
                                        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                                          isLoginEnabled
                                            ? "translate-x-6"
                                            : "translate-x-1"
                                        }`}
                                      />
                                    </button>
                                  );
                                })()
                              ) : (
                                <span className="text-xs text-gray-400">
                                  --
                                </span>
                              )
                            ) : col.key === "dateOfJoining" ||
                              col.key === "dateOfBirth" ? (
                              formatDate(row?.[col.key])
                            ) : col.key === "workingHours" ? (
                              row?.workingHours != null ? (
                                `${row.workingHours} hr`
                              ) : (
                                "-"
                              )
                            ) : col.key === "halfDayHours" ? (
                              row?.halfDayHours != null ? (
                                `${row.halfDayHours} hr`
                              ) : (
                                "-"
                              )
                            ) : (
                              (row?.[col.key] ?? "-")
                            )}
                          </td>
                        ))}

                        {/* ACTIONS */}

                        {/* ACTIONS */}
                        {hasEmployeeActions && (
                          <td className="p-3 sticky right-0 z-10 bg-white">
                            <div className="flex justify-center gap-2">
                              {/* EDIT EMPLOYEE */}
                              {canEditEmployee && (
                                <Link to={`/employees/edit/${row._id}`}>
                                  <button
                                    type="button"
                                    className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200"
                                    title="Edit Employee"
                                  >
                                    <Pencil size={16} />
                                  </button>
                                </Link>
                              )}

                              {/* PERMISSIONS */}
                              {canEditEmployee && (
                                <Link to={`/permissions/employee/${row._id}`}>
                                  <button
                                    type="button"
                                    className="p-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
                                    title="Manage Permissions"
                                  >
                                    <ShieldCheck size={16} />
                                  </button>
                                </Link>
                              )}

                              {/* DELETE EMPLOYEE */}
                              {/* DELETE EMPLOYEE */}
                              {canDeleteEmployee && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (row.loginEnabled === true) {
                                      toast.dismiss();
                                      toast.warning(
                                        "Employee cannot be deleted while login is enabled. Please disable login first.",
                                      );
                                      return;
                                    }
                                    setDeleteId(row._id);
                                    setShowDeleteModal(true);
                                  }}
                                  disabled={deletingEmployee}
                                  className={`p-2 rounded-lg ${
                                    row.loginEnabled
                                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                      : "bg-red-100 text-red-600 hover:bg-red-200"
                                  } disabled:opacity-50`}
                                  title={
                                    row.loginEnabled
                                      ? "Disable employee login before deleting"
                                      : "Delete Employee"
                                  }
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
                      <td colSpan={TABLE_COLUMNS.length + 1}>
                        <NoDataFound
                          title="No Employees Found"
                          description="Try searching different keywords"
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              )}
            </table>
          </div>
          {/* MOBILE EMPLOYEE CARDS */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-3 md:hidden">
            {isPending ? (
              Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="animate-pulse rounded-xl border bg-white p-4"
                >
                  <div className="h-4 w-24 rounded bg-gray-200" />
                  <div className="mt-3 h-5 w-40 rounded bg-gray-200" />
                  <div className="mt-2 h-3 w-28 rounded bg-gray-200" />
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="h-10 rounded bg-gray-100" />
                    <div className="h-10 rounded bg-gray-100" />
                    <div className="h-10 rounded bg-gray-100" />
                    <div className="h-10 rounded bg-gray-100" />
                  </div>
                </div>
              ))
            ) : displayedEmployees.length > 0 ? (
              displayedEmployees.map((row, idx) => (
                <EmployeesMobileCard
                  key={row._id || idx}
                  employee={row}
                  index={idx}
                  currentPage={currentPage}
                  rowsPerPage={rowsPerPage}
                  canEditEmployee={canEditEmployee}
                  canDeleteEmployee={canDeleteEmployee}
                  isTogglingLogin={isTogglingLogin}
                  deletingEmployee={deletingEmployee}
                  onToggleLogin={handleToggleEmployeeLogin}
                  onDelete={handleMobileDelete}
                />
              ))
            ) : (
              <div className="rounded-xl bg-white p-5">
                <NoDataFound
                  title="No Employees Found"
                  description="Try searching different keywords"
                />
              </div>
            )}
          </div>
          {/* ================= PAGINATION ================= */}

          <div className="flex flex-col items-center justify-between gap-3 border-t p-3 sm:flex-row">
            <span className="text-sm text-gray-500">
              Showing{" "}
              {totalRecords === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1} -{" "}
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
        {/* ============================================================
    DELETE CONFIRMATION MODAL
============================================================ */}
        <ConfirmModal
          isOpen={showDeleteModal}
          title="Delete Employee"
          message="Are you sure you want to deactivate this employee? This action cannot be undone."
          onConfirm={handleDelete}
          onCancel={() => {
            if (deletingEmployee) return;
            setShowDeleteModal(false);
            setDeleteId(null);
          }}
        />
        {/* ================= EMPLOYEE FILTER ================= */}
        <EmployeeFilter
          isOpen={filterOpen}
          onClose={() => setFilterOpen(false)}
          employees={employeesData}
          initialFilters={filters}
          onApply={(data, labels) => {
            setFilters(data);
            setFilterLabels(labels);

            localStorage.setItem(
              "employees_filter_labels",
              JSON.stringify(labels),
            );

            setCurrentPage(1);
          }}
          handleReset={handleReset}
          resetTrigger={resetTrigger}
        />
      </>
    </div>
  );
};

export default EmployeesTable;