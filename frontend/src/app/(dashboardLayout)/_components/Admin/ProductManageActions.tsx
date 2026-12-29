"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { prettyStatus, type MyProduct } from "@/types/order.type";
import { useUser } from "@/hooks/useUser";
import { deleteProductAction, updateProductAction } from "./product-manage.action";

const CONDITIONS = ["NEW", "LIKE_NEW", "GOOD", "FAIR", "FOR_PARTS"];
const AVAILABILITY = [
    { value: "ACTIVE", label: "Available" },
    { value: "UNAVAILABLE", label: "Not available" },
    { value: "OUT_OF_STOCK", label: "Stock out" },
];

function EditProductDialog({ product }: { product: MyProduct }) {
    const { user } = useUser();
    const isSuperAdmin = user?.role === "SUPER_ADMIN";
    const availabilityOptions = isSuperAdmin
        ? [...AVAILABILITY, { value: "BANNED", label: "Banned (Super Admin)" }]
        : AVAILABILITY;
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [title, setTitle] = useState(product.title);
    const [price, setPrice] = useState(String(product.price || ""));
    const [location, setLocation] = useState(product.location || "");
    const [condition, setCondition] = useState(product.condition || "GOOD");
    const [description, setDescription] = useState(product.description || "");
    const [quantity, setQuantity] = useState(String(product.quantity ?? 1));
    const [availability, setAvailability] = useState(
        ["UNAVAILABLE", "OUT_OF_STOCK", "BANNED"].includes(product.status)
            ? product.status
            : "ACTIVE",
    );

    const handleSave = () => {
        startTransition(async () => {
            const res = await updateProductAction(product.id, {
                productTitle: title,
                price: Number(price),
                location,
                description,
                productCondition: condition,
                quantity: Number(quantity),
                status: availability,
            });
            if (res.success) {
                toast.success("Product updated");
                setOpen(false);
                router.refresh();
            } else {
                toast.error(res.error || "Could not update the product.");
            }
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 cursor-pointer px-3 sm:h-8">
                    <Pencil className="h-4 w-4" />
                    Edit
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[92vh] w-[96vw] max-w-lg overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Edit product</DialogTitle>
                    <DialogDescription>
                        Update the listing details. Changes show on the marketplace right away.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-2">
                    <div className="grid gap-2">
                        <Label htmlFor={`title-${product.id}`}>Title</Label>
                        <Input
                            id={`title-${product.id}`}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="h-11 sm:h-10"
                        />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor={`price-${product.id}`}>Price</Label>
                            <Input
                                id={`price-${product.id}`}
                                type="number"
                                min="0"
                                step="0.01"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                                className="h-11 sm:h-10"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Condition</Label>
                            <Select value={condition} onValueChange={setCondition}>
                                <SelectTrigger className="h-11 w-full sm:h-10" aria-label="Product condition">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {CONDITIONS.map((option) => (
                                        <SelectItem key={option} value={option}>
                                            {prettyStatus(option)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label>Availability</Label>
                            <Select
                                value={availability}
                                onValueChange={(next) => {
                                    setAvailability(next);
                                    if (next === "OUT_OF_STOCK") setQuantity("0");
                                    if (next === "ACTIVE" && Number(quantity) <= 0)
                                        setQuantity("1");
                                }}>
                                <SelectTrigger className="h-11 w-full sm:h-10" aria-label="Product availability">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {availabilityOptions.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor={`quantity-${product.id}`}>Quantity</Label>
                            <Input
                                id={`quantity-${product.id}`}
                                type="number"
                                min="0"
                                step="1"
                                inputMode="numeric"
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                className="h-11 sm:h-10"
                            />
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor={`location-${product.id}`}>Location</Label>
                        <Input
                            id={`location-${product.id}`}
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="City, Country"
                            className="h-11 sm:h-10"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor={`description-${product.id}`}>Description</Label>
                        <Textarea
                            id={`description-${product.id}`}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={4}
                            placeholder="Describe the product, its condition and what is included."
                        />
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11 cursor-pointer sm:h-10"
                        onClick={() => setOpen(false)}>
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        className="h-11 cursor-pointer sm:h-10"
                        disabled={isPending}
                        onClick={handleSave}>
                        {isPending ? "Saving..." : "Save changes"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function DeleteProductDialog({ product }: { product: MyProduct }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [isPending, startTransition] = useTransition();

    const handleDelete = () => {
        startTransition(async () => {
            const res = await deleteProductAction(product.id);
            if (res.success) {
                toast.success("Product deleted");
                setOpen(false);
                router.refresh();
            } else {
                toast.error(res.error || "Could not delete the product.");
            }
        });
    };

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="h-9 cursor-pointer px-3 text-destructive hover:text-destructive sm:h-8">
                    <Trash2 className="h-4 w-4" />
                    Delete
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="top-1/2 max-h-[92vh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto">
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete this product?</AlertDialogTitle>
                    <AlertDialogDescription>
                        “{product.title}” will be removed from the marketplace. This cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                    <AlertDialogCancel className="h-11 cursor-pointer sm:h-10">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        className="h-11 cursor-pointer bg-destructive text-white hover:bg-destructive/90 sm:h-10"
                        disabled={isPending}
                        onClick={(e) => {
                            e.preventDefault();
                            handleDelete();
                        }}>
                        {isPending ? "Deleting..." : "Delete product"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export function ProductManageActions({ product }: { product: MyProduct }) {
    const { user } = useUser();
    return (
        <div className="flex flex-wrap items-center justify-end gap-2">
            <EditProductDialog product={product} />
            {/* Onner product delete sudhu Super Admin (backend-o enforce kore) */}
            {user?.role === "SUPER_ADMIN" ? (
                <DeleteProductDialog product={product} />
            ) : null}
        </div>
    );
}
