import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@ui-sdk/react/pagination";
import { cn, focusRing } from "./cn";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

type PagerProps = {
  "aria-label"?: string;
  total: number;
  pageSize: number;
  page: number;
  onPageChange: (page: number) => void;
  className?: string;
};

const step = cn(
  "grid size-control place-items-center rounded-md text-muted hover:bg-hover hover:text-fg data-disabled:pointer-events-none data-disabled:text-disabled",
  focusRing,
);

/** Page links under a table: arrows, numbers, ellipses for the gaps. */
export function Pager({ "aria-label": label = "Pages", className, ...props }: PagerProps) {
  return (
    <Pagination aria-label={label} className={className} {...props}>
      <PaginationList className="flex items-center gap-0.5">
        {({ items }) => (
          <>
            <PaginationItem>
              <PaginationPrevious aria-label="Previous page" className={step}>
                <ChevronLeftIcon />
              </PaginationPrevious>
            </PaginationItem>
            {items.map((item) =>
              typeof item === "number" ? (
                <PaginationItem key={item}>
                  <PaginationLink
                    page={item}
                    className={cn(
                      "grid h-control min-w-control place-items-center rounded-md px-1.5 text-sm tabular-nums hover:bg-hover data-current:bg-selection data-current:font-medium",
                      focusRing,
                    )}
                  />
                </PaginationItem>
              ) : (
                <PaginationItem key={item}>
                  <PaginationEllipsis className="grid w-6 place-items-center text-muted" />
                </PaginationItem>
              ),
            )}
            <PaginationItem>
              <PaginationNext aria-label="Next page" className={step}>
                <ChevronRightIcon />
              </PaginationNext>
            </PaginationItem>
          </>
        )}
      </PaginationList>
    </Pagination>
  );
}
