import { apiRequest } from "@/services/api";

const CLIENT_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "/api";

const apiBase = CLIENT_API_URL.replace(/\/+$/, "");

const buildUrl = (endpoint) => {
  const path = String(endpoint || "").startsWith("/")
    ? String(endpoint || "")
    : `/${String(endpoint || "")}`;

  return `${apiBase}${path}`;
};

export const getAdminOrderPayment = (
  orderId,
  { signal } = {}
) =>
  apiRequest(
    `/payments/orders/${encodeURIComponent(orderId)}`,
    { signal }
  );

export const uploadAdminBankTransferProof = (
  paymentId,
  {
    file,
    submittedAmount = null,
    submittedBank = "",
    submittedReference = "",
    transferDate = "",
  }
) => {
  const formData = new FormData();

  formData.append("proof_file", file);

  if (submittedAmount !== null && submittedAmount !== undefined && submittedAmount !== "") {
    formData.append("submitted_amount", String(submittedAmount));
  }

  if (submittedBank) {
    formData.append("submitted_bank", submittedBank);
  }

  if (submittedReference) {
    formData.append("submitted_reference", submittedReference);
  }

  if (transferDate) {
    formData.append("transfer_date", transferDate);
  }

  return apiRequest(
    `/payments/${encodeURIComponent(paymentId)}/bank-transfer/proofs`,
    {
      method: "POST",
      body: formData,
    }
  );
};

export const approveAdminBankTransferProof = (
  proofId,
  reviewNotes = ""
) =>
  apiRequest(
    `/payments/admin/bank-transfer-proofs/${encodeURIComponent(proofId)}/approve`,
    {
      method: "PATCH",
      body: reviewNotes
        ? { review_notes: reviewNotes }
        : {},
    }
  );

export const rejectAdminBankTransferProof = (
  proofId,
  reason,
  reviewNotes = ""
) =>
  apiRequest(
    `/payments/admin/bank-transfer-proofs/${encodeURIComponent(proofId)}/reject`,
    {
      method: "PATCH",
      body: {
        reason,
        ...(reviewNotes
          ? { review_notes: reviewNotes }
          : {}),
      },
    }
  );

export const getAdminBankTransferProofFile = async (
  proofId
) => {
  const response = await fetch(
    buildUrl(
      `/payments/admin/bank-transfer-proofs/${encodeURIComponent(proofId)}/file`
    ),
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const error = new Error(
      data?.message || "No fue posible abrir el comprobante"
    );
    error.status = response.status;
    error.code = data?.code;
    throw error;
  }

  return response.blob();
};
