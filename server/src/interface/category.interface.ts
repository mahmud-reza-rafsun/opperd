export interface ICreateCategory {
    name: string;
    slug: string;
    image: string;
    parentId?: string | null;
}

export interface IUpdateCategory {
    name?: string;
    slug?: string;
    image?: string;
}
