'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { sellProducts, uploadProductImages } from '@/components/actions/product.action';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { CategoryItem } from '@/types/category.type';

const MAX_IMAGES = 6;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type Preview = { id: string; file: File; url: string };
type Stage = 'idle' | 'uploading' | 'publishing';

export default function SellForm({
    categories,
    categoriesError,
}: {
    categories: CategoryItem[];
    categoriesError: string | null;
}) {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [previews, setPreviews] = useState<Preview[]>([]);
    const [title, setTitle] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [condition, setCondition] = useState('GOOD');
    const [price, setPrice] = useState('');
    const [currency, setCurrency] = useState('EUR');
    const [location, setLocation] = useState('');
    const [deliveryDays, setDeliveryDays] = useState('3');
    const [quantity, setQuantity] = useState('1');
    const [description, setDescription] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState('');
    const [stage, setStage] = useState<Stage>('idle');
    const [progress, setProgress] = useState(0);

    const busy = stage !== 'idle';

    // Upload/publish chola-kale progress bar egiye jay, shesh hole 100%
    useEffect(() => {
        if (stage === 'idle') return;
        const timer = setInterval(() => {
            setProgress((value) => {
                const cap = stage === 'uploading' ? 72 : 94;
                return value >= cap ? value : value + Math.max(1, Math.round((cap - value) / 8));
            });
        }, 350);
        return () => clearInterval(timer);
    }, [stage]);

    useEffect(() => {
        return () => previews.forEach((preview) => URL.revokeObjectURL(preview.url));
        // shudhu unmount-e cleanup
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const addFiles = (fileList: FileList | null) => {
        if (!fileList) return;
        const incoming = Array.from(fileList);
        const nextErrors: Record<string, string> = {};
        const accepted: Preview[] = [];
        for (const file of incoming) {
            if (!file.type.startsWith('image/')) {
                nextErrors.images = `"${file.name}" is not an image file.`;
                continue;
            }
            if (file.size > MAX_IMAGE_BYTES) {
                nextErrors.images = `"${file.name}" is larger than 5MB.`;
                continue;
            }
            accepted.push({
                id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
                file,
                url: URL.createObjectURL(file),
            });
        }
        setPreviews((current) => {
            const merged = [...current, ...accepted];
            if (merged.length > MAX_IMAGES) {
                nextErrors.images = `You can add up to ${MAX_IMAGES} images.`;
                merged.slice(MAX_IMAGES).forEach((p) => URL.revokeObjectURL(p.url));
                return merged.slice(0, MAX_IMAGES);
            }
            return merged;
        });
        setErrors((current) => ({ ...current, ...nextErrors }));
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const removePreview = (id: string) => {
        setPreviews((current) => {
            const target = current.find((p) => p.id === id);
            if (target) URL.revokeObjectURL(target.url);
            return current.filter((p) => p.id !== id);
        });
    };

    const validate = () => {
        const next: Record<string, string> = {};
        if (previews.length === 0) next.images = 'Please add at least one product image.';
        if (title.trim().length < 3) next.title = 'Title must be at least 3 characters.';
        if (!categoryId) next.category = 'Please select a category.';
        if (!condition) next.condition = 'Please select the condition.';
        const priceValue = Number(price);
        if (!price || !Number.isFinite(priceValue) || priceValue <= 0) {
            next.price = 'Price must be greater than 0.';
        }
        if (description.trim().length < 10) {
            next.description = 'Description must be at least 10 characters.';
        }
        if (!location.trim()) next.location = 'Please enter your location.';
        const days = Number(deliveryDays);
        if (!Number.isInteger(days) || days <= 0) {
            next.deliveryDays = 'Delivery days must be a positive number.';
        }
        const qty = Number(quantity);
        if (!Number.isInteger(qty) || qty < 0) {
            next.quantity = 'Quantity must be 0 or more.';
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (busy) return;
        setFormError('');
        if (!validate()) return;

        try {
            // Step 1: image gula backend media upload API (Cloudinary)-te
            setProgress(8);
            setStage('uploading');
            const formData = new FormData();
            previews.forEach((preview) => formData.append('files', preview.file));
            const upload = await uploadProductImages(formData);
            if (!upload.success || !upload.urls?.length) {
                setStage('idle');
                setProgress(0);
                const message = upload.error || 'Image upload failed. Please try again.';
                setFormError(
                    upload.status === 401 || upload.status === 403
                        ? 'Please log in first, then post your product.'
                        : message,
                );
                toast.error(message);
                return;
            }

            // Step 2: pawa URL diye product create
            setProgress((value) => Math.max(value, 78));
            setStage('publishing');
            const result = await sellProducts({
                productTitle: title.trim(),
                description: description.trim(),
                categoryId,
                price: Number(price),
                currency,
                productCondition: condition,
                location: location.trim(),
                deliveryDays: Number(deliveryDays),
                quantity: Number(quantity),
                images: JSON.stringify(upload.urls),
                thumbnail: upload.urls[0],
                tags: [],
            });

            if (!result.success) {
                setStage('idle');
                setProgress(0);
                const message = result.error || 'Could not publish your product.';
                setFormError(message);
                toast.error(message);
                return;
            }

            setProgress(100);
            toast.success('Your product has been published!');
            const createdId = result.data?.id;
            router.push(createdId ? `/products/${createdId}` : '/products');
            router.refresh();
        } catch {
            setStage('idle');
            setProgress(0);
            const message = 'Something went wrong. Please try again.';
            setFormError(message);
            toast.error(message);
        }
    };

    const fieldError = (key: string) =>
        errors[key] ? (
            <p role="alert" className="text-sm break-words text-destructive">
                {errors[key]}
            </p>
        ) : null;

    return (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            {categoriesError && (
                <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm break-words text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
                    Categories could not be loaded ({categoriesError}). Please{' '}
                    <Link href="/sell" className="font-medium underline underline-offset-4">
                        refresh the page
                    </Link>{' '}
                    before publishing.
                </p>
            )}
            {formError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm break-words text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                    {formError}{' '}
                    {formError.includes('log in') && (
                        <Link href="/login?redirect=/sell" className="font-medium underline underline-offset-4">
                            Log in
                        </Link>
                    )}
                </p>
            )}

            <div className="grid gap-2">
                <Label htmlFor="images">Product Images</Label>
                <input
                    ref={fileInputRef}
                    id="images"
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => addFiles(e.target.files)}
                />
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                    {previews.map((preview, index) => (
                        <div
                            key={preview.id}
                            className="relative aspect-square overflow-hidden rounded-xl border border-border/40 bg-muted"
                        >
                            <Image
                                src={preview.url}
                                alt={`Product image ${index + 1}`}
                                fill
                                unoptimized
                                sizes="(max-width: 640px) 33vw, 160px"
                                className="object-cover"
                            />
                            {index === 0 && (
                                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white">
                                    Cover
                                </span>
                            )}
                            <button
                                type="button"
                                aria-label={`Remove image ${index + 1}`}
                                disabled={busy}
                                onClick={() => removePreview(preview.id)}
                                className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm transition hover:bg-background disabled:opacity-50"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    ))}
                    {previews.length < MAX_IMAGES && (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => fileInputRef.current?.click()}
                            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50/60 px-2 text-center text-xs font-medium text-blue-700 transition hover:bg-blue-50 disabled:opacity-50 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
                        >
                            <ImagePlus className="h-6 w-6" />
                            Add photos
                            <span className="text-[11px] font-normal text-muted-foreground">
                                {previews.length}/{MAX_IMAGES} · max 5MB each
                            </span>
                        </button>
                    )}
                </div>
                {fieldError('images')}
            </div>

            <div className="grid gap-2">
                <Label htmlFor="title">Product Title</Label>
                <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. iPhone 13 Pro Max / Minimal Sofa"
                    className="h-11 px-4"
                    disabled={busy}
                />
                {fieldError('title')}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 gap-2">
                    <Label htmlFor="category">Category</Label>
                    <Select value={categoryId} onValueChange={setCategoryId} disabled={busy}>
                        <SelectTrigger id="category" className="min-h-11 w-full px-4">
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map((category) => (
                                <SelectItem key={category.id} value={category.id}>
                                    {category.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {fieldError('category')}
                </div>

                <div className="grid min-w-0 gap-2">
                    <Label htmlFor="condition">Condition</Label>
                    <Select value={condition} onValueChange={setCondition} disabled={busy}>
                        <SelectTrigger id="condition" className="min-h-11 w-full px-4">
                            <SelectValue placeholder="Select condition" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="NEW">Brand New</SelectItem>
                            <SelectItem value="LIKE_NEW">Like New</SelectItem>
                            <SelectItem value="GOOD">Good Condition</SelectItem>
                            <SelectItem value="FAIR">Fair / Used</SelectItem>
                            <SelectItem value="FOR_PARTS">For Parts</SelectItem>
                        </SelectContent>
                    </Select>
                    {fieldError('condition')}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_140px]">
                <div className="grid min-w-0 gap-2">
                    <Label htmlFor="price">Price</Label>
                    <Input
                        id="price"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="e.g. 150"
                        className="h-11 px-4"
                        disabled={busy}
                    />
                    {fieldError('price')}
                </div>
                <div className="grid min-w-0 gap-2">
                    <Label htmlFor="currency">Currency</Label>
                    <Select value={currency} onValueChange={setCurrency} disabled={busy}>
                        <SelectTrigger id="currency" className="min-h-11 w-full px-4">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {['EUR', 'USD', 'GBP', 'BDT', 'AED', 'SAR'].map((code) => (
                                <SelectItem key={code} value={code}>
                                    {code}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="grid min-w-0 gap-2">
                    <Label htmlFor="quantity">Quantity</Label>
                    <Input
                        id="quantity"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        step="1"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="h-11 px-4"
                        disabled={busy}
                    />
                    {fieldError('quantity')}
                </div>
                <div className="grid min-w-0 gap-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                        id="location"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. Berlin"
                        className="h-11 px-4"
                        disabled={busy}
                    />
                    {fieldError('location')}
                </div>
                <div className="grid min-w-0 gap-2">
                    <Label htmlFor="deliveryDays">Delivery Days</Label>
                    <Input
                        id="deliveryDays"
                        type="number"
                        inputMode="numeric"
                        min="1"
                        step="1"
                        value={deliveryDays}
                        onChange={(e) => setDeliveryDays(e.target.value)}
                        className="h-11 px-4"
                        disabled={busy}
                    />
                    {fieldError('deliveryDays')}
                </div>
            </div>

            <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Write details about your item — condition, age, reason for selling..."
                    className="min-h-[110px] p-4"
                    disabled={busy}
                />
                {fieldError('description')}
            </div>

            {busy && (
                <div aria-live="polite" className="grid gap-2">
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>
                            {stage === 'uploading'
                                ? `Uploading ${previews.length} image${previews.length > 1 ? 's' : ''}...`
                                : 'Publishing your product...'}
                        </span>
                        <span>{progress}%</span>
                    </div>
                    <div
                        role="progressbar"
                        aria-valuenow={progress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-2 overflow-hidden rounded-full bg-muted"
                    >
                        <div
                            className="h-full rounded-full bg-blue-600 transition-all duration-300"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            )}

            <Button
                type="submit"
                disabled={busy || categories.length === 0}
                className="h-11 w-full bg-blue-600 font-medium text-white hover:bg-blue-700"
            >
                {stage === 'uploading'
                    ? 'Uploading images...'
                    : stage === 'publishing'
                      ? 'Publishing...'
                      : 'Publish Product'}
            </Button>
        </form>
    );
}
