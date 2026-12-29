import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../../api/ApiClient";

const getClients = async ({ page, limit, search, filters }) => {
  const params = {
    page,
    limit,
  };

  if (search?.trim()) {
    params.search = search.trim();
  }

  Object.entries(filters || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params[key] = value;
    }
  });

  const response = await apiClient.get("/clients", {
    params,
  });

  return response.data;
};

export const useClients = (
  { page, limit, search, filters },
  enabled = true,
) => {
  return useQuery({
    queryKey: ["get-clients-data", page, limit, search, filters],
    queryFn: () =>
      getClients({
        page,
        limit,
        search,
        filters,
      }),
    keepPreviousData: true,
    enabled,
  });
};

const createClientData = async (data) => {
  const response = await apiClient.post("/clients", data);
  return response.data;
};
export const useCreateClientData = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createClientData,
    onSuccess: () => {
      // 🔄 Refetch ticket sheet after update
      queryClient.invalidateQueries(["create-client-data"]);
    },
  });
};



// ✅ Update property Sheet
const updateClientData = async ({ clientId, data }) => {
  const response = await apiClient.put(`/clients/${clientId}`, data);
  return response.data;
};
export const useUpdateClientData = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateClientData,
    onSuccess: () => {
      queryClient.invalidateQueries(["update-cleint-data"]);
    },
  });
};


const getSingleClientData = async (id) => {
  const response = await apiClient.get(`/clients/${id}`);
  return response.data;
};

export const useSingleClientData = (id) => {
  return useQuery({
    queryKey: ["client", id],
    queryFn: () => getSingleClientData(id),
    enabled: !!id,
  });
};



const getPropertiesDropdown= async () => {
  const response = await apiClient.get("/properties/dropdown");
  return response.data;
};

export const usePropertiesDropdown = ( enabled = true ) => {
  return useQuery({
    queryKey: ["properties-dropdown"],
    queryFn: getPropertiesDropdown,
    enabled ,// Only fetch when enabled is true
  });
};

const getBedsData= async () => {
  const response = await apiClient.get("/beds");
  return response.data;
};

export const useBedsData = ( enabled = true ) => {
  return useQuery({
    queryKey: ["beds-data"],
    queryFn: getBedsData,
    enabled ,// Only fetch when enabled is true
  });
};


const TransferBed = async (data) => {
  const response = await apiClient.post("/transfer-bed", data);
  return response.data;
};
export const useTransferBed = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: TransferBed,
    onSuccess: () => {
      // 🔄 Refetch ticket sheet after update
      queryClient.invalidateQueries(["transfer-bed"]);
    },
  });
};


const cancelNewBooking = async (id) => {
  const response = await apiClient.put(`/new-bookings/cancel/${id}`);
  return response.data;
};
export const useCancelNewBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelNewBooking,
    onSuccess: () => {
      // 🔄 Refetch ticket sheet after update
      queryClient.invalidateQueries(["Create-New-Booking"]);
    },
  });
};

const createClientFromNewBooking = async (data) => {
  const response = await apiClient.post("/clients/create-from-booking", data);
  return response.data;
};
export const useClientFromNewBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createClientFromNewBooking,
    onSuccess: () => {
      // 🔄 Refetch ticket sheet after update
      queryClient.invalidateQueries(["Create-New-Booking"]);
    },
  });
};


const createVacationDates = async (data) => {
    const response = await apiClient.post("/vacation-history", data);
    return response.data;
};

export const useVacationDates = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createVacationDates,
        onSuccess: () => {
            queryClient.invalidateQueries(["create-client-data"]);
        },
    });
};


const updateVacationDates = async ({ id, data }) => {
    const response = await apiClient.put(
        `/vacation-history/${id}`,
        data
    );

    return response.data;
};

export const useUpdateVacationDates = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateVacationDates,
        onSuccess: () => {
            queryClient.invalidateQueries(["create-client-data"]);
        },
    });
};


const generateSingleClientMonthlyRent = async (clientId) => {
  const response = await apiClient.post(
    `/clients/generate-single-client-monthly-rent/${clientId}`
  );

  return response.data;
};

export const useGenerateSingleClientMonthlyRent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateSingleClientMonthlyRent,

    onSuccess: () => {
      queryClient.invalidateQueries(["client-rent-history"]);
    },
  });
};

const generateMonthlyRentForAllClient = async () => {
  const response = await apiClient.post(
    "/clients/generate-monthly-rent"
  );

  return response.data;
};

export const useGenerateMonthlyRentForAllClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateMonthlyRentForAllClient,

    onSuccess: () => {
      queryClient.invalidateQueries(["client-rent-history"]);
    },
  });
};



const getRentGenerationLogs = async () => {
  const response = await apiClient.get(
    "/rent-generation-logs"
  );

  return response.data;
};

export const useRentGenerationLogs = (
  enabled = true
) => {
  return useQuery({
    queryKey: ["rent-generation-logs"],
    queryFn: getRentGenerationLogs,
    enabled,
  });
};


const enableClientLogin = async (bookingId) => {
  const response = await apiClient.patch(
    `/clients/booking/${bookingId}/enable-login`,
  );

  return response.data;
};

export const useEnableClientLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: enableClientLogin,
    onSuccess: () => {
      // Refresh all clients list queries
      queryClient.invalidateQueries({
        queryKey: ["get-clients-data"],
      });
    },
  });
};

const getClientDocumentDashboardStats = async () => {
  const response = await apiClient.get("/clients/dashboard/document-stats");

  return response.data;
};

export const useClientDocumentDashboardStats = (enabled = true) => {
  return useQuery({
    queryKey: ["client-document-dashboard-stats"],
    queryFn: getClientDocumentDashboardStats,
    enabled,
  });
};

export const exportMissingClientDocuments = async () => {
  const response = await apiClient.get(
    "/clients/export/missing-documents",
    {
      responseType: "blob",
    }
  );

  const blob = new Blob([response.data], {
    type: "text/csv;charset=utf-8;",
  });

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "GPGS_Missing_Client_Documents.csv";

  document.body.appendChild(link);
  link.click();

  link.remove();
  window.URL.revokeObjectURL(url);
};