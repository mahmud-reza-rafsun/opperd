export type ProductItem = {
    id: string;
    productTitle: string;
    description?: string;
    price: string | number;
    currency?: string;
    // backend-e string column: single URL, comma-separated, ba JSON array string
    images?: string | string[] | null;
    thumbnail?: string | null;
    productCondition?: string;
    listingType?: string;
    location?: string;
    deliveryDays?: number;
    tags?: string[];
    categoryId?: string;
    category?: { id: string; name: string } | null;
    seller?: {
        id: string;
        name: string;
        email?: string;
        image?: string | null;
    } | null;
    status?: string;
    quantity?: number;
    likeCount?: number;
    viewCount?: number;
    ratingAvg?: number;
    ratingCount?: number;
    sellerId?: string;
    createdAt?: string;
};

export type Product = {
    data: ProductItem;
};

export type ProductDetailsProps = {
    productDetails: Product | null;
};
