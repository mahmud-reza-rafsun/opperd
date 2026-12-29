import { apiFetch } from "./api-client";

export const supportService = {
    adminConversations: () => apiFetch("/support/admin/conversations"),
    adminBlocks: () => apiFetch("/support/admin/blocks"),
};
