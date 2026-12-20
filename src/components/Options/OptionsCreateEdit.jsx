import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { formatDateAndTime } from "../../utils/dateFormatter";
import { useForm, useFieldArray } from "react-hook-form";
import {
  useCreateMasterData,
  useUpdateMasterData,
  useSingleMasterData,
} from "./services/index";
import { toast } from "react-toastify";
import ConfirmModal from "../common/ConfirmModal";
import { useAuth } from "../../context/authContext";
const defaultValues = {
  categoryKey: "",
  categoryName: "",

  items: [
    {
      label: "",
      value: "",
      code: "",
      displayOrder: 1,
      isDefault: false,
      isActive: true,
    },
  ],

  description: "",
  newWorkLog: "",
};

const OptionsCreateEdit = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [deleteOptionIndex, setDeleteOptionIndex] = useState(null);
  const [showDeleteOptionModal, setShowDeleteOptionModal] = useState(false);
  const editId = id;
  const isEdit = Boolean(id);
  const { user } = useAuth();

  const userName =
    user?.Name || user?.name || user?.fullName || user?.username || "System";
  // ================================
  // React Hook Form
  // ================================
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm({
    defaultValues,
  });
  const { fields, prepend, remove } = useFieldArray({
    control,
    name: "items",
  });
  // ================================
  // Queries
  // ================================
  const { data: singleMaster, isLoading: singleLoading } =
    useSingleMasterData(id);

  const createMutation = useCreateMasterData();

  const updateMutation = useUpdateMasterData();

  // ================================
  // Auto Generate Category Key
  // Example:
  // Sharing Type -> sharingType
  // Payment Mode -> paymentMode
  // ================================
  const categoryName = watch("categoryName");

  useEffect(() => {
    if (!isEdit && categoryName) {
      const key = categoryName
        .trim()
        .split(" ")
        .map((word, index) =>
          index === 0
            ? word.toLowerCase()
            : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
        )
        .join("");

      setValue("categoryKey", key);
    }
  }, [categoryName, isEdit, setValue]);

  // ================================
  // Populate Form in Edit Mode
  // ================================
  useEffect(() => {
    if (isEdit && singleMaster?.data) {
      reset({
        categoryKey: singleMaster.data.categoryKey,
        categoryName: singleMaster.data.categoryName,
        description: singleMaster.data.description,
        newWorkLog: "",
        items: singleMaster.data.items.map((item) => ({
          _id: item._id,
          label: item.label,
          value: item.value,
          code: item.code,
          displayOrder: item.displayOrder,
          isDefault: item.isDefault,
          isActive: item.isActive,
        })),
      });
    }

    if (!isEdit) {
      reset(defaultValues);
    }
  }, [singleMaster, isEdit, reset]);
  const handleDeleteOption = () => {
    if (deleteOptionIndex === null) return;

    remove(deleteOptionIndex);

    setDeleteOptionIndex(null);
    setShowDeleteOptionModal(false);
  };
  // ================================
  // Submit
  // ================================
  const onSubmit = async (formData) => {
    try {
      if (isEdit) {
        const response = await updateMutation.mutateAsync({
          id,
          data: {
            categoryName: formData.categoryName,
            description: formData.description,
            items: formData.items,
            newWorkLog: formData.newWorkLog,
            createdByName: userName,
            updatedByName: userName,
          },
        });

        toast.success(response?.message || "updated successfully.");
      } else {
        const response = await createMutation.mutateAsync({
          categoryKey: formData.categoryKey,
          categoryName: formData.categoryName,
          description: formData.description,
          items: formData.items,
          createdByName: userName,
        });

        toast.success(response?.message || "created successfully.");
      }

      reset(defaultValues);
      navigate("/options");
    } catch (error) {
      toast.dismiss();
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Something went wrong.",
      );
    }
  };

  return (
    <div className="w-full max-w-full mx-auto px-2 sm:px-4 lg:px-6 pb-6">
      {/* ================= Form ================= */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* ================= Header ================= */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">
                {isEdit ? "Update Dynamic Data" : "Create Dynamic Data"}
              </h1>

              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                {isEdit
                  ? "Update existing Dynamic values"
                  : "Create application Dynamic values"}
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => navigate("/options")}
                className="w-full sm:w-auto border border-gray-600 hover:bg-gray-700 hover:text-white px-5 py-2 rounded-lg font-medium"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="w-full sm:w-auto theme-btn text-white px-5 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50"
              >
                {isEdit ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
        {/* details */}
        {/* CATEGORY DETAILS */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="border-b border-gray-200 px-3 sm:px-5 py-4">
            <h2 className="text-lg font-semibold text-gray-800">
              Category Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mt-5">
              {/* Category Name */}
              <div className="form-group w-full min-w-0">
                <input
                  {...register("categoryName", {
                    required: "Category Name is required",
                  })}
                  placeholder=" "
                  className="form-input w-full"
                />
                <label className="form-label">
                  Category Name <span className="text-red-500">*</span>
                </label>
                {errors.categoryName && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.categoryName.message}
                  </p>
                )}
              </div>

              {/* Category Key */}
              <div className="form-group w-full min-w-0">
                <input
                  {...register("categoryKey")}
                  placeholder=" "
                  readOnly={isEdit}
                  className="form-input w-full bg-gray-100"
                />
                <label className="form-label">Category Key</label>
              </div>

              {/* Description */}
              <div className="form-group w-full min-w-0">
                <textarea
                  {...register("description")}
                  placeholder=" "
                  rows={2}
                  className="form-input w-full resize-y"
                />
                <label className="form-label">Description</label>
              </div>
            </div>
          </div>

          {/* OPTIONS */}
          <div className="px-3 sm:px-5 py-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h3 className="font-semibold text-lg text-gray-800">Options</h3>

              <button
                type="button"
                onClick={() =>
                  prepend({
                    label: "",
                    value: "",
                    code: "",
                    displayOrder: fields.length + 1,
                    isDefault: false,
                    isActive: true,
                  })
                }
                className="w-full sm:w-auto px-4 py-2 rounded-lg font-semibold text-sm border border-gray-300 hover:bg-gray-100"
              >
                + Add Option
              </button>
            </div>

            <div className="space-y-3">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] items-end gap-4">
                    {/* Label */}
                    <div className="form-group w-full min-w-0">
                      <input
                        {...register(`items.${index}.label`, {
                          required: "Label is required",
                          onChange: (e) =>
                            setValue(`items.${index}.value`, e.target.value),
                        })}
                        placeholder=" "
                        className="form-input w-full"
                      />
                      <label className="form-label">Label</label>
                      {errors.items?.[index]?.label && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.items[index].label.message}
                        </p>
                      )}
                    </div>

                    {/* Value */}
                    <div className="form-group w-full min-w-0">
                      <input
                        {...register(`items.${index}.value`, {
                          required: "Value is required",
                        })}
                        placeholder=" "
                        className="form-input w-full"
                      />
                      <label className="form-label">Value</label>
                      {errors.items?.[index]?.value && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.items[index].value.message}
                        </p>
                      )}
                    </div>

                    {/* Delete */}
                    <div className="flex justify-end">
                      {fields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteOptionIndex(index);
                            setShowDeleteOptionModal(true);
                          }}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                        >
                          <Trash2 size={16} />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ================= Footer ================= */}

        {/* <div className="flex justify-end gap-3  px-6 py-4">
                    <button
                        type="button"
                        onClick={() => {
                            reset(defaultValues);
                            navigate("/options");
                        }}
                        className="rounded-lg border border-gray-300 px-6 py-2 hover:bg-gray-100"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={
                            createMutation.isPending ||
                            updateMutation.isPending ||
                            singleLoading
                        }
                        className="theme-btn rounded-lg px-6 py-2 text-white disabled:opacity-50"
                    >
                        {createMutation.isPending || updateMutation.isPending
                            ? "Saving..."
                            : isEdit
                                ? "Update"
                                : "Create"}
                    </button>
                </div> */}
      </form>
      {/* ====================== WORK LOG ====================== */}

      {isEdit && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          {/* Add WorkLog */}
          {/* <div className="form-group">
            <textarea
              rows={5}
              {...register("newWorkLog")}
              className="form-input"
            />

            <label className="form-label">Add WorkLog</label>
          </div> */}

          {/* WorkLog History */}
          <div className="border rounded-lg bg-gray-50 py-2 px-4 h-44 flex flex-col">
            <h3 className="font-semibold text-lg mb-1">Work Log History</h3>

            <div className="flex-1 overflow-y-auto">
              {singleMaster?.data?.workLogs?.length > 0 ? (
                singleMaster.data.workLogs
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
      <ConfirmModal
        isOpen={showDeleteOptionModal}
        title="Delete Option"
        message="This option will be permanently removed. Do you want to continue and update the data?"
        onConfirm={handleDeleteOption}
        onCancel={() => {
          setShowDeleteOptionModal(false);
          setDeleteOptionIndex(null);
        }}
      />
    </div>
  );
};

export default OptionsCreateEdit;