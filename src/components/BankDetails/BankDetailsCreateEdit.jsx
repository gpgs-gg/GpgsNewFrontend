import React, { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "../../api/ApiClient";

const initialForm = {
  key: "PRIMARY",
  accountHolderName: "",
  bankName: "",
  accountNumber: "",
  ifscCode: "",
  branchName: "",
  upiId: "",
  location: "",
};

const BankDetailsCreateEdit = ({ editingData, onSuccess, onCancel }) => {
  const [form, setForm] = useState(initialForm);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [alert, setAlert] = useState(null);
  useEffect(() => {
    if (editingData) {
      setForm({
        key: editingData.key || "PRIMARY",
        accountHolderName: editingData.accountHolderName || "",
        bankName: editingData.bankName || "",
        accountNumber: editingData.accountNumber || "",
        ifscCode: editingData.ifscCode || "",
        branchName: editingData.branchName || "",
        upiId: editingData.upiId || "",
        location: editingData.location || "",
      });
    } else {
      setForm(initialForm);
    }

    setOtp("");
    setOtpSent(false);
    setAlert(null);
  }, [editingData]);

  // Send OTP API
  const sendOtpMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post("/bank/send-bank-otp");
      return response.data;
    },
    onSuccess: (data) => {
      setOtpSent(true);
      setOtp("");
      setAlert({
        type: "success",
        message: data.message || "OTP sent successfully",
      });
    },
    onError: (error) => {
      setAlert({
        type: "error",
        message: error.response?.data?.message || "Failed to send OTP",
      });
    },
  });

  // Create / Update API
  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const url = editingData
        ? "/bank/update-bank-details"
        : "/bank/create-bank-details";

      const response = editingData
        ? await apiClient.put(url, payload)
        : await apiClient.post(url, payload);

      return response.data;
    },
    onSuccess: (data) => {
      onSuccess(data.message || "Bank details saved successfully");
    },
    onError: (error) => {
      setAlert({
        type: "error",
        message: error.response?.data?.message || "Failed to save bank details",
      });
    },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: name === "ifscCode" ? value.toUpperCase() : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    setAlert(null);

    if (!otpSent) {
      setAlert({
        type: "error",
        message: "Please send OTP first",
      });
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setAlert({
        type: "error",
        message: "Please enter valid 6 digit OTP",
      });
      return;
    }

    saveMutation.mutate({
      ...form,
      otp,
    });
  };

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500";

  const fields = [
    {
      name: "accountHolderName",
      label: "Account Holder Name",
      placeholder: "Enter account holder name",
      required: true,
    },
    {
      name: "bankName",
      label: "Bank Name",
      placeholder: "Enter bank name",
      required: true,
    },
    {
      name: "accountNumber",
      label: "Account Number",
      placeholder: "Enter account number",
      required: true,
    },
    {
      name: "ifscCode",
      label: "IFSC Code",
      placeholder: "Enter IFSC code",
      required: true,
    },
    {
      name: "branchName",
      label: "Branch Name",
      placeholder: "Enter branch name",
      required: true,
    },

    {
      name: "upiId",
      label: "UPI ID",
      placeholder: "Enter UPI ID",
    },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 md:p-6 space-y-5"
    >
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">
            {editingData ? "Update Bank Details" : "Add Bank Details"}
          </h3>

          <p className="text-sm text-gray-500">
            Verify through OTP before saving.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-red-600 hover:underline"
        >
          Cancel
        </button>
      </div>

      {alert && (
        <div
          className={`p-3 rounded-lg text-sm ${alert.type === "success"
            ? "bg-green-50 text-green-700"
            : "bg-red-50 text-red-700"
            }`}
        >
          {alert.message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Account Type *
          </label>

          <select
            name="key"
            value={form.key}
            onChange={handleChange}
            disabled={!!editingData}
            className={inputClass}
          >
            <option value="PRIMARY">Primary</option>
            <option value="SECONDARY">Secondary</option>
            <option value="TERTIARY">Tertiary</option>
            <option value="FOURTH">Fourth</option>
            <option value="FIFTH">Fifth</option>
           <option value="SIXTH">Sixth</option>
          </select>
        </div>

        {fields.map((field) => (
          <div key={field.name}>
            <label className="block text-sm font-medium mb-1">
              {field.label} {field.required && "*"}
            </label>

            <input
              type="text"
              name={field.name}
              value={form[field.name]}
              onChange={handleChange}
              placeholder={field.placeholder}
              required={!!field.required}
              maxLength={field.name === "ifscCode" ? 11 : undefined}
              className={inputClass}
            />
          </div>
        ))}
        <div>
          <label className="block text-sm font-medium mb-1">
            Location *
          </label>

          <select
            name="location"
            value={form.location}
            onChange={handleChange}
            required
            className={inputClass}
          >
            <option value="">Select Location</option>
            <option value="Nerul East">Nerul East</option>
            <option value="Nerul West">Nerul West</option>
            <option value="CBD Belapur">CBD Belapur</option>
            <option value="Koper Khairane">Kopar Khairane</option>
            <option value="Ghansoli">Ghansoli</option>
          </select>   
        </div>
      </div>

      {/* OTP Section */}
      <div className="border border-gray-200 rounded-xl p-4 bg-gray-50 space-y-3">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h4 className="font-semibold text-gray-800">OTP Verification</h4>

            <p className="text-xs text-gray-500">
              OTP will be sent to registered admin email.
            </p>
          </div>

          <button
            type="button"
            onClick={() => sendOtpMutation.mutate()}
            disabled={sendOtpMutation.isPending}
            className="theme-btn"
          >
            {sendOtpMutation.isPending
              ? "Sending..."
              : otpSent
                ? "Resend OTP"
                : "Send OTP"}
          </button>
        </div>

        {otpSent && (
          <div className="max-w-xs">
            <label className="block text-sm font-medium mb-1">
              Enter 6 Digit OTP
            </label>

            <input
              type="text"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              maxLength={6}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Enter OTP"
              className={inputClass}
            />

            <p className="text-xs text-gray-500 mt-1">
              OTP valid for 10 minutes.
            </p>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 border rounded-lg hover:bg-gray-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saveMutation.isPending || !otpSent}
          className="px-6 py-2.5 bg-slate-600 hover:bg-slate-700 text-white rounded-lg disabled:opacity-50"
        >
          {saveMutation.isPending
            ? "Saving..."
            : editingData
              ? "Update Bank Details"
              : "Save Bank Details"}
        </button>
      </div>
    </form>
  );
};

export default BankDetailsCreateEdit;
