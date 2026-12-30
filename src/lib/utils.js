import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function getErrorMessage(error, fallback = 'Terjadi kesalahan pada server') {
  if (!error) return fallback;
  const responseData = error?.response?.data;
  if (responseData?.message) return responseData.message;
  if (responseData?.errors && typeof responseData.errors === 'object') {
    const firstKey = Object.keys(responseData.errors)[0];
    const firstVal = responseData.errors[firstKey];
    if (Array.isArray(firstVal) && firstVal.length > 0) return firstVal[0];
    if (typeof firstVal === 'string') return firstVal;
  }
  if (error?.message) return error.message;
  return fallback;
}

export function extractListResponse(response) {
  const payload = response?.data ?? response;
  const items = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload)
      ? payload
      : [];
  const meta = payload?.meta ?? {
    page: 1,
    limit: items.length || 10,
    total: items.length,
    totalPages: 1,
  };
  return { items, meta };
}

export function extractItemResponse(response) {
  const payload = response?.data ?? response;
  return payload?.data ?? payload;
}

export function downloadCsv(filename, headers, rows) {
  const escapeCell = (val) => {
    const str = val == null ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
