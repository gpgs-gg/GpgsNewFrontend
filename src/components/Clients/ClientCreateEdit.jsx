import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { selectStyles } from "../../utils/selectStyles";
import Select from "react-select";
import {
    useBedsData,
    useCreateClientData,
    usePropertiesDropdown,
    useSingleClientData,
    useUpdateClientData,
} from "./services";
import DatePicker from "react-datepicker";
import FilePreview from "../common/FilePreview";
import { useNavigate, useParams } from "react-router-dom";
import Loader from "../common/Loader";
import {
    convertStringFormatDate,
    formatDateAndTime,
} from "../../utils/dateFormatter";
import { toast } from "react-toastify";
import { useAuth } from "../../context/authContext";

const ClientCreateEdit = () => {
    const { user } = useAuth();

    const userName =
        user?.Name || user?.name || user?.fullName || user?.username || "System";
    const navigate = useNavigate();

    const { clientId } = useParams();

    const isViewMode = window.location.pathname.includes("/view/");

    const { data: propertiesDropdown, isPending: ispropertiesDropdown } =
        usePropertiesDropdown();

    const { mutate: createClientData, isPending: isSubmitClientData } =
        useCreateClientData();
    const { data: singleClientData, isPending: isSingleClientData } =
        useSingleClientData(clientId);
    const { mutate: updateClientData, isPending: isUpdateClientData } =
        useUpdateClientData(clientId);

    const { data: bedData } = useBedsData();

    const [photoFiles, setPhotoFiles] = useState([]);
    const [aadhaarFiles, setAadhaarFiles] = useState([]);
    const [companyFiles, setCompanyFiles] = useState([]);
    const [nocFiles, setNocFiles] = useState([]);
    const [agreementFiles, setAgreementFiles] = useState([]);

    const [existingPhoto, setExistingPhoto] = useState([]);
    const [existingAadhaar, setExistingAadhaar] = useState([]);
    const [existingCompanyFiles, setExistingCompanyFiles] = useState([]);
    const [existingNocFiles, setExistingNocFiles] = useState([]);
    const [existingAgreementFiles, setExistingAgreementFiles] = useState([]);

    const { control, register, handleSubmit, reset, setValue, watch } = useForm({
        defaultValues: {
            newWorkLog: "",
            clientDocsStatus: ["Pending"],
            parentDocsStatus: "Pending",
        },
    });

    const selectedPropertyOption = singleClientData?.data?.propertyId
        ? {
            value: singleClientData.data.propertyId._id,
            label: singleClientData.data.propertyId.propertyCode,
        }
        : null;

    const selectedBedOption = singleClientData?.data?.bedId
        ? {
            value: singleClientData.data.bedId._id,
            label: singleClientData.data.bedId.bedNo,
        }
        : null;
    const isBookingCancelledOptions = [
        {
            value: true,
            label: "Yes",
        },
        {
            value: false,
            label: "No",
        },
    ];

    const isStayTypeOptions = [
        {
            value: "T. Booked",
            label: "T. Booked",
        },
        {
            value: "P. Booked",
            label: "P. Booked",
        },
    ];
    const clientDocsStatusOptions = [
        { value: "Pending", label: "Pending" },
        { value: "KYC Done", label: "KYC Done" },
        { value: "AG Done", label: "AG Done" },
        { value: "P NOC Done", label: "P NOC Done" },
    ];

    const parentDocsStatusOptions = [
        { value: "Pending", label: "Pending" },
        { value: "KYC Done", label: "KYC Done" },
    ];
    useEffect(() => {
        const ClientData = singleClientData?.data;
        if (!ClientData) return;

        reset({
            propertyId: ClientData.propertyId?._id,
            roomNo: ClientData?.bedId?.roomNo,
            bedId: ClientData.bedId?._id,
            stayType: ClientData?.stayType,
            fullName: ClientData.fullName,
            whatsappNo: ClientData.whatsappNo,
            callingNo: ClientData.callingNo,
            clientDoj: ClientData.clientDoj,
            ebDoj: ClientData.ebDoj,
            rentDate: ClientData.rentDate,
            monthlyRent: ClientData.monthlyRent,
            depositAmount: ClientData.depositAmount,
            emailId: ClientData.emailId,
            parkingCharges: ClientData.parkingCharges,
            processingFees: ClientData.processingFees,
            isBookingCancelled: ClientData.isBookingCancelled,
            noticeStartDate: ClientData.noticeStartDate,
            noticeLastDate: ClientData.noticeLastDate,
            clientVacatingDate: ClientData.clientVacatingDate,
            vacationStartDate1: ClientData.vacationStartDate1,
            vacationLastDate1: ClientData.vacationLastDate1,
            vacationStartDate2: ClientData.vacationStartDate2,
            vacationLastDate2: ClientData.vacationLastDate2,
            upcomingRentHikeDate: ClientData.upcomingRentHikeDate
                ? new Date(ClientData.upcomingRentHikeDate)
                : null,
            upcomingRentHikeAmount: ClientData.upcomingRentHikeAmount,
            previousRentHikeDate: ClientData.previousRentHikeDate
                ? new Date(ClientData.previousRentHikeDate)
                : null,
                // Agreement Dates
          agreementStartDate: ClientData.agreementStartDate
            ? new Date(ClientData.agreementStartDate)
            : null,

          agreementLastDate: ClientData.agreementLastDate
            ? new Date(ClientData.agreementLastDate)
            : null,
            comments: ClientData.comment,
            status: ClientData.status,
            // Document Status
            clientDocsStatus:
                Array.isArray(ClientData.clientDocsStatus) &&
                    ClientData.clientDocsStatus.length > 0
                    ? ClientData.clientDocsStatus
                    : ["Pending"],
            parentDocsStatus: ClientData.parentDocsStatus || "Pending",
            // WorkLog
            newWorkLog: "",
        });

        setExistingPhoto(ClientData.photo || []);
        setExistingAadhaar(ClientData.aadhaarCard || []);
        setExistingCompanyFiles(ClientData.collegeIdentification || []);
        setExistingAgreementFiles(ClientData.clientRentalAgreement || []);
        setExistingNocFiles(ClientData.clientPoliceNOC || []);
    }, [singleClientData, reset]);

    const buildFormData = (formData, data, parentKey = "") => {
        Object.keys(data).forEach((key) => {
            const value = data[key];

            const formKey = parentKey ? `${parentKey}[${key}]` : key;

            // File
            if (value instanceof File) {
                formData.append(formKey, value);
            }
            // Array (MULTIPLE FILE FIX)
            else if (Array.isArray(value)) {
                value.forEach((file) => {
                    formData.append(formKey, file);
                });
            }
            // Nested object
            else if (value && typeof value === "object" && !(value instanceof Date)) {
                buildFormData(formData, value, formKey);
            }
            // Date
            else if (value instanceof Date) {
                formData.append(formKey, convertStringFormatDate(value));
            }
            // Normal value
            else {
                formData.append(formKey, value ?? "");
            }
        });
    };

    const onSubmit = (data) => {


     const hasAgreementFiles =
        agreementFiles.length > 0 || existingAgreementFiles.length > 0;

    if (hasAgreementFiles) {
        if (!data.agreementStartDate || !data.agreementLastDate) {
            toast.error(
                "Agreement Start Date and Agreement Last Date are required."
            );
            return;
        }

        const startDate = new Date(data.agreementStartDate);
        const lastDate = new Date(data.agreementLastDate);

        startDate.setHours(0, 0, 0, 0);
        lastDate.setHours(0, 0, 0, 0);

        if (lastDate < startDate) {
            toast.error(
                "Agreement Last Date cannot be before Agreement Start Date."
            );
            return;
        }
    }

        const formData = new FormData();
        buildFormData(formData, data);
        formData.append("createdByName", userName);
        // ✅ existing files (correct way)
        existingPhoto.forEach((url) => {
            formData.append("photoExisting", url);
        });

        existingAadhaar.forEach((url) => {
            formData.append("aadhaarCardExisting", url);
        });

        existingCompanyFiles.forEach((url) => {
            formData.append("collegeIdentificationExisting", url);
        });

        existingAgreementFiles.forEach((url) => {
            formData.append("clientRentalAgreementExisting", url);
        });

        existingNocFiles.forEach((url) => {
            formData.append("clientPoliceNOCExisting", url);
        });

        // 👉 EDIT MODE
        if (clientId) {
            updateClientData(
                { clientId, data: formData },
                {
                    onSuccess: (response) => {
                        toast.dismiss();
                        toast.success(response?.message || "Updated successfully");
                        navigate("/clients");
                    },
                    onError: (error) => {
                        const errorMessage =
                            error?.response?.data?.message ||
                            error?.message ||
                            "Something went wrong";
                        toast.dismiss();
                        toast.error(errorMessage);
                    },
                },
            );
            return;
        }
        // 👉 CREATE MODE
        createClientData(formData, {
            onSuccess: (response) => {
                toast.dismiss();
                toast.success(response?.message || "Created successfully");
                navigate("/client");
            },
            onError: (error) => {
                const errorMessage =
                    error?.response?.data?.message ||
                    error?.message ||
                    "Something went wrong";
                toast.dismiss();
                toast.error(errorMessage);
            },
        });
    };

    const removeFile = (type, index, isExisting = false) => {
        const config = {
            photo: {
                existing: setExistingPhoto,
                files: setPhotoFiles,
                field: "photo",
            },
            aadhaarCard: {
                existing: setExistingAadhaar,
                files: setAadhaarFiles,
                field: "aadhaarCard",
            },
            collegeIdentification: {
                existing: setExistingCompanyFiles,
                files: setCompanyFiles,
                field: "collegeIdentification",
            },
            clientRentalAgreement: {
                existing: setExistingAgreementFiles,
                files: setAgreementFiles,
                field: "clientRentalAgreement",
            },
            clientPoliceNOC: {
                existing: setExistingNocFiles,
                files: setNocFiles,
                field: "clientPoliceNOC",
            },
        };

        const current = config[type];

        if (!current) return;

        if (isExisting) {
            current.existing((prev) => prev.filter((_, i) => i !== index));
        } else {
            current.files((prev) => {
                const updated = prev.filter((_, i) => i !== index);
                setValue(current.field, updated);
                return updated;
            });
        }
    };

    const clientDoj = watch("clientDoj");

    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    const dojDate = clientDoj ? new Date(clientDoj) : null;
    if (dojDate) dojDate.setHours(0, 0, 0, 0);

    const canCancelBooking = dojDate && dojDate >= currentDate;

    return (
        <div className="max-w-12xl mx-auto px-6 ">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="bg-white rounded-xl shadow-sm border border-gray-400 px-4 py-2">
                    <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
                        <div>
                            <h1 className="text-2xl font-bold">
                                {clientId ? "Update Client" : "Create Client"}
                            </h1>

                            <p className="text-sm text-gray-500">
                                {clientId
                                    ? "Update existing Client details"
                                    : "Create and manage PG clents"}
                            </p>
                        </div>

                        <div className="flex justify-end sm:gap-5 gap-3">
                            <button
                                type="button"
                                onClick={() => window.history.back()}
                                className="border border-gray-600 hover:bg-gray-700 hover:text-white px-6 py-2 rounded-lg font-medium"
                            >
                                Cancel
                            </button>
                            {!isViewMode && (
                                <button
                                    type="submit"
                                    disabled={isUpdateClientData || isSubmitClientData}
                                    className="theme-btn text-white px-4 py-2 rounded-lg hover:bg-gray-700"
                                >
                                    {isUpdateClientData || isSubmitClientData ? (
                                        <div className="flex justify-center items-center gap-2">
                                            <Loader />
                                            Processing...
                                        </div>
                                    ) : clientId ? (
                                        "Update client"
                                    ) : (
                                        "Create Client"
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
                {/* Client Permanent Details */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex justify-between">
                        <h2 className="text-xl font-semibold mb-4">
                            Permanent Client Details
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                        <Controller
                            name="propertyId"
                            control={control}
                            defaultValue={null}
                            render={({ field }) => (
                                <div
                                    className={`select-group ${field.value ? "has-value" : ""}`}
                                >
                                    <label className="select-label required-label">
                                        Property Code
                                    </label>

                                    <Select
                                        {...field}
                                        options={
                                            selectedPropertyOption ? [selectedPropertyOption] : []
                                        }
                                        isClearable
                                        placeholder=""
                                        isDisabled
                                        value={selectedPropertyOption}
                                        onChange={(selectedOption) =>
                                            field.onChange(selectedOption?.value)
                                        }
                                        styles={selectStyles}
                                    />
                                </div>
                            )}
                        />
                        <Controller
                            name="bedId"
                            control={control}
                            defaultValue={null}
                            render={({ field }) => (
                                <div
                                    className={`select-group ${field.value ? "has-value" : ""}`}
                                >
                                    <label className="select-label required-label">Bed No</label>
                                    <Select
                                        {...field}
                                        options={selectedBedOption ? [selectedBedOption] : []}
                                        isClearable
                                        isDisabled
                                        placeholder=""
                                        value={selectedBedOption}
                                        onChange={(selectedOption) =>
                                            field.onChange(selectedOption?.value)
                                        }
                                        styles={selectStyles}
                                    />
                                </div>
                            )}
                        />
                        <div className="form-group">
                            <input
                                {...register("roomNo")}
                                placeholder=" "
                                type="text"
                                disabled
                                className="form-input bg-gray-100!"
                            />
                            <label className="form-label required-label">Room No</label>
                        </div>
                        <Controller
                            name="stayType"
                            control={control}
                            defaultValue={null}
                            render={({ field }) => (
                                <div
                                    className={`select-group ${field.value != null ? "has-value" : ""
                                        }`}
                                >
                                    <label className="select-label required-label">
                                        Stay Type
                                    </label>

                                    <Select
                                        {...field}
                                        options={isStayTypeOptions}
                                        isClearable
                                        isDisabled={field.value === "P. Booked"}
                                        placeholder=""
                                        value={isStayTypeOptions.find(
                                            (option) => option.value === field.value,
                                        )}
                                        onChange={(selectedOption) =>
                                            field.onChange(selectedOption?.value)
                                        }
                                        styles={selectStyles}
                                    />
                                </div>
                            )}
                        />
                        <div className="form-group">
                            <input
                                {...register("parkingCharges")}
                                placeholder=" "
                                // disabled
                                type="text"
                                className="form-input"
                            />
                            <label className="form-label required-label">
                                Parking Charges{" "}
                            </label>
                        </div>
                        <div className="form-group">
                            <input
                                {...register("processingFees")}
                                placeholder=" "
                                disabled
                                type="text"
                                className="form-input bg-gray-100!"
                            />
                            <label className="form-label required-label">
                                Processing Fees
                            </label>
                        </div>
                        <div className="form-group">
                            <input
                                {...register("fullName")}
                                placeholder=" "
                                type="text"
                                className="form-input"
                            />
                            <label className="form-label required-label">Client Name </label>
                        </div>
                        <div className="form-group">
                            <input
                                {...register("whatsappNo")}
                                placeholder=" "
                                type="text"
                                className="form-input"
                            />
                            <label className="form-label required-label">Whatapp No </label>
                        </div>
                        <div className="form-group">
                            <input
                                {...register("callingNo")}
                                placeholder=" "
                                type="text"
                                className="form-input"
                            />
                            <label className="form-label required-label">Calling No</label>
                        </div>
                        <div className="form-group">
                            <input
                                {...register("emailId")}
                                placeholder=" "
                                type="email"
                                className="form-input"
                            />
                            <label className="form-label required-label">Email Id </label>
                        </div>
                        {/* <div className="form-group">
                            <input
                                {...register("comment")}
                                placeholder=" "
                                type="text"
                                className="form-input"
                            />
                            <label className="form-label">Comment</label>
                        </div> */}
                        <Controller
                            name="isBookingCancelled"
                            control={control}
                            defaultValue={null}
                            render={({ field }) => (
                                <div
                                    className={`select-group ${field.value != null ? "has-value" : ""
                                        }`}
                                >
                                    <label className="select-label required-label">
                                        Booking Cancelled
                                    </label>

                                    <Select
                                        {...field}
                                        options={isBookingCancelledOptions}
                                        isClearable
                                        isDisabled={!canCancelBooking}
                                        placeholder=""
                                        value={
                                            isBookingCancelledOptions.find(
                                                (option) => option.value === field.value,
                                            ) || null
                                        }
                                        onChange={(selectedOption) =>
                                            field.onChange(selectedOption?.value ?? null)
                                        }
                                        styles={selectStyles}
                                    />

                                </div>
                            )}
                        />
                        <Controller
                            name="clientDoj"
                            control={control}
                            render={({ field }) => (
                                <div
                                    className={`datepicker-group ${field.value ? "has-value" : ""
                                        }`}
                                >
                                    <label className="datepicker-label required-label">
                                        Client Doj
                                    </label>
                                    <DatePicker
                                        isClearable
                                        selected={field.value}
                                        onChange={(date) => field.onChange(date)}
                                        dateFormat="dd MMM yyyy"
                                        className="custom-datepicker"
                                    />
                                </div>
                            )}
                        />
                        <Controller
                            name="ebDoj"
                            control={control}
                            render={({ field }) => (
                                <div
                                    className={`datepicker-group ${field.value ? "has-value" : ""
                                        }`}
                                >
                                    <label className="datepicker-label required-label">
                                        EB Doj
                                    </label>
                                    <DatePicker
                                        isClearable
                                        selected={field.value}
                                        onChange={(date) => field.onChange(date)}
                                        dateFormat="dd MMM yyyy"
                                        className="custom-datepicker"
                                    />
                                </div>
                            )}
                        />
                          <div className="form-group">
                            <input
                                {...register("rentDate")}
                                placeholder=" "
                                // disabled
                                type="text"
                                className="form-input"
                            />
                            <label className="form-label required-label">
                               Rent Date{" "}
                            </label>
                            {!canCancelBooking && (
                                        <small className="col-span-4 text-end text-red-500">
                                            Booking can only be cancelled when Client DOJ is today or in the future.
                                        </small>
                                    )}
                        </div>
                        {/* <div className="form-group">
                            <input
                                {...register("monthlyRent")}
                                placeholder=" "
                                className="form-input"
                            />
                            <label className="form-label required-label">Monthly Rent</label>
                        </div>{" "}
                        <div className="form-group">
                            <input
                                {...register("depositAmount")}
                                placeholder=" "
                                className="form-input"
                            />
                            <label className="form-label required-label">Deposit</label>
                        </div> */}
                             
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex justify-between">
                        <h2 className="text-xl font-semibold mb-4">Notice Details</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                        <Controller
                            name="noticeStartDate"
                            control={control}
                            render={({ field }) => (
                                <div
                                    className={`datepicker-group ${field.value ? "has-value" : ""
                                        }`}
                                >
                                    <label className="datepicker-label required-label">
                                        Notice Start Date
                                    </label>

                                    <DatePicker
                                        isClearable
                                        selected={field.value}
                                        onChange={(date) => {
                                            field.onChange(date);

                                            if (!date) {
                                                setValue("noticeLastDate", null, {
                                                    shouldDirty: true,
                                                });

                                                setValue("clientVacatingDate", null, {
                                                    shouldDirty: true,
                                                });

                                                return;
                                            }

                                            const noticeEndDate = new Date(date);

                                            // 30-day month rule:
                                            // 31st ko count nahi karna hai
                                            let days = 29;

                                            while (days > 0) {
                                                noticeEndDate.setDate(noticeEndDate.getDate() + 1);

                                                if (noticeEndDate.getDate() !== 31) {
                                                    days--;
                                                }
                                            }

                                            setValue("noticeLastDate", noticeEndDate, {
                                                shouldValidate: true,
                                                shouldDirty: true,
                                            });

                                            setValue("clientVacatingDate", noticeEndDate, {
                                                shouldValidate: true,
                                                shouldDirty: true,
                                            });
                                        }}
                                        filterDate={(date) => date.getDate() !== 31}
                                        dateFormat="dd MMM yyyy"
                                        className="custom-datepicker"
                                    />
                                </div>
                            )}
                        />
                        <Controller
                            name="noticeLastDate"
                            control={control}
                            render={({ field }) => (
                                <div
                                    className={`datepicker-group ${field.value ? "has-value" : ""
                                        }`}
                                >
                                    <label className="datepicker-label required-label">
                                        Notice Last Date
                                    </label>
                                    <DatePicker
                                        isClearable
                                        selected={field.value}
                                        onChange={(date) => field.onChange(date)}
                                        dateFormat="dd MMM yyyy"
                                        className="custom-datepicker"
                                    />
                                </div>
                            )}
                        />
                        <Controller
                            name="clientVacatingDate"
                            control={control}
                            render={({ field }) => (
                                <div
                                    className={`datepicker-group ${field.value ? "has-value" : ""
                                        }`}
                                >
                                    <label className="datepicker-label required-label">
                                        Client Vacating Date
                                    </label>
                                    <DatePicker
                                        isClearable
                                        selected={field.value}
                                        onChange={(date) => field.onChange(date)}
                                        dateFormat="dd MMM yyyy"
                                        className="custom-datepicker"
                                    />
                                </div>
                            )}
                        />
                    </div>
                </div>
                {/* Client Document Details */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-xl font-semibold mb-4">
                        Client Document Details
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                        <div className="form-group">
                            <input
                                type="file"
                                multiple
                                className="form-input"
                                onChange={(e) => {
                                    const files = Array.from(e.target.files);

                                    setPhotoFiles((prev) => {
                                        const updated = [...prev, ...files];

                                        setValue("photo", updated);

                                        return updated;
                                    });
                                    e.target.value = "";
                                }}
                            />
                            <label className="form-label required-label">Photo</label>
                            <FilePreview
                                files={photoFiles}
                                existingFiles={existingPhoto}
                                onRemoveExisting={(index) => {
                                    setExistingPhoto((prev) =>
                                        prev.filter((_, i) => i !== index),
                                    );
                                }}
                                onRemoveNew={(index) => removeFile("photo", index)}
                            />
                        </div>
                        <div className="form-group">
                            <input
                                type="file"
                                multiple
                                className="form-input"
                                onChange={(e) => {
                                    const files = Array.from(e.target.files);

                                    setAadhaarFiles((prev) => {
                                        const updated = [...prev, ...files];

                                        setValue("aadhaarCard", updated);

                                        return updated;
                                    });

                                    e.target.value = "";
                                }}
                            />
                            <label className="form-label required-label">
                                Aadhaar Card / Pan Card{" "}
                            </label>
                            <FilePreview
                                files={aadhaarFiles}
                                existingFiles={existingAadhaar}
                                onRemoveExisting={(index) => {
                                    setExistingAadhaar((prev) =>
                                        prev.filter((_, i) => i !== index),
                                    );
                                }}
                                onRemoveNew={(index) => removeFile("aadhaarCard", index)}
                            />
                        </div>
                        <div className="form-group">
                            <input
                                type="file"
                                multiple
                                className="form-input"
                                onChange={(e) => {
                                    const files = Array.from(e.target.files);

                                    setCompanyFiles((prev) => {
                                        const updated = [...prev, ...files];

                                        setValue("collegeIdentification", updated);

                                        return updated;
                                    });

                                    e.target.value = "";
                                }}
                            />
                            <label className="form-label required-label">
                                College Id / Company Id
                            </label>
                            <FilePreview
                                files={companyFiles}
                                existingFiles={existingCompanyFiles}
                                onRemoveExisting={(index) => {
                                    setExistingCompanyFiles((prev) =>
                                        prev.filter((_, i) => i !== index),
                                    );
                                }}
                                onRemoveNew={(index) =>
                                    removeFile("collegeIdentification", index)
                                }
                            />
                        </div>

                        <Controller
                            name="agreementStartDate"
                            control={control}
                            render={({ field }) => (
                                <div
                                    className={`datepicker-group ${field.value ? "has-value" : ""
                                        }`}
                                >
                                    <label className="datepicker-label required-label">
                                        Agreement Start Date
                                    </label>
                                    <DatePicker
                                        isClearable
                                        selected={field.value}
                                        onChange={(date) => field.onChange(date)}
                                        dateFormat="dd MMM yyyy"
                                        className="custom-datepicker"
                                    />
                                </div>
                            )}
                        />{" "}

                        <Controller
                            name="agreementLastDate"
                            control={control}
                            render={({ field }) => (
                                <div
                                    className={`datepicker-group ${field.value ? "has-value" : ""
                                        }`}
                                >
                                    <label className="datepicker-label required-label">
                                        Agreement Last Date
                                    </label>
                                    <DatePicker
                                        isClearable
                                        selected={field.value}
                                        onChange={(date) => field.onChange(date)}
                                        dateFormat="dd MMM yyyy"
                                        className="custom-datepicker"
                                    />
                                </div>
                            )}
                        />

                        <div className="form-group">
                            <input
                                type="file"
                                multiple
                                className="form-input"
                                onChange={(e) => {
                                    const files = Array.from(e.target.files);

                                    setAgreementFiles((prev) => {
                                        const updated = [...prev, ...files];

                                        setValue("clientRentalAgreement", updated);

                                        return updated;
                                    });

                                    e.target.value = "";
                                }}
                            />
                            <label className="form-label required-label">
                                Client Rental Agreement
                            </label>
                            <FilePreview
                                files={agreementFiles}
                                existingFiles={existingAgreementFiles}
                                onRemoveExisting={(index) => {
                                    setExistingAgreementFiles((prev) =>
                                        prev.filter((_, i) => i !== index),
                                    );
                                }}
                                onRemoveNew={(index) =>
                                    removeFile("clientRentalAgreement", index)
                                }
                            />
                        </div>

                        <div className="form-group">
                            <input
                                type="file"
                                multiple
                                className="form-input"
                                onChange={(e) => {
                                    const files = Array.from(e.target.files);

                                    setNocFiles((prev) => {
                                        const updated = [...prev, ...files];

                                        setValue("clientPoliceNOC", updated);

                                        return updated;
                                    });

                                    e.target.value = "";
                                }}
                            />
                            <label className="form-label required-label">
                                Client Police NOC
                            </label>
                            <FilePreview
                                files={nocFiles}
                                existingFiles={existingNocFiles}
                                onRemoveExisting={(index) => {
                                    setExistingNocFiles((prev) =>
                                        prev.filter((_, i) => i !== index),
                                    );
                                }}
                                onRemoveNew={(index) => removeFile("clientPoliceNOC", index)}
                            />
                        </div>
                        <Controller
                            name="clientDocsStatus"
                            control={control}
                            defaultValue={["Pending"]}
                            render={({ field }) => {
                                const selectedValues = Array.isArray(field.value)
                                    ? field.value
                                    : [];

                                const selectedOptions = clientDocsStatusOptions.filter(
                                    (option) => selectedValues.includes(option.value),
                                );

                                return (
                                    <div
                                        className={`select-group ${selectedValues.length ? "has-value" : ""
                                            }`}
                                    >
                                        <label className="select-label required-label">
                                            Client Docs Status
                                        </label>

                                        <Select
                                            options={clientDocsStatusOptions}
                                            isMulti
                                            placeholder=""
                                            value={selectedOptions}
                                            onChange={(selectedOptions) => {
                                                const values =
                                                    selectedOptions?.map((option) => option.value) || [];

                                                field.onChange(values);
                                            }}
                                            styles={selectStyles}
                                            isDisabled={isViewMode}
                                            closeMenuOnSelect={false}
                                        />
                                    </div>
                                );
                            }}
                        />
                        <Controller
                            name="parentDocsStatus"
                            control={control}
                            defaultValue="Pending"
                            render={({ field }) => (
                                <div
                                    className={`select-group ${field.value ? "has-value" : ""}`}
                                >
                                    <label className="select-label required-label">
                                        Parent Docs Status
                                    </label>

                                    <Select
                                        {...field}
                                        options={parentDocsStatusOptions}
                                        isClearable
                                        placeholder=""
                                        value={
                                            parentDocsStatusOptions.find(
                                                (option) => option.value === field.value,
                                            ) || null
                                        }
                                        onChange={(selectedOption) =>
                                            field.onChange(selectedOption?.value || "")
                                        }
                                        styles={selectStyles}
                                        isDisabled={isViewMode}
                                    />
                                </div>
                            )}
                        />
                    </div>
                </div>

                {/* ====================== WORK LOG ====================== */}

                {clientId && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Add WorkLog */}
                        <div className="form-group">
                            <textarea
                                rows={5}
                                {...register("newWorkLog")}
                                className="form-input"
                                placeholder=""
                            />

                            <label className="form-label">Add WorkLog</label>
                        </div>

                        {/* WorkLog History */}
                        <div className="border rounded-lg bg-gray-50 py-2 px-4 h-44 flex flex-col">
                            <h3 className="font-semibold text-lg mb-1">Work Log History</h3>

                            <div className="flex-1 overflow-y-auto">
                                {singleClientData?.data?.worklogs?.length > 0 ? (
                                    singleClientData.data.worklogs
                                        .slice()
                                        .reverse()
                                        .map((log) => (
                                            <div
                                                key={log._id}
                                                className="border-b py-3 last:border-b-0"
                                            >
                                                <small className="text-gray-500">
                                                    {log.createdBy || "System"} •{" "}
                                                    {formatDateAndTime(log.createdAt)}
                                                </small>

                                                <p className="whitespace-pre-line text-sm">
                                                    {log.message}
                                                </p>
                                            </div>
                                        ))
                                ) : (
                                    <p className="text-gray-400 text-center mt-10">
                                        No Work Logs Available
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </form>
        </div>
    );
};

export default ClientCreateEdit;
