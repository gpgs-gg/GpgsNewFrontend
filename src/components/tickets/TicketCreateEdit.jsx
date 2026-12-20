import React, { useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Select from "react-select";
import { selectStyles } from "../../utils/selectStyles";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  useCreateTicketData,
  useSingleTicketData,
  useUpdateTicketData,
  getTicketNavigation,
} from "./services";
import { useEffect, useState } from "react";
import { useCurrentUser } from "../../auth/services";
import {
  convertStringFormatDate,
  formatDateAndTime,
} from "../../utils/dateFormatter";
import Loader from "../common/Loader";
import { getPropertyDropdown } from "../properties/services";
import { AsyncPaginate } from "react-select-async-paginate";
import { Link } from "react-router-dom";
import FilePreview from "../common/FilePreview";
import { useBatchOptions } from "../Options/services";
import { useManagerEmployees } from "../EmployeeDetails/Services/index";
import { useEmployeeDetailsData } from "../EmployeeDetails/Services/index";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "../../context/authContext";
import { compressAttachment } from "../../utils/compressFile";
import { Copy } from "lucide-react";
function TicketCreateEdit() {
  const navigate = useNavigate();
  const { id } = useParams();
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch, getValues,
    formState: { errors, isDirty },
  } = useForm();
  const { user } = useAuth();
  // Api Hooks
  const { mutate: createTicket, isPending: isCreateTicket } =
    useCreateTicketData();
  const { mutate: updateTicket, isPending: isUpdateTicket } =
    useUpdateTicketData();
  const { data: singleTicket } = useSingleTicketData(id);
  const { data: currentUser } = useCurrentUser();
  const { data: options = {} } = useBatchOptions([
    "department",
    "categories",
    "priority",
    "ticketstatus",
    "yesno",
  ]);
  const { data: managerData } = useManagerEmployees();
  const { data: employeeData } = useEmployeeDetailsData({
    page: 1,
    limit: 1000,
  });
  const [navigation, setNavigation] = useState({
    previousId: null,
    nextId: null,
  });
  const [attachmentFiles, setAttachmentFiles] = useState([]);
  const [existingAttachments, setExistingAttachments] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [compressionFileName, setCompressionFileName] = useState("");
  const [pendingFiles, setPendingFiles] = useState([]);
  const [isDepartmentChanged, setIsDepartmentChanged] = useState(false);
  const submitLockRef = useRef(false);
  const assignee = watch("assignee");
  const manager = watch("manager");
  const ticketManager = watch("ticketManager");

  const userName =
    user?.Name || user?.name || user?.fullName || user?.username || "System";

  useEffect(() => {
    if (id && singleTicket?.data) {
      const ticket = singleTicket.data;

      setSelectedProperty(
        ticket.propertyId
          ? {
            value: ticket.propertyId._id,
            label: ticket.propertyId.propertyCode,
            propLocation: ticket.propertyId.propertyLocation,
          }
          : null,
      );

      reset({
        ...ticket,

        propertyId: ticket.propertyId?._id || "",

        targetDate: ticket.targetDate ? new Date(ticket.targetDate) : null,

        acknowledgedDate: ticket.acknowledgedDate
          ? new Date(ticket.acknowledgedDate)
          : null,
      });

      setExistingAttachments(ticket.attachment || []);
    }
  }, [id, singleTicket, reset]);

  const location = useLocation();

  const filters = location.state?.filters || {};
  const search = location.state?.search || "";
const selectedTicketTab = location.state?.selectedTicketTab || "all";
  useEffect(() => {
    if (!id) return;

    const loadNavigation = async () => {
      try {
        const res = await getTicketNavigation({
          id,
          search,
          ...filters,
          ...(selectedTicketTab !== "all"
            ? { createdBy: selectedTicketTab }
            : {}),
        });

        setNavigation({
          previousId: res.previousId,
          nextId: res.nextId,
        });
      } catch (err) {
        console.log(err);
      }
    };

    loadNavigation();
  }, [id, search, filters , selectedTicketTab]);

  const DepartmentOptions = options.department || [];
  const CategoryOptions = options.categories || [];
  const PriorityOptions = options.priority || [];
  const StatusOptions = options.ticketstatus || [];
  const YesNoOptions = options.yesno || [];

  const loadPropertyOptions = async (search, loadedOptions, { page }) => {
    const res = await getPropertyDropdown({
      page,
      limit: 10,
      search,
    });
    const options = [
      ...new Map(
        res.data.map((item) => [
          item.propertyCode,
          {
            value: item._id,
            label: item.propertyCode,
            propLocation: item.propertyLocation, // <-- Add this
          },
        ]),
      ).values(),
    ];

    return {
      options,
      hasMore: res.hasMore,
      additional: {
        page: page + 1,
      },
    };
  };

  const ManagerOptions =
    managerData?.data
      ?.filter((employee) => employee.loginEnabled === true)
      ?.map((employee) => ({
        value: employee.employeeName,
        label: employee.employeeName,
      })) || [];

  const TicketManagerOptions =
    employeeData?.data
      ?.filter(
        (employee) =>
          employee.ticketManager === true && employee.loginEnabled === true,
      )
      ?.map((employee) => ({
        value: employee.employeeName,
        label: employee.employeeName,
      })) || [];

  const AssigneeOptions =
    employeeData?.data
      ?.filter((employee) => employee.loginEnabled === true)
      ?.map((employee) => ({
        value: employee.employeeName,
        label: employee.employeeName,
      })) || [];

  const onSubmit = (data) => {

    // console.log("Submit triggered");
    // console.log("isDirty:", isDirty);
    // console.log("submitLock:", submitLockRef.current);
    // console.log("isCompressing:", isCompressing);

    const hasAttachmentChanges =
      attachmentFiles.length > 0 ||
      existingAttachments.length !==
      (singleTicket?.data?.attachment?.length || 0);

    if (!isDirty && !hasAttachmentChanges) {
      toast.dismiss();
      toast.info("No changes detected.");
      return;
    }

    if (submitLockRef.current) return;
    submitLockRef.current = true;

    const formData = new FormData();
    Object.keys(data).forEach((key) => {
      const value = data[key];

      if (
        value !== null &&
        value !== undefined &&
        key !== "attachment" &&
        key !== "workLogs" &&
        key !== "createdBy" &&
        key !== "createdByName" &&
        key !== "updatedByName"
      ) {
        if (key === "targetDate" && value instanceof Date) {
          formData.append(key, convertStringFormatDate(value));
        } else if (value instanceof Date) {
          formData.append(key, value.toISOString());
        } else {
          formData.append(key, value);
        }
      }
    });

    for (const [key, value] of formData.entries()) {
      console.log(key, value);
    }
    if (!id) {
      formData.append("createdBy", currentUser?.user?.role || "");
      formData.append("createdByName", currentUser?.user?.name || "");
    }
    formData.append("updatedByName", currentUser?.user?.name || "");
    formData.append("role", currentUser?.user?.role || "");
    // formData.append("dateCreated", convertStringFormatDateTime(new Date()));
    // formData.append("propertyLocation", )
    formData.append("auditorLog", data.auditorLog || "");
    // Existing attachments
    formData.append("existingAttachments", JSON.stringify(existingAttachments));
    // New Attachments
    attachmentFiles.forEach((file) => {
      formData.append("attachment", file);
    });



    // console.log("Before updateTicket API call", {
    //   id,
    //   isDirty,
    //   submitLock: submitLockRef.current,
    //   isCompressing,
    //   formDataEntries: [...formData.entries()].map(
    //     ([key, value]) => ({
    //       key,
    //       value:
    //         value instanceof File
    //           ? `${value.name} (${value.size} bytes)`
    //           : value,
    //     })
    //   ),
    // });





    if (id) {
      updateTicket(
        {
          id,
          data: formData,
        },
        {
          onSuccess: (res) => {
            toast.dismiss();
            toast.success(res.message);
            submitLockRef.current = false;
            // navigate("/tickets");
            reset();
            setAttachmentFiles([]);
            setExistingAttachments([]);
          },
          onError: (err) => {
            console.error("Ticket Update Error:", {
              message: err?.message,
              status: err?.response?.status,
              response: err?.response?.data,
            });

            submitLockRef.current = false;
            toast.dismiss();
            toast.error(
              err?.response?.data?.message || "Update Failed"
            );
          },
        },
      );
    } else {
      createTicket(formData, {
        onSuccess: (res) => {
          toast.dismiss();
          toast.success(res.message);
          submitLockRef.current = false;
          navigate("/tickets");

          reset();

          setAttachmentFiles([]);
          setExistingAttachments([]);
        },

        onError: (err) => {
          submitLockRef.current = false;
          toast.dismiss();
          toast.error(err?.response?.data?.message || "Create Failed");
        },
      });
    }
  };

  return (
    <div className="max-w-12xl mx-auto px-2">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-4 py-2 hidden md:block">
          <div className="grid grid-cols-2 gap-2 justify-between  items-center">
            <div>
              <h1 className="text-2xl font-bold">
                {id ? "Update Ticket" : "Create Ticket"}
              </h1>

              <p className="text-sm text-gray-500">
                {id
                  ? `${singleTicket?.data?.ticketId} - ${formatDateAndTime(singleTicket?.data?.createdAt)}`
                  : "Create and manage PG Ticket Details"}
              </p>
            </div>
            <div className="flex justify-end  border-red-200  gap-5">
              <Link to="/tickets">
                <button
                  type="button"
                  className="border border-gray-600 hover:bg-gray-700 hover:text-white px-6 py-2 rounded-lg font-medium"
                >
                  Cancel
                </button>
              </Link>

              <button
                type="submit"
                disabled={isCreateTicket || isUpdateTicket || isCompressing}
                className="theme-btn text-white px-5 py-2 rounded-lg"
              >
                {isCreateTicket || isUpdateTicket ? (
                  <div className="flex justify-center items-center gap-2">
                    <Loader /> Processing...
                  </div>
                ) : id ? (
                  "Update Ticket"
                ) : (
                  "Create Ticket"
                )}
              </button>
            </div>
          </div>
        </div>
        {/* Property Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-5">
            <h2 className="text-lg sm:text-xl font-semibold mb-0 flex justify-between">
              Ticket Details{" "}
              <Link to="/tickets" className="md:hidden">
                <button type="button" className="text-black text-sm">
                  ❌
                </button>
              </Link>
            </h2>

            {id && (
              <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end sm:gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={!navigation.previousId}
                  className="border border-gray-300 theme-btn w-full sm:w-auto px-3 sm:px-5 py-2 rounded-lg font-medium text-sm sm:text-base disabled:opacity-40 disabled:cursor-not-allowed"
                  onClick={() =>
                    navigate(`/tickets/edit/${navigation.previousId}`, {
                      state: location.state,
                    })
                  }
                >
                  <div className="flex items-center justify-center gap-1">
                    <ChevronLeft size={18} />
                    Previous
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!navigation.nextId}
                  className="border border-gray-300 theme-btn w-full sm:w-auto px-3 sm:px-5 py-2 rounded-lg font-medium text-sm sm:text-base disabled:opacity-40 disabled:cursor-not-allowed"
                  onClick={() =>
                    navigate(`/tickets/edit/${navigation.nextId}`, {
                      state: location.state,
                    })
                  }
                >
                  <div className="flex items-center justify-center gap-1">
                    Next
                    <ChevronRight size={18} />
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Property */}
            <Controller
              name="propertyId"
              control={control}
              rules={{
                required: "Property is required",
              }}
              render={({ field }) => (
                <div
                  className={`select-group ${field.value ? "has-value" : ""}`}
                >
                  <label className="select-label form-label required-label">
                    Property Code
                  </label>

                  <AsyncPaginate
                    additional={{ page: 1 }}
                    debounceTimeout={500}
                    isClearable
                    isDisabled={id ? true : false}
                    placeholder=""
                    loadOptions={loadPropertyOptions}
                    styles={selectStyles}
                    value={selectedProperty}
                    onChange={(selected) => {
                      setSelectedProperty(selected);
                      field.onChange(selected?.value || "");
                    }}
                  />

                  {errors.propertyId && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.propertyId.message}
                    </p>
                  )}
                </div>
              )}
            />

            {/* Department */}
            <Controller
              name="department"
              control={control}
              rules={{
                required: "Department is required",
              }}
              render={({ field }) => (
                <div
                  className={`select-group ${field.value ? "has-value" : ""}`}
                >
                  <label className="select-label form-label required-label">
                    Department
                  </label>
                  <Select
                    {...field}
                    options={DepartmentOptions}
                    placeholder=""
                    isClearable
                    value={DepartmentOptions.find(
                      (x) => x.value === field.value,
                    )}
                    onChange={(selected) => {
                      const oldDepartment = field.value ?? "";
                      const newDepartment = selected?.value ?? "";

                      if (oldDepartment !== newDepartment) {
                        setIsDepartmentChanged(true);
                        // Reset ticket status to Open when department changes
                        if (id) {
                          setValue("status", "Open", {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }
                        // Clear all assignment fields
                        setValue("ticketManager", "", {
                          shouldDirty: true,
                          shouldValidate: true,
                        });

                        setValue("manager", "", {
                          shouldDirty: true,
                          shouldValidate: true,
                        });

                        setValue("assignee", "", {
                          shouldDirty: true,
                          shouldValidate: true,
                        });

                        // console.log("Department Changed:", {
                        //   from: oldDepartment,
                        //   to: newDepartment,
                        // });

                        // console.log(
                        //   "Ticket Manager, Manager, and Assignee cleared",
                        // );
                      }

                      field.onChange(newDepartment);
                    }}
                    styles={selectStyles}
                  />
                  {errors.department && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.department.message}
                    </p>
                  )}
                </div>
              )}
            />

            {/* Category */}
            <Controller
              name="category"
              control={control}
              rules={{
                required: "Category is required",
              }}
              render={({ field }) => (
                <div
                  className={`select-group ${field.value ? "has-value" : ""}`}
                >
                  <label className="select-label form-label required-label">
                    Category
                  </label>
                  <Select
                    {...field}
                    options={CategoryOptions}
                    placeholder=""
                    isClearable
                    value={CategoryOptions.find((x) => x.value === field.value)}
                    onChange={(e) => field.onChange(e?.value)}
                    styles={selectStyles}
                  />
                  {errors.category && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.category.message}
                    </p>
                  )}
                </div>
              )}
            />

            {/* Priority */}
            <Controller
              name="priority"
              control={control}
              rules={{
                required:
                  assignee || manager || ticketManager
                    ? "Priority is required"
                    : false,
              }}
              render={({ field }) => (
                <div
                  className={`select-group ${field.value ? "has-value" : ""}`}
                >
                  <label
                    className={`select-label form-label ${assignee || manager || ticketManager
                        ? "required-label"
                        : ""
                      }`}
                  >
                    Priority
                  </label>

                  <Select
                    {...field}
                    options={PriorityOptions}
                    placeholder=""
                    isClearable
                    value={
                      PriorityOptions.find((x) => x.value === field.value) ||
                      null
                    }
                    onChange={(e) => field.onChange(e?.value ?? "")}
                    styles={selectStyles}
                  />

                  {errors.priority && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.priority.message}
                    </p>
                  )}
                </div>
              )}
            />

            {/* Title */}
            <div className="form-group md:col-span-2">
              <input
                {...register("title", {
                  required: "Title is required",
                })}
                className="form-input"
                placeholder=" "
              />
              {errors.title && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.title.message}
                </p>
              )}
              <label className="form-label form-label required-label">
                Title
              </label>
            </div>

            {/* Target Date */}
            <Controller
              name="targetDate"
              control={control}
              render={({ field }) => (
                <div
                  className={`datepicker-group ${field.value ? "has-value" : ""}`}
                >
                  <label className="datepicker-label">Target Date</label>

                  <DatePicker
                    selected={field.value}
                    onChange={(date) => field.onChange(date)}
                    dateFormat="dd MMM yyyy"
                    className="custom-datepicker"
                  />
                </div>
              )}
            />

            {/* Status */}
            {id && (
              <Controller
                name="status"
                control={control}
                rules={{
                  required: "Status is required",
                }}
                render={({ field }) => (
                  <div
                    className={`select-group ${field.value ? "has-value" : ""}`}
                  >
                    <label className="select-label form-label required-label">
                      Status
                    </label>
                    <Select
                      {...field}
                      options={StatusOptions}
                      placeholder=""
                      isClearable
                      value={StatusOptions.find((x) => x.value === field.value)}
                      onChange={(e) => field.onChange(e?.value)}
                      styles={selectStyles}
                    />
                    {errors.status && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.status.message}
                      </p>
                    )}
                  </div>
                )}
              />
            )}
          </div>
        </div>

        {/* Internet Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold mb-4">Assignment</h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Controller
              name="manager"
              control={control}
              render={({ field }) => (
                <div
                  className={`select-group ${field.value ? "has-value" : ""}`}
                >
                  <label className="select-label">Manager</label>

                  <Select
                    {...field}
                    options={ManagerOptions}
                    placeholder=""
                    isClearable
                    value={ManagerOptions.find((x) => x.value === field.value)}
                    onChange={(e) => field.onChange(e?.value)}
                    styles={selectStyles}
                  />
                </div>
              )}
            />

            <Controller
              name="ticketManager"
              control={control}
              render={({ field }) => (
                <div
                  className={`select-group ${field.value ? "has-value" : ""}`}
                >
                  <label className="select-label">Ticket Manager</label>

                  <Select
                    {...field}
                    options={TicketManagerOptions}
                    placeholder=""
                    isClearable
                    value={TicketManagerOptions.find(
                      (x) => x.value === field.value,
                    )}
                    onChange={(e) => field.onChange(e?.value)}
                    styles={selectStyles}
                  />
                </div>
              )}
            />

            <Controller
              name="assignee"
              control={control}
              render={({ field }) => (
                <div
                  className={`select-group ${field.value ? "has-value" : ""}`}
                >
                  <label className="select-label">Assignee</label>

                  <Select
                    {...field}
                    options={AssigneeOptions}
                    placeholder=""
                    isClearable
                    value={AssigneeOptions.find((x) => x.value === field.value)}
                    onChange={(e) => field.onChange(e?.value)}
                    styles={selectStyles}
                  />
                </div>
              )}
            />

            <Controller
              name="customerImpacted"
              control={control}
              rules={{
                required: "Customer Impacted is required",
              }}
              render={({ field }) => (
                <div
                  className={`select-group ${field.value ? "has-value" : ""}`}
                >
                  <label className="select-label form-label required-label">
                    Customer Impacted
                  </label>

                  <Select
                    {...field}
                    options={YesNoOptions}
                    placeholder=""
                    isClearable
                    value={YesNoOptions.find((x) => x.value === field.value)}
                    onChange={(e) => field.onChange(e?.value)}
                    styles={selectStyles}
                  />

                  {errors.customerImpacted && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.customerImpacted.message}
                    </p>
                  )}
                </div>
              )}
            />

            <Controller
              name="escalated"
              control={control}
              render={({ field }) => (
                <div
                  className={`select-group ${field.value ? "has-value" : ""}`}
                >
                  <label className="select-label">Escalated</label>

                  <Select
                    {...field}
                    options={YesNoOptions}
                    placeholder=""
                    isClearable
                    value={YesNoOptions.find((x) => x.value === field.value)}
                    onChange={(e) => field.onChange(e?.value)}
                    styles={selectStyles}
                  />
                </div>
              )}
            />
            <div className="form-group">
              <input
                {...register("roomNo")}
                className="form-input"
                placeholder=" "
              />
              <label className="form-label">Room No.</label>
            </div>

            {/* Bed No */}
            <div className="form-group">
              <input
                {...register("bedNo")}
                className="form-input"
                placeholder=" "
              />
              <label className="form-label">Bed No.</label>
            </div>
            {/* Created By */}
            {id && (
              <div
                className={`form-group ${currentUser?.user?.role ? "has-value" : ""}`}
              >
                <input
                  type="text"
                  value={
                    id
                      ? `${singleTicket?.data?.createdByName || ""} ${singleTicket?.data?.createdByRole
                        ? `(${singleTicket.data.createdByRole})`
                        : ""
                      }`
                      : `${currentUser?.user?.name || ""} ${currentUser?.user?.role
                        ? `(${currentUser.user.role})`
                        : ""
                      }`
                  }
                  readOnly
                  className="form-input bg-gray-100 cursor-not-allowed"
                  placeholder=" "
                />

                <label className="form-label">Created By</label>
              </div>
            )}
          </div>
        </div>

        {/* Utility Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">

          <div className=" flex  items-center gap-2 text-xl font-semibold mb-4">Description

            <span>

              <button
                type="button"
                onClick={async () => {
                  const title = getValues("title");
                  const description = getValues("description");

                  if (!title?.trim() && !description?.trim()) {
                    toast.dismiss();
                    toast.error("Title and Description are empty");
                    return;
                  }

                  const copyText = `Title: ${title || ""}

Description: ${description || ""}`;

                  try {
                    await navigator.clipboard.writeText(copyText);

                    toast.dismiss();
                    toast.success("Title and Description copied successfully");
                  } catch (error) {
                    console.error("Copy Error:", error);
                    toast.dismiss();
                    toast.error("Failed to copy details");
                  }
                }}
                className=" top-2  right-2 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-md px-2 py-1 text-sm font-medium flex items-center gap-1"
              >
                <Copy size={15} />
                {/* Copy */}
              </button>
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-group relative">
              <textarea
                disabled={id ? true : false}
                rows={5}
                {...register("description", {
                  required: "Description is required",
                })}
                className="form-input"
              />

              {errors.description && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.description.message}
                </p>
              )}

              <label className="form-label form-label required-label">
                Description
              </label>


            </div>
            <div className="form-group md:col-span-1">
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm,application/pdf"
                className="form-input !border !border-red-500 md:!border-gray-400"
                onChange={async (e) => {
                  const files = Array.from(e.target.files || []);

                  if (!files.length) return;

                  // Show original files immediately while compression runs
                  setPendingFiles(files);
                  setIsCompressing(true);
                  setCompressionProgress(0);

                  try {
                    const compressedFiles = [];

                    for (const file of files) {
                      setCompressionFileName(file.name);
                      setCompressionProgress(0);

                      const originalSize = file.size;

                      const compressedFile = await compressAttachment(
                        file,
                        (progress) => {
                          setCompressionProgress(progress);
                        },
                      );

                      const compressedSize = compressedFile.size;

                      const reducedBy =
                        originalSize > 0
                          ? ((originalSize - compressedSize) / originalSize) *
                          100
                          : 0;

                      console.log(`File: ${file.name}`);
                      console.log(
                        `Original Size: ${(originalSize / 1024 / 1024).toFixed(2)} MB`,
                      );
                      console.log(
                        `Compressed Size: ${(compressedSize / 1024 / 1024).toFixed(2)} MB`,
                      );
                      console.log(`Reduced By: ${reducedBy.toFixed(2)}%`);

                      compressedFiles.push(compressedFile);
                    }

                    setAttachmentFiles((prev) => {
                      const updated = [...prev, ...compressedFiles];

                      setValue("attachment", updated, {
                        shouldDirty: true,
                      });

                      return updated;
                    });

                    setCompressionProgress(100);
                  } catch (error) {
                    console.error("Attachment compression failed:", error);

                    toast.dismiss();
                    toast.error(
                      error?.message || "Failed to compress attachment.",
                    );
                  } finally {
                    setPendingFiles([]);
                    setIsCompressing(false);
                    setCompressionProgress(0);
                    setCompressionFileName("");
                    e.target.value = "";
                  }
                }}
              // onChange={(e) => {
              //   const files = Array.from(e.target.files);

              //   setAttachmentFiles((prev) => {
              //     const updated = [...prev, ...files];

              //     setValue("attachment", updated);

              //     return updated;
              //   });

              //   e.target.value = "";
              // }}
              />

              <label className="form-label !text-red-500 md:!text-black">Attachment</label>
              <FilePreview
                files={attachmentFiles}
                pendingFiles={pendingFiles}
                existingFiles={existingAttachments}
                isCompressing={isCompressing}
                compressionProgress={compressionProgress}
                compressionFileName={compressionFileName}
                onRemoveExisting={(index) =>
                  setExistingAttachments((prev) =>
                    prev.filter((_, i) => i !== index),
                  )
                }
                onRemoveNew={(index) =>
                  setAttachmentFiles((prev) => {
                    const updated = prev.filter((_, i) => i !== index);

                    setValue("attachment", updated, {
                      shouldDirty: true,
                    });

                    return updated;
                  })
                }
              />
              {/* <FilePreview
                files={attachmentFiles}
                existingFiles={existingAttachments}
                onRemoveExisting={(index) =>
                  setExistingAttachments((prev) =>
                    prev.filter((_, i) => i !== index),
                  )
                }
                onRemoveNew={(index) =>
                  setAttachmentFiles((prev) =>
                    prev.filter((_, i) => i !== index),
                  )
                }
              /> */}
            </div>

            {id && (
              <div className="form-group">
                <textarea
                  rows={5}
                  {...register("newWorkLog", {})}
                  className="form-input"
                />
                <label className="form-label form-label ">Add WorkLog</label>
              </div>
            )}

            {id && (
              <div className="border rounded-lg bg-gray-50 py-2 px-4 h-44 flex flex-col md:col-span-1">
                <h3 className="font-semibold text-lg mb-1">Work Log History</h3>

                <div className="flex-1 overflow-y-auto">
                  {(singleTicket?.data?.workLogs || [])
                    .slice()
                    .reverse()
                    .map((log) => {
                      const isClient = log.role === "Client";

                      return (
                        <div
                          key={log._id}
                          className={`flex w-full py-3 ${isClient ? "justify-start" : "justify-end"
                            }`}
                        >
                          <div
                            className={`max-w-[80%] rounded-lg px-3 py-2 ${isClient
                                ? "bg-blue-50 border border-blue-200"
                                : "bg-gray-50 border border-gray-200"
                              }`}
                          >
                            <small className="block text-gray-500">
                              {log.createdBy || "System"} •{" "}
                              {formatDateAndTime(log.createdAt)}
                            </small>

                            <p className="whitespace-pre-line text-sm break-words">
                              {log.message}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </div>
        {/* Hindi Title */}
        {/* <div className="form-group">
          <input
            {...register("hindiTitle", {
              required: "Hindi Title is required",
            })}
            className="form-input"
            placeholder=" "
          />

          {errors.hindiTitle && (
            <p className="text-red-500 text-sm mt-1">
              {errors.hindiTitle.message}
            </p>
          )}

          <label className="form-label required-label">
            Hindi Title (हिंदी शीर्षक)
          </label>
        </div> */}

        {/* Hindi Description */}
        <div className="form-group">
          <textarea
            rows={5}
            {...register("hindiDescription")}
            className="form-input"
            placeholder=" "
          />

          {/* {errors.hindiDescription && (
            <p className="text-red-500 text-sm mt-1">
              {errors.hindiDescription.message}
            </p>
          )} */}

          <label className="form-label ">
            Hindi Description (हिंदी विवरण)
          </label>
        </div>
        {/* Owner Details */}
        {id && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold mb-4">Auditor</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="form-group md:col-span-2">
                <textarea
                  {...register("auditorLog")}
                  placeholder=" "
                  className="form-input min-h-25"
                />
                <label className="form-label">Auditor Log</label>
              </div>

              <div className="form-group">
                <input
                  {...register("actualTimeSpent")}
                  className="form-input"
                  placeholder=" "
                />

                <label className="form-label">Actual Time</label>
              </div>
              {singleTicket?.data?.auditorLogs?.length > 0 && (
                <div className="border rounded-lg p-4 bg-gray-50 h-48 col-span-4 flex flex-col">
                  <h3 className="font-semibold mb-3 shrink-0">
                    Auditor Log History
                  </h3>

                  <div className="overflow-y-auto flex-1 pr-2">
                    {singleTicket.data.auditorLogs
                      .slice()
                      .reverse()
                      .map((log) => (
                        <div
                          key={log._id}
                          className="border-b last:border-b-0 py-3"
                        >
                          <p className="break-words">{log.message}</p>

                          <small className="text-gray-500">
                            {log.createdBy || "System"} •{" "}
                            {new Date(log.createdAt).toLocaleString()}
                          </small>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        <div className="flex justify-end gap-5">
          <Link to="/tickets">
            <button
              type="button"
              className="border border-gray-600 hover:bg-gray-700 hover:text-white px-6 py-2 rounded-lg font-medium"
            >
              Cancel
            </button>
          </Link>

          <button
            type="submit"
            disabled={isCreateTicket || isUpdateTicket || isCompressing}
            className="theme-btn text-white px-5 py-2 rounded-lg"
          >
            {isCreateTicket || isUpdateTicket ? (
              <div className="flex justify-center items-center gap-2">
                <Loader /> Processing...
              </div>
            ) : id ? (
              "Update Ticket"
            ) : (
              "Create Ticket"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default TicketCreateEdit;
