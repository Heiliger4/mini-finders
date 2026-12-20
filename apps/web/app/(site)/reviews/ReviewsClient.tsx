"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { NoResults } from "@/components/find/FilterLayout";
import { ReviewWall, Stars, type ReviewList } from "@/components/reviews/ReviewWall";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";

export function ReviewsClient() {
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ["reviews", page], queryFn: () => api<ReviewList>(`/reviews?page=${page}&limit=12`), placeholderData: keepPreviousData });
  const { items = [], count = 0, average } = q.data ?? {};
  return (
    <div className="page-shell py-10 md:py-14">
      {q.isLoading ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : q.isError ? (
        <NoResults title="We couldn&rsquo;t load the reviews" action="Try again" onClick={() => void q.refetch()} />
      ) : items.length ? (
        <>
          {average != null && (
            <p className="mb-8 flex flex-wrap items-center gap-3 text-[15px] text-muted-foreground">
              <span className="font-serif text-4xl font-medium text-foreground">{average.toFixed(1)}</span>
              <Stars value={average} /> {count} {count === 1 ? "review" : "reviews"}
            </p>
          )}
          <ReviewWall items={items} />
          <CompactPagination page={page} pages={Math.max(1, Math.ceil(count / 12))} onChange={setPage} total={count} pageSize={12} />
        </>
      ) : (
        <NoResults title="No reviews yet" body="They will appear here when students write them." />
      )}
    </div>
  );
}
