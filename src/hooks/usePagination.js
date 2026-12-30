import { useCallback, useState } from 'react';
import { useDebounce } from './useDebounce';

export function usePagination(initial = {}) {
  const [page, setPage] = useState(initial.page || 1);
  const [limit, setLimit] = useState(initial.limit || 10);
  const [search, setSearchState] = useState(initial.search || '');
  const [sortBy, setSortBy] = useState(initial.sortBy || '');
  const [sortOrder, setSortOrder] = useState(initial.sortOrder || 'desc');

  const debouncedSearch = useDebounce(search, 350);

  const setSearch = useCallback((value) => {
    setSearchState(value);
    setPage(1);
  }, []);

  const handleSortChange = useCallback((columnId) => {
    setSortBy((prev) => {
      if (prev === columnId) {
        setSortOrder((ord) => (ord === 'asc' ? 'desc' : 'asc'));
        return prev;
      }
      setSortOrder('asc');
      return columnId;
    });
    setPage(1);
  }, []);

  const handleLimitChange = useCallback((nextLimit) => {
    setLimit(Number(nextLimit));
    setPage(1);
  }, []);

  const reset = useCallback(() => {
    setPage(1);
    setSearchState('');
    setSortBy(initial.sortBy || '');
    setSortOrder(initial.sortOrder || 'desc');
  }, [initial.sortBy, initial.sortOrder]);

  return {
    page,
    limit,
    search,
    debouncedSearch,
    sortBy,
    sortOrder,
    setPage,
    setLimit: handleLimitChange,
    setSearch,
    handleSortChange,
    reset,
    queryParams: {
      page,
      limit,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(sortBy ? { sortBy, sortOrder } : {}),
    },
  };
}
