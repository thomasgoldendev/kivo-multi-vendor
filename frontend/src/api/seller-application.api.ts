import { api } from "@/lib/axios";

export type SellerApplicationStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "MORE_INFO_REQUESTED";

export interface SellerApplication {
  id: number;
  status: SellerApplicationStatus;
  fullName: string;
  phoneNumber: string;
  homeAddress: string;
  businessDescription: string;
  websiteUrl?: string | null;
  idDocumentUrl: string;
  businessLicenseUrl?: string | null;
  adminNote?: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; name: string; email: string };
}

export interface PaginatedApplications {
  data: SellerApplication[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export const sellerApplicationApi = {
  /**
   * Submit a new seller application (multipart/form-data)
   */
  apply: (
    data: {
      fullName: string;
      phoneNumber: string;
      homeAddress: string;
      businessDescription: string;
      websiteUrl?: string;
    },
    idDocument: File,
    businessLicense?: File,
  ) => {
    const form = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      if (val !== undefined && val !== "") form.append(key, val);
    });
    form.append("idDocument", idDocument);
    if (businessLicense) form.append("businessLicense", businessLicense);
    return api
      .post<SellerApplication>("/seller-application", form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  getMy: () =>
    api
      .get<SellerApplication | null>("/seller-application/my")
      .then((r) => r.data),

  getAll: (page = 1, limit = 20, status?: SellerApplicationStatus, search?: string) =>
    api
      .get<PaginatedApplications>("/seller-application", {
        params: {
          page,
          limit,
          ...(status ? { status } : {}),
          ...(search ? { search } : {}),
        },
      })
      .then((r) => r.data),

  updateStatus: (
    id: number,
    status: SellerApplicationStatus,
    adminNote?: string,
  ) =>
    api
      .patch<SellerApplication>(`/seller-application/${id}/status`, {
        status,
        adminNote,
      })
      .then((r) => r.data),
};
