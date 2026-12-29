
import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import BankDetailsCreateEdit from "./BankDetailsCreateEdit";
import { apiClient } from "../../api/ApiClient";
import { Eye, EyeOff } from "lucide-react";
const BankDetailsList = () => {
  const queryClient = useQueryClient();
  const [visibleAccounts, setVisibleAccounts] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [editingData, setEditingData] = useState(null);

  const {
    data: bankList = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["bankDetails"],
    queryFn: async () => {
      const response = await apiClient.get(
        "/bank/get-bank-details"
      );

      return response.data.data || [];
    },
  });

  const handleAdd = () => {
    setEditingData(null);
    setShowForm(true);
  };

  const handleEdit = (bank) => {
    setEditingData(bank);
    setShowForm(true);
  };

  const handleSuccess = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["bankDetails"],
    });

    setShowForm(false);
    setEditingData(null);
  };

  const accountLabels = {
    PRIMARY: "Primary",
    SECONDARY: "Secondary",
    TERTIARY: "Tertiary",
    FOURTH: "Fourth",
    FIFTH: "Fifth",
  };

  return (
    <div className="p-4 md:p-6 space-y-5">

      {showForm ? (
        <BankDetailsCreateEdit
          editingData={editingData}
          onSuccess={handleSuccess}
          onCancel={() => {
            setShowForm(false);
            setEditingData(null);
          }}
        />
      ) : (
        <>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                Bank Details
              </h2>
              <p className="text-sm text-gray-500">
                Manage all bank accounts.
              </p>
            </div>
      <div className="flex gap-5 justify-center items-center">
             <button
              onClick={handleAdd}
              className="theme-btn"
            >
              + Add Bank Account
            </button>
            <button
              onClick={() => window.history.back()}
              className="border px-2 py-1 rounded-md"
            >
              Cancel
            </button>
       
      </div>
          </div>

          {isLoading ? (
            <div className="p-8 text-center bg-white rounded-xl border">
              Loading bank details...
            </div>
          ) : isError ? (
            <div className="p-4 bg-red-50 text-red-600 rounded-lg">
              {error?.response?.data?.message ||
                "Failed to fetch bank details"}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

              <div className="p-4 border-b flex justify-between">
                <h3 className="font-semibold">
                  All Bank Accounts
                </h3>

                <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                  {bankList.length} Accounts
                </span>
              </div>

              {bankList.length === 0 ? (
                <div className="p-10 text-center text-gray-500">
                  No bank accounts found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">

                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="p-3">Account Type</th>
                        <th className="p-3">Account Holder</th>
                        <th className="p-3">Bank Name</th>
                        <th className="p-3">Account Number</th>
                        <th className="p-3">IFSC</th>
                        <th className="p-3">Branch</th>
                        <th className="p-3">Location</th>
                        <th className="p-3">UPI ID</th>
                        <th className="p-3">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {bankList.map((bank) => (
                        <tr
                          key={bank._id}
                          className="border-t hover:bg-gray-50"
                        >
                          <td className="p-3">
                            <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded">
                              {accountLabels[bank.key] || bank.key}
                            </span>
                          </td>

                          <td className="p-3">
                            {bank.accountHolderName}
                          </td>

                          <td className="p-3">
                            {bank.bankName}
                          </td>

                          <td className="p-3 font-mono">
                            <div className="flex items-center gap-2">
                              <span>
                                {visibleAccounts[bank._id]
                                  ? bank.accountNumber || "XXXX"
                                  : "XXXXXX" + (bank.accountNumberLast4 || "XXXX")}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setVisibleAccounts((prev) => ({
                                    ...prev,
                                    [bank._id]: !prev[bank._id],
                                  }))
                                }
                                className="text-gray-600 hover:text-blue-600"
                                title="Show/Hide"
                              >
                                {visibleAccounts[bank._id] ? (
                                  <EyeOff size={18} />
                                ) : (
                                  <Eye size={18} />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="p-3">
                            {bank.ifscCode}
                          </td>

                          <td className="p-3">
                            {bank.branchName || "-"}
                          </td>

                          <td className="p-3">
                            {bank.location || "-"}
                          </td>

                          <td className="p-3">
                            {bank.upiId || "-"}
                          </td>

                          <td className="p-3">
                            <button
                              onClick={() => handleEdit(bank)}
                              className="theme-btn"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>
              )}

            </div>
          )}
        </>
      )}

    </div>
  );
};

export default BankDetailsList;
