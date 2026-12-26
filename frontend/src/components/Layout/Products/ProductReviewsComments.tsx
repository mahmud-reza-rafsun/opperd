'use client';

// Product detail page-er niche: star review + comment/reply.
// Card/homepage-e comment show hoy na, shudhu ekhane.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useUser } from '@/hooks/useUser';
import { formatCount } from '@/lib/format-count';
import { cn } from '@/lib/utils';

type Author = { id: string; name: string; image?: string | null };
type Review = {
    id: string;
    userId: string;
    rating: number;
    text?: string | null;
    createdAt: string;
    user: Author;
};
type CommentItem = {
    id: string;
    userId: string;
    parentId?: string | null;
    text: string;
    createdAt: string;
    user: Author;
    replies?: CommentItem[];
};

function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
    return (
        <span className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    className={cn(
                        size,
                        star <= Math.round(value)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-muted-foreground/40',
                    )}
                />
            ))}
        </span>
    );
}

function AuthorRow({ author, date }: { author: Author; date: string }) {
    return (
        <div className="flex items-center gap-2">
            <Avatar className="h-7 w-7">
                {author.image ? <AvatarImage src={author.image} alt={author.name} /> : null}
                <AvatarFallback className="bg-blue-50 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {author.name.charAt(0).toUpperCase()}
                </AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium">{author.name}</span>
            <span className="text-xs text-muted-foreground">
                {new Date(date).toLocaleDateString()}
            </span>
        </div>
    );
}

export default function ProductReviewsComments({
    productId,
    sellerId,
    ratingAvg,
    ratingCount,
}: {
    productId: string;
    sellerId?: string;
    ratingAvg?: number;
    ratingCount?: number;
}) {
    const router = useRouter();
    const { user } = useUser();
    const [reviews, setReviews] = useState<Review[]>([]);
    const [comments, setComments] = useState<CommentItem[]>([]);
    const [summary, setSummary] = useState({
        ratingAvg: ratingAvg ?? 0,
        ratingCount: ratingCount ?? 0,
    });
    const [myRating, setMyRating] = useState(0);
    const [reviewText, setReviewText] = useState('');
    const [commentText, setCommentText] = useState('');
    const [replyTo, setReplyTo] = useState<string | null>(null);
    const [replyText, setReplyText] = useState('');
    const [busy, setBusy] = useState(false);

    const isOwnProduct = Boolean(user && sellerId && (user as { id?: string }).id === sellerId);
    const myId = (user as { id?: string } | null)?.id;

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            fetch(`/api/products/${productId}/reviews`).then((r) => (r.ok ? r.json() : null)),
            fetch(`/api/products/${productId}/comments`).then((r) => (r.ok ? r.json() : null)),
        ])
            .then(([reviewResult, commentResult]) => {
                if (cancelled) return;
                if (Array.isArray(reviewResult?.data)) setReviews(reviewResult.data);
                if (Array.isArray(commentResult?.data)) setComments(commentResult.data);
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [productId]);

    useEffect(() => {
        const mine = reviews.find((review) => review.userId === myId);
        if (mine) {
            setMyRating(mine.rating);
            setReviewText(mine.text ?? '');
        }
    }, [reviews, myId]);

    const requireLogin = () => {
        router.push(`/login?redirect=${encodeURIComponent(`/products/${productId}`)}`);
    };

    const submitReview = async () => {
        if (!user) return requireLogin();
        if (myRating < 1) return toast.error('Please select a star rating');
        setBusy(true);
        const res = await fetch(`/api/products/${productId}/reviews`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating: myRating, text: reviewText }),
        }).catch(() => null);
        setBusy(false);
        const result = await res?.json().catch(() => null);
        if (!res?.ok || !result?.data) {
            return toast.error(result?.message || 'Could not save review');
        }
        const saved = result.data.review as Review;
        setReviews((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
        setSummary({ ratingAvg: result.data.ratingAvg, ratingCount: result.data.ratingCount });
        toast.success('Review saved');
    };

    const deleteReview = async (review: Review) => {
        const res = await fetch(`/api/products/${productId}/reviews/${review.id}`, {
            method: 'DELETE',
        }).catch(() => null);
        const result = await res?.json().catch(() => null);
        if (!res?.ok) return toast.error(result?.message || 'Could not delete review');
        setReviews((prev) => prev.filter((r) => r.id !== review.id));
        if (result?.data) {
            setSummary({ ratingAvg: result.data.ratingAvg, ratingCount: result.data.ratingCount });
        }
        setMyRating(0);
        setReviewText('');
    };

    const postComment = async (text: string, parentId?: string) => {
        if (!user) return requireLogin();
        if (!text.trim()) return;
        setBusy(true);
        const res = await fetch(`/api/products/${productId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, parentId }),
        }).catch(() => null);
        setBusy(false);
        const result = await res?.json().catch(() => null);
        if (!res?.ok || !result?.data) {
            return toast.error(result?.message || 'Could not post comment');
        }
        const created = result.data as CommentItem;
        if (created.parentId) {
            setComments((prev) =>
                prev.map((comment) =>
                    comment.id === created.parentId
                        ? { ...comment, replies: [...(comment.replies ?? []), created] }
                        : comment,
                ),
            );
            setReplyTo(null);
            setReplyText('');
        } else {
            setComments((prev) => [{ ...created, replies: [] }, ...prev]);
            setCommentText('');
        }
    };

    const deleteComment = async (comment: CommentItem) => {
        const res = await fetch(`/api/products/${productId}/comments/${comment.id}`, {
            method: 'DELETE',
        }).catch(() => null);
        if (!res?.ok) return toast.error('Could not delete comment');
        setComments((prev) =>
            prev
                .filter((item) => item.id !== comment.id)
                .map((item) => ({
                    ...item,
                    replies: (item.replies ?? []).filter((reply) => reply.id !== comment.id),
                })),
        );
    };

    const renderComment = (comment: CommentItem, isReply = false) => (
        <div key={comment.id} className={cn('space-y-1.5', isReply && 'ml-9')}>
            <AuthorRow author={comment.user} date={comment.createdAt} />
            <p className="ml-9 text-sm break-words whitespace-pre-line">{comment.text}</p>
            <div className="ml-9 flex items-center gap-3 text-xs font-medium text-muted-foreground">
                {!isReply && (
                    <button
                        type="button"
                        className="cursor-pointer hover:text-foreground"
                        onClick={() => (user ? setReplyTo(comment.id) : requireLogin())}
                    >
                        Reply
                    </button>
                )}
                {myId === comment.userId && (
                    <button
                        type="button"
                        className="flex cursor-pointer items-center gap-1 hover:text-destructive"
                        onClick={() => void deleteComment(comment)}
                    >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                )}
            </div>
            {replyTo === comment.id && (
                <div className="ml-9 space-y-2">
                    <Textarea
                        value={replyText}
                        onChange={(event) => setReplyText(event.target.value)}
                        placeholder="Write a reply..."
                        rows={2}
                    />
                    <div className="flex gap-2">
                        <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => void postComment(replyText, comment.id)}
                            className="bg-blue-600 text-white hover:bg-blue-700"
                        >
                            Reply
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setReplyTo(null)}>
                            Cancel
                        </Button>
                    </div>
                </div>
            )}
            {(comment.replies ?? []).map((reply) => renderComment(reply, true))}
        </div>
    );

    return (
        <div className="space-y-10 pt-10">
            {/* Reviews */}
            <section>
                <h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold lg:text-2xl">
                    Reviews
                    {summary.ratingCount > 0 && (
                        <span className="flex items-center gap-1.5 text-base font-medium">
                            <Stars value={summary.ratingAvg} />
                            {summary.ratingAvg.toFixed(1)} ({formatCount(summary.ratingCount)})
                        </span>
                    )}
                </h2>

                {isOwnProduct ? (
                    <p className="mt-3 text-sm text-muted-foreground">
                        This is your product — buyers can review it here.
                    </p>
                ) : user ? (
                    <div className="mt-4 space-y-3 rounded-xl border border-border/40 p-4">
                        <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    aria-label={`${star} star`}
                                    onClick={() => setMyRating(star)}
                                    className="cursor-pointer p-0.5"
                                >
                                    <Star
                                        className={cn(
                                            'h-7 w-7',
                                            star <= myRating
                                                ? 'fill-amber-400 text-amber-400'
                                                : 'text-muted-foreground/40',
                                        )}
                                    />
                                </button>
                            ))}
                        </div>
                        <Textarea
                            value={reviewText}
                            onChange={(event) => setReviewText(event.target.value)}
                            placeholder="Write your review..."
                            rows={3}
                        />
                        <Button
                            disabled={busy}
                            onClick={() => void submitReview()}
                            className="bg-blue-600 text-white hover:bg-blue-700"
                        >
                            {reviews.some((r) => r.userId === myId) ? 'Update review' : 'Post review'}
                        </Button>
                    </div>
                ) : (
                    <p className="mt-3 text-sm text-muted-foreground">
                        <Link
                            href={`/login?redirect=${encodeURIComponent(`/products/${productId}`)}`}
                            className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                            Log in
                        </Link>{' '}
                        to write a review.
                    </p>
                )}

                <div className="mt-5 space-y-5">
                    {reviews.length === 0 && (
                        <p className="text-sm text-muted-foreground">No reviews yet.</p>
                    )}
                    {reviews.map((review) => (
                        <div key={review.id} className="space-y-1.5">
                            <AuthorRow author={review.user} date={review.createdAt} />
                            <div className="ml-9 flex items-center gap-2">
                                <Stars value={review.rating} />
                                {myId === review.userId && (
                                    <button
                                        type="button"
                                        className="flex cursor-pointer items-center gap-1 text-xs font-medium text-muted-foreground hover:text-destructive"
                                        onClick={() => void deleteReview(review)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" /> Delete
                                    </button>
                                )}
                            </div>
                            {review.text && (
                                <p className="ml-9 text-sm break-words whitespace-pre-line">
                                    {review.text}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            </section>

            {/* Comments */}
            <section>
                <h2 className="text-xl font-semibold lg:text-2xl">Comments</h2>
                {user ? (
                    <div className="mt-4 space-y-2">
                        <Textarea
                            value={commentText}
                            onChange={(event) => setCommentText(event.target.value)}
                            placeholder="Write a comment..."
                            rows={3}
                        />
                        <Button
                            disabled={busy || !commentText.trim()}
                            onClick={() => void postComment(commentText)}
                            className="bg-blue-600 text-white hover:bg-blue-700"
                        >
                            Comment
                        </Button>
                    </div>
                ) : (
                    <p className="mt-3 text-sm text-muted-foreground">
                        <Link
                            href={`/login?redirect=${encodeURIComponent(`/products/${productId}`)}`}
                            className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                            Log in
                        </Link>{' '}
                        to comment.
                    </p>
                )}
                <div className="mt-5 space-y-5">
                    {comments.length === 0 && (
                        <p className="text-sm text-muted-foreground">No comments yet.</p>
                    )}
                    {comments.map((comment) => renderComment(comment))}
                </div>
            </section>
        </div>
    );
}
