import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../../api/ApiClient";

const getPropertiesData = async ({
  page = 1,
  limit = 10,
  search,
  filters = {},
}) => {
  const params = {
    page,
    limit,
  };
  if (search?.trim()) {
    params.search = search.trim();
  }
  if (filters.propertyId) {
    params.propertyId = filters.propertyId;
  }
  if (filters.propertyLocation) {
    params.propertyLocation = filters.propertyLocation;
  }
  if (filters.bedCount) {
    params.bedCount = filters.bedCount;
  }
  if (filters.status) {
    params.status = filters.status;
  }
  const response = await apiClient.get("/properties", {
    params,
  });

  return response.data;
};

export const usePropertiesData = ({
  page = 1,
  limit = 10,
  search = "",
  filters = {},
  enabled = true,
}) => {
  return useQuery({
    queryKey: [
      "properties-data",
      page,
      limit,
      search,
      filters.propertyId,
      filters.propertyLocation,
      filters.bedCount,
      filters.status,
    ],
    queryFn: () =>
      getPropertiesData({
        page,
        limit,
        search,
        filters,
      }),
    enabled,
    keepPreviousData: true,
  });
};

// ✅
const createPropertyData = async (data) => {
  const response = await apiClient.post("/properties", data);
  return response.data;
};
export const usecreatePropertyData = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPropertyData,
    onSuccess: () => {
      // 🔄 Refetch ticket sheet after update
      queryClient.invalidateQueries(["properties-data"]);
    },
  });
};

const getSinglePropertiesData = async (id) => {
  const response = await apiClient.get(`/properties/${id}`);
  return response.data;
};

export const useSinglePropertiesData = (id) => {
  return useQuery({
    queryKey: ["property", id],
    queryFn: () => getSinglePropertiesData(id),
    enabled: !!id,
  });
};

// ✅ Update property Sheet
const updatePropertiesData = async ({ id, data }) => {
  const response = await apiClient.put(`/properties/${id}`, data);
  return response.data;
};

export const useUpdatePropertiesData = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updatePropertiesData,

    onSuccess: (_, variables) => {
      // Refresh property list
      queryClient.invalidateQueries({
        queryKey: ["properties-data"],
      });

      // Refresh single property
      queryClient.invalidateQueries({
        queryKey: ["property", variables.id],
      });
    },
  });
};

export const getPropertyDropdown = async ({
  page = 1,
  limit = 10,
  search = "",
}) => {
  const response = await apiClient.get("/properties/dropdown", {
    params: {
      page,
      limit,
      search,
    },
  });

  return response.data;
};
export const usePropertyDropdown = ({
  page = 1,
  limit = 10,
  search = "",
  enabled = true,
}) => {
  return useQuery({
    queryKey: ["property-dropdown", page, limit, search],
    queryFn: () =>
      getPropertyDropdown({
        page,
        limit,
        search,
      }),
    enabled,
    keepPreviousData: true,
  });
};

// ====================== DELETE SINGLE PROPERTY ======================
const deletePropertyData = async (id) => {
  const response = await apiClient.delete(`/properties/${id}`);
  return response.data;
};

export const useDeletePropertyData = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePropertyData,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["properties-data"],
      });
    },
  });
};

// ====================== DELETE MULTIPLE PROPERTIES ======================
const deleteMultiplePropertiesData = async (ids) => {
  const response = await apiClient.delete("/properties", {
    data: { ids },
  });

  return response.data;
};

export const useDeleteMultiplePropertiesData = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteMultiplePropertiesData,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["properties-data"],
      });
    },
  });
};

// Create property sequence in bulk
const createPropertySequenceData = async (data) => {
  const response = await apiClient.post("/property-sequence/bulk", data);
  return response.data;
};
export const useCreatePropertySequenceData = () => {
  return useMutation({
    mutationFn: createPropertySequenceData,
  });
};

// Get all property sequences
const getPropertySequencesData = async () => {
  const response = await apiClient.get("/property-sequence");
  return response.data;
};

export const usePropertySequencesData = (enabled = true) => {
  return useQuery({
    queryKey: ["property-sequences"],
    queryFn: getPropertySequencesData,
    enabled,
  });
};






// ====================== GET ALL PROPERTY EXPENSES ======================
const getPropertyExpensesData = async ({
  page = 1,
  limit = 10,
  search = "",
  filters = {},
}) => {
  const params = { page, limit };

  if (search?.trim()) {
    params.search = search.trim();
  }

  if (filters.propertyId) {
    params.propertyId = filters.propertyId;
  }

  if (filters.propertyLocation) {
    params.propertyLocation = filters.propertyLocation;
  }

  if (filters.category) {
    params.category = filters.category;
  }

  if (filters.paymentMode) {
    params.paymentMode = filters.paymentMode;
  }

  if (filters.fromDate) {
    params.fromDate = filters.fromDate;
  }

  if (filters.toDate) {
    params.toDate = filters.toDate;
  }

  const response = await apiClient.get("/property-expenses", {
    params,
  });

  return response.data;
};

export const usePropertyExpensesData = ({
  page = 1,
  limit = 10,
  search = "",
  filters = {},
  enabled = true,
}) => {
  return useQuery({
    queryKey: [
      "property-expenses",
      page,
      limit,
      search,
      filters.propertyId,
      filters.propertyLocation,
      filters.category,
      filters.paymentMode,
      filters.fromDate,
      filters.toDate,
    ],
    queryFn: () =>
      getPropertyExpensesData({
        page,
        limit,
        search,
        filters,
      }),
    enabled,
    keepPreviousData: true,
  });
};

// ====================== GET SINGLE EXPENSE BY ID ======================
const getSinglePropertyExpenseData = async (id) => {
  const response = await apiClient.get(`/property-expenses/${id}`);
  return response.data;
};

export const useSinglePropertyExpenseData = (id) => {
  return useQuery({
    queryKey: ["property-expense", id],
    queryFn: () => getSinglePropertyExpenseData(id),
    enabled: !!id,
  });
};

// ====================== GET EXPENSES BY PROPERTY ID ======================
const getExpensesByPropertyIdData = async ({
  propertyId,
  page = 1,
  limit = 10,
  search = "",
  filters = {},
}) => {
  const params = { page, limit };

  if (search?.trim()) {
    params.search = search.trim();
  }

  if (filters.category) {
    params.category = filters.category;
  }

  if (filters.paymentMode) {
    params.paymentMode = filters.paymentMode;
  }

  if (filters.fromDate) {
    params.fromDate = filters.fromDate;
  }

  if (filters.toDate) {
    params.toDate = filters.toDate;
  }

  const response = await apiClient.get(
    `/property-expenses/property/${propertyId}`,
    { params }
  );

  return response.data;
};

export const useExpensesByPropertyId = ({
  propertyId,
  page = 1,
  limit = 10,
  search = "",
  filters = {},
  enabled = true,
}) => {
  return useQuery({
    queryKey: [
      "property-expenses-by-property",
      propertyId,
      page,
      limit,
      search,
      filters.category,
      filters.paymentMode,
      filters.fromDate,
      filters.toDate,
    ],
    queryFn: () =>
      getExpensesByPropertyIdData({
        propertyId,
        page,
        limit,
        search,
        filters,
      }),
    enabled: enabled && !!propertyId,
    keepPreviousData: true,
  });
};

// ====================== GET EXPENSE SUMMARY ======================
const getPropertyExpenseSummaryData = async (filters = {}) => {
  const params = {};

  if (filters.propertyId) {
    params.propertyId = filters.propertyId;
  }

  if (filters.category) {
    params.category = filters.category;
  }

  if (filters.paymentMode) {
    params.paymentMode = filters.paymentMode;
  }

  if (filters.fromDate) {
    params.fromDate = filters.fromDate;
  }

  if (filters.toDate) {
    params.toDate = filters.toDate;
  }

  const response = await apiClient.get("/property-expenses/summary", {
    params,
  });

  return response.data;
};

export const usePropertyExpenseSummary = ({
  filters = {},
  enabled = true,
} = {}) => {
  return useQuery({
    queryKey: [
      "property-expense-summary",
      filters.propertyId,
      filters.category,
      filters.paymentMode,
      filters.fromDate,
      filters.toDate,
    ],
    queryFn: () => getPropertyExpenseSummaryData(filters),
    enabled,
  });
};

// ====================== CREATE EXPENSE ======================
const createPropertyExpenseData = async (data) => {
  const response = await apiClient.post("/property-expenses", data);
  return response.data;
};

export const useCreatePropertyExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPropertyExpenseData,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["property-expenses"],
      });

      queryClient.invalidateQueries({
        queryKey: ["property-expenses-by-property"],
      });

      queryClient.invalidateQueries({
        queryKey: ["property-expense-summary"],
      });
    },
  });
};

// ====================== UPDATE EXPENSE ======================
const updatePropertyExpenseData = async ({ id, data }) => {
  const response = await apiClient.put(`/property-expenses/${id}`, data);
  return response.data;
};

export const useUpdatePropertyExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updatePropertyExpenseData,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["property-expenses"],
      });

      queryClient.invalidateQueries({
        queryKey: ["property-expenses-by-property"],
      });

      queryClient.invalidateQueries({
        queryKey: ["property-expense-summary"],
      });

      queryClient.invalidateQueries({
        queryKey: ["property-expense", variables.id],
      });
    },
  });
};

// ====================== DELETE SINGLE EXPENSE ======================
const deletePropertyExpenseData = async (id) => {
  const response = await apiClient.delete(`/property-expenses/${id}`);
  return response.data;
};

export const useDeletePropertyExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePropertyExpenseData,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["property-expenses"],
      });

      queryClient.invalidateQueries({
        queryKey: ["property-expenses-by-property"],
      });

      queryClient.invalidateQueries({
        queryKey: ["property-expense-summary"],
      });
    },
  });
};


export const usePropertyAgreementDashboardStats = () => {
  return useQuery({
    queryKey: ["property-agreement-dashboard-stats"],
    queryFn: async () => {
      const response = await apiClient.get(
        "/properties/property-agreement-dashboard-stats",
      );
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
};


export const exportActivePropertiesWithoutAgreement = async () => {
  const response = await apiClient.get(
    "/properties/export/active-without-agreement",
    { responseType: "blob" }
  );

  const url = window.URL.createObjectURL(
    new Blob([response.data], {
      type: "text/csv;charset=utf-8;",
    })
  );

  const link = document.createElement("a");
  link.href = url;
  link.download = "GPGS_Active_Properties_Without_Agreement.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};