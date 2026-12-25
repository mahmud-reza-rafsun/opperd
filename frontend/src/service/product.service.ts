import { env } from "@/lib/env";
import { cookies } from "next/headers";

const BACKEND_URL = env.BACKEND_URL;

export const productService = {
    sellsProducts: async function (payloadData: any) {
        try {
            const cookieStore = await cookies();
            const token = cookieStore.get("accessToken")?.value;

            const res = await fetch(`${BACKEND_URL}/api/v1/products`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token && { Authorization: `Bearer ${token}` }),
                    Cookie: cookieStore.toString(),
                },
                body: JSON.stringify(payloadData),
                cache: "no-store",
            });

            const result = await res.json().catch(() => null);

            if (!res.ok || !result || result.success === false) {
                return {
                    data: null,
                    error: result?.message || result?.error || "Post failed",
                };
            }

            return { data: result?.data ?? result, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    },

    // Cloudinary upload: backend POST /api/v1/media/upload (multipart).
    // File gula server action theke FormData hishebe ashe, auth cookie +
    // bearer token shoho backend-e forward kori. Response theke URL
    // ber kori — shape jemon-i hok (urls/images/data[].url/secure_url).
    uploadMedia: async function (formData: FormData) {
        try {
            const cookieStore = await cookies();
            const token = cookieStore.get("accessToken")?.value;

            const res = await fetch(`${BACKEND_URL}/api/v1/media/upload`, {
                method: "POST",
                headers: {
                    ...(token && { Authorization: `Bearer ${token}` }),
                    Cookie: cookieStore.toString(),
                },
                body: formData,
                cache: "no-store",
            });

            const result = await res.json().catch(() => null);

            if (!res.ok || !result || result.success === false) {
                return {
                    data: null,
                    error:
                        result?.message ||
                        result?.error ||
                        (res.status === 401 || res.status === 403
                            ? "Please log in to upload images."
                            : "Image upload failed. Please try again."),
                    status: res.status,
                };
            }

            const urls = extractUploadUrls(result?.data ?? result);
            if (urls.length === 0) {
                return {
                    data: null,
                    error: "Image upload failed: no image URL returned.",
                    status: res.status,
                };
            }

            return { data: urls, error: null, status: res.status };
        } catch (error: any) {
            return {
                data: null,
                error: error?.message || "Image upload failed. Please try again.",
                status: 0,
            };
        }
    },

    getAllProducts: async function (params?: {
        page?: number;
        limit?: number;
        categoryId?: string;
        // backend list API searchTerm + categoryId + page/limit ekshathe
        // support kore — /products infinite scroll search-eo eki path.
        searchTerm?: string;
        // location set thakle backend kacher product age sajiye dey
        location?: string;
    }) {
        try {
            // Public list: cookie na porle Next data cache kaj kore,
            // homepage/products protibar backend-e jay na.
            const query = new URLSearchParams();
            if (params?.page) query.set("page", String(params.page));
            if (params?.limit) query.set("limit", String(params.limit));
            if (params?.categoryId) query.set("categoryId", params.categoryId);
            if (params?.searchTerm) query.set("searchTerm", params.searchTerm);
            if (params?.location) query.set("location", params.location);
            const qs = query.toString();

            const response = await fetch(
                `${BACKEND_URL}/api/v1/products${qs ? `?${qs}` : ""}`,
                {
                    method: "GET",
                    headers: { "Content-Type": "application/json" },
                    next: { revalidate: 30 },
                }
            );

            const result = await response.json().catch(() => null);
            if (!response.ok || result?.success === false) {
                return {
                    data: null,
                    error: result?.message || "Failed to fetch Products",
                    status: response.status,
                };
            }

            return { data: result, error: null, status: response.status };
        } catch (error: any) {
            return {
                data: null,
                error: error?.message || "Something went wrong",
                status: 0,
            };
        }
    },
    getSingleProducts: async function ({ id }: { id: string }) {
        try {
            const response = await fetch(`${BACKEND_URL}/api/v1/products/${id}`, {
                method: "GET",
                headers: { "Content-Type": "application/json" },
                next: { revalidate: 30 },
            });

            const data = await response.json().catch(() => null);
            if (!response.ok || data?.success === false) {
                return {
                    data: null,
                    error: data?.message || "Failed to fetch single Products",
                    status: response.status,
                };
            }
            // backend data:null dile product nai (not-found)
            if (!data?.data && !data?.id) {
                return { data: null, error: "Product not found", status: 404 };
            }
            return { data, error: null, status: response.status };
        } catch (error: any) {
            return {
                data: null,
                error: error?.message || "Something went wrong",
                status: 0,
            };
        }
    },

    searchProducts: async function ({ searchTerm }: { searchTerm: string }) {
        try {
            const response = await fetch(
                `${BACKEND_URL}/api/v1/products/search?searchTerm=${encodeURIComponent(searchTerm)}`,
                {
                    method: "GET",
                    headers: { "Content-Type": "application/json" },
                    next: { revalidate: 15 },
                }
            );

            if (!response.ok) {
                const errorData = await response.json().catch(() => null);

                return {
                    data: null,
                    error: errorData?.message || "Failed to search Products",
                };
            }

            const data = await response.json();

            return { data, error: null };
        } catch (error) {
            return {
                data: null,
                error: error instanceof Error ? error.message : "Something went wrong",
            };
        }
    },

}

// Upload response-er bivinno shape theke URL list ber kori:
// ["url"], {urls:[]}, {images:[]}, [{url}], [{secure_url}], {url}
function extractUploadUrls(payload: any): string[] {
    const urls: string[] = [];
    const visit = (value: any) => {
        if (!value) return;
        if (typeof value === "string") {
            if (/^https?:\/\//.test(value) && !urls.includes(value)) urls.push(value);
            return;
        }
        if (Array.isArray(value)) {
            value.forEach(visit);
            return;
        }
        if (typeof value === "object") {
            visit(value.secure_url ?? value.secureUrl ?? value.url ?? value.path);
            visit(value.urls);
            visit(value.images);
            visit(value.files);
            visit(value.data);
        }
    };
    visit(payload);
    return urls;
}
