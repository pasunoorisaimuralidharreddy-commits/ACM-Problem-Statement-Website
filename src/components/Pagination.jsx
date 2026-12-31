import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function getPageItems(currentPage, totalPages) {
  if (totalPages <= 6) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const pages = new Set([1, totalPages, currentPage])
  if (currentPage > 1) pages.add(currentPage - 1)
  if (currentPage < totalPages) pages.add(currentPage + 1)
  if (currentPage <= 3) {
    pages.add(2)
    pages.add(3)
    pages.add(4)
  }
  if (currentPage >= totalPages - 2) {
    pages.add(totalPages - 1)
    pages.add(totalPages - 2)
  }

  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b)

  const items = []
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      items.push('ellipsis')
    }
    items.push(sorted[i])
  }
  return items
}

export default function Pagination({
  currentPage,
  totalItems,
  pageSize = 8,
  onPageChange,
  itemLabel = 'entries',
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, currentPage), totalPages)
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1
  const end = Math.min(totalItems, safePage * pageSize)
  const pageItems = getPageItems(safePage, totalPages)

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-[#EEEEEE]">
      <p className="text-xs sm:text-sm font-medium text-[#B5B7C0]">
        {totalItems === 0
          ? `Showing 0 ${itemLabel}`
          : `Showing data ${start} to ${end} of ${totalItems.toLocaleString()} ${itemLabel}`}
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Previous page"
            className="w-7 h-7 rounded-[4px] bg-[#F5F5F5] border border-[#EEEEEE] text-[#404B52] hover:bg-[#EAEAF2] hover:text-black flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {pageItems.map((item, idx) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1 text-xs font-medium text-[#404B52] select-none"
              >
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                className={`min-w-7 h-7 px-2 rounded-[4px] text-xs font-medium border transition-colors cursor-pointer ${
                  item === safePage
                    ? 'bg-[#5932EA] border-[#5932EA] text-white shadow-sm'
                    : 'bg-[#F5F5F5] border-[#EEEEEE] text-[#404B52] hover:bg-[#EAEAF2] hover:text-black'
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Next page"
            className="w-7 h-7 rounded-[4px] bg-[#F5F5F5] border border-[#EEEEEE] text-[#404B52] hover:bg-[#EAEAF2] hover:text-black flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
