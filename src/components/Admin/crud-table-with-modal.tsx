"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCallback, useEffect, useMemo, useState, type HTMLInputTypeAttribute } from "react";
import { createPortal } from "react-dom";

type Field = {
  name: string;
  label: string;
  required?: boolean;
  inputType?: HTMLInputTypeAttribute;
  step?: string;
};

function rowValueToInputString(field: Field, raw: unknown): string {
  if (raw === undefined || raw === null) {
    return "";
  }
  const s = String(raw);
  if (field.inputType === "datetime-local") {
    const m = s.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
    return m ? m[1] : s.slice(0, 16);
  }
  return s;
}

type ActionConfig = {
  title: string;
  endpoint: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  submitText: string;
  fields: Field[];
};

type Props = {
  title: string;
  listEndpoint: string;
  searchKeys: string[];
  createConfig: ActionConfig;
  updateConfig: ActionConfig;
  deleteConfig: ActionConfig;
  pageSize?: number;
  pageSizeOptions?: number[];
  searchFetchSize?: number;
  createInitialValues?: Record<string, string>;
};

type ModalState =
  | { type: "create"; row?: undefined }
  | { type: "update"; row: Record<string, unknown> }
  | { type: "delete"; row: Record<string, unknown> }
  | { type: "detail"; row: Record<string, unknown> };

function toRows(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload as Record<string, unknown>[];
  }
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const obj = payload as Record<string, unknown>;
  if (Array.isArray(obj.data)) {
    return obj.data as Record<string, unknown>[];
  }
  const dataObj = obj.data;
  if (dataObj && typeof dataObj === "object" && "content" in dataObj) {
    const content = (dataObj as { content?: unknown }).content;
    if (Array.isArray(content)) {
      return content as Record<string, unknown>[];
    }
  }
  if (Array.isArray(obj.result)) {
    return obj.result as Record<string, unknown>[];
  }
  if (Array.isArray(obj.items)) {
    return obj.items as Record<string, unknown>[];
  }
  if (Array.isArray(obj.content)) {
    return obj.content as Record<string, unknown>[];
  }

  return [];
}

function parseSpringPage(payload: unknown): {
  rows: Record<string, unknown>[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
} {
  const rows = toRows(payload);
  if (!payload || typeof payload !== "object") {
    return {
      rows,
      totalElements: rows.length,
      totalPages: rows.length ? 1 : 0,
      number: 0,
      size: rows.length || 10,
    };
  }
  const obj = payload as Record<string, unknown>;
  const root =
    obj.data && typeof obj.data === "object" && !Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>)
      : obj;
  const totalElements =
    typeof root.totalElements === "number" ? root.totalElements : rows.length;
  const totalPages =
    typeof root.totalPages === "number" ? Math.max(1, root.totalPages) : rows.length ? 1 : 0;
  const number = typeof root.number === "number" ? root.number : 0;
  const size = typeof root.size === "number" ? root.size : rows.length || 10;
  return { rows, totalElements, totalPages, number, size };
}

function buildPaginatedEndpoint(base: string, page: number, size: number): string {
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}page=${page}&size=${size}`;
}

type PageItem = number | "ellipsis";

function getPageItems(current: number, totalPages: number): PageItem[] {
  if (totalPages <= 0) {
    return [];
  }
  if (totalPages <= 9) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const set = new Set<number>();
  set.add(0);
  set.add(totalPages - 1);
  for (let p = current - 2; p <= current + 2; p++) {
    if (p >= 0 && p < totalPages) {
      set.add(p);
    }
  }
  const sorted = [...set].sort((a, b) => a - b);
  const out: PageItem[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (prev !== undefined && curr !== undefined && curr - prev > 1) {
      out.push("ellipsis");
    }
    if (curr !== undefined) {
      out.push(curr);
    }
  }
  return out;
}

function filterRowsBySearch(
  rows: Record<string, unknown>[],
  query: string,
  keys: string[],
): Record<string, unknown>[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return rows;
  }
  return rows.filter((row) =>
    keys.some((k) => {
      const v = row[k];
      if (v === undefined || v === null) {
        return false;
      }
      return String(v).toLowerCase().includes(q);
    }),
  );
}

export function CrudTableWithModal({
  title,
  listEndpoint,
  searchKeys,
  createConfig,
  updateConfig,
  deleteConfig,
  pageSize: pageSizeProp = 10,
  pageSizeOptions: pageSizeOptionsProp = [10, 25, 50, 100],
  searchFetchSize = 500,
  createInitialValues,
}: Props) {
  const [pageSize, setPageSize] = useState(() => Math.max(1, pageSizeProp));

  const pageSizeSelectOptions = useMemo(() => {
    const merged = new Set([...pageSizeOptionsProp, pageSize]);
    return [...merged].filter((n) => n > 0).sort((a, b) => a - b);
  }, [pageSizeOptionsProp, pageSize]);

  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchPool, setSearchPool] = useState<Record<string, unknown>[]>([]);
  const [searchPage, setSearchPage] = useState(0);
  const [loadingSearchPool, setLoadingSearchPool] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<ModalState | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [mounted, setMounted] = useState(false);

  const searching = debouncedSearch.trim().length > 0;

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchQuery), 350);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    setPage(0);
    setSearchPage(0);
    setPageSize(Math.max(1, pageSizeProp));
    setSearchQuery("");
    setDebouncedSearch("");
    setSearchPool([]);
  }, [listEndpoint, pageSizeProp]);

  const fetchViaProxy = useCallback(async (endpoint: string) => {
    const response = await fetch("/api/admin-proxy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpoint,
        method: "GET",
        payload: {},
      }),
    });

    const data = (await response.json()) as { body?: string; error?: string };
    if (!response.ok) {
      throw new Error(data.error || data.body || "Failed to load data");
    }

    if (!data.body) {
      return null;
    }

    try {
      return JSON.parse(data.body) as unknown;
    } catch {
      throw new Error("Invalid JSON in list response.");
    }
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const endpoint = buildPaginatedEndpoint(listEndpoint, page, pageSize);
      const parsed = await fetchViaProxy(endpoint);
      const meta = parseSpringPage(parsed);
      setRows(meta.rows);
      setTotalPages(meta.totalPages);
      setTotalElements(meta.totalElements);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
      setRows([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  }, [fetchViaProxy, listEndpoint, page, pageSize]);

  const fetchSearchPool = useCallback(async () => {
    setLoadingSearchPool(true);
    setError("");
    try {
      const endpoint = buildPaginatedEndpoint(listEndpoint, 0, searchFetchSize);
      const parsed = await fetchViaProxy(endpoint);
      const meta = parseSpringPage(parsed);
      setSearchPool(meta.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được dữ liệu tìm kiếm.");
      setSearchPool([]);
    } finally {
      setLoadingSearchPool(false);
    }
  }, [fetchViaProxy, listEndpoint, searchFetchSize]);

  useEffect(() => {
    if (!searching) {
      void fetchList();
    }
  }, [fetchList, searching]);

  useEffect(() => {
    if (searching) {
      void fetchSearchPool();
      setSearchPage(0);
    }
  }, [debouncedSearch, searching, fetchSearchPool]);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  const filteredSearchRows = useMemo(() => {
    return filterRowsBySearch(searchPool, debouncedSearch, searchKeys);
  }, [searchPool, debouncedSearch, searchKeys]);

  const serverNeedsClientSlice =
    !searching && totalPages <= 1 && rows.length > pageSize;

  const displayRows = useMemo(() => {
    if (searching) {
      const start = searchPage * pageSize;
      return filteredSearchRows.slice(start, start + pageSize);
    }
    if (serverNeedsClientSlice) {
      const start = page * pageSize;
      return rows.slice(start, start + pageSize);
    }
    return rows;
  }, [
    searching,
    filteredSearchRows,
    searchPage,
    pageSize,
    rows,
    serverNeedsClientSlice,
    page,
  ]);

  const displayTotalPages = searching
    ? Math.max(1, Math.ceil(filteredSearchRows.length / pageSize) || 1)
    : serverNeedsClientSlice
      ? Math.max(1, Math.ceil(rows.length / pageSize))
      : Math.max(1, totalPages || 1);

  const displayPageIndex = searching ? searchPage : page;
  const displayTotalCount = searching
    ? filteredSearchRows.length
    : serverNeedsClientSlice
      ? rows.length
      : totalElements;

  const pageItems = useMemo(
    () => getPageItems(displayPageIndex, displayTotalPages),
    [displayPageIndex, displayTotalPages],
  );

  const columns = useMemo(() => {
    if (displayRows.length === 0) {
      return [];
    }
    return Object.keys(displayRows[0]).slice(0, 8);
  }, [displayRows]);

  const getConfig = () => {
    if (!modal) {
      return null;
    }
    if (modal.type === "create") {
      return createConfig;
    }
    if (modal.type === "update") {
      return updateConfig;
    }
    return deleteConfig;
  };

  const openModal = (state: ModalState) => {
    if (state.type === "detail") {
      setModal(state);
      setMessage("");
      setError("");
      return;
    }

    const config =
      state.type === "create"
        ? createConfig
        : state.type === "update"
          ? updateConfig
          : deleteConfig;

    const nextData: Record<string, string> = {};
    if (state.type === "create" && createInitialValues) {
      for (const [k, v] of Object.entries(createInitialValues)) {
        nextData[k] = v;
      }
    }
    for (const field of config.fields) {
      const raw = state.row?.[field.name];
      if (raw !== undefined && raw !== null) {
        nextData[field.name] = rowValueToInputString(field, raw);
      } else if (nextData[field.name] === undefined) {
        nextData[field.name] = "";
      }
    }

    setFormData(nextData);
    setMessage("");
    setError("");
    setModal(state);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const config = getConfig();
    if (!config) {
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin-proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: config.endpoint,
          method: config.method,
          payload: formData,
        }),
      });

      const result = (await response.json()) as {
        body?: string;
        error?: string;
        status?: number;
      };

      if (!response.ok) {
        setError(
          `${result.status ?? response.status} - ${result.error || result.body || "Request failed"}`,
        );
        return;
      }

      setMessage("Action completed successfully.");
      setModal(null);
      if (searching) {
        await fetchSearchPool();
      } else {
        await fetchList();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setSubmitting(false);
    }
  };

  const goToPage = (index: number) => {
    const max = Math.max(0, displayTotalPages - 1);
    const next = Math.max(0, Math.min(max, index));
    if (searching) {
      setSearchPage(next);
    } else {
      setPage(next);
    }
  };

  const goPrev = () => {
    goToPage(displayPageIndex - 1);
  };

  const goNext = () => {
    goToPage(displayPageIndex + 1);
  };

  const busy = loading || (searching && loadingSearchPool);

  return (
    <div className="rounded-[10px] border border-stroke bg-white p-4 shadow-1 dark:border-dark-3 dark:bg-gray-dark dark:shadow-card sm:p-7.5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-semibold text-dark dark:text-white">{title}</h3>
        <button
          type="button"
          onClick={() => openModal({ type: "create" })}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
        >
          Add New
        </button>
      </div>

      <div className="mb-4">
        <label className="sr-only" htmlFor="crud-search">
          Tìm kiếm
        </label>
        <input
          id="crud-search"
          type="search"
          placeholder="Tìm theo tên hoặc mã (không dùng ID)…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full max-w-md rounded-lg border border-stroke bg-transparent px-3 py-2 text-sm outline-none focus:border-primary dark:border-dark-3 dark:text-white"
        />
        <p className="mt-1 text-xs text-dark-6">
          Gõ để lọc theo: {searchKeys.join(", ")}.
          {searching ? " Đang lọc trên tối đa " + searchFetchSize + " bản ghi gần nhất." : null}
        </p>
      </div>

      {busy ? <p className="text-dark-6">Loading...</p> : null}
      {error ? <p className="mb-3 text-sm text-red">{error}</p> : null}
      {message ? <p className="mb-3 text-sm text-green">{message}</p> : null}

      <Table>
        <TableHeader>
          <TableRow className="border-none bg-[#F7F9FC] dark:bg-dark-2">
            {columns.map((column) => (
              <TableHead key={column} className="py-3 capitalize text-dark dark:text-white">
                {column}
              </TableHead>
            ))}
            <TableHead className="py-3 text-dark dark:text-white">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {displayRows.map((row, index) => (
            <TableRow key={index} className="border-[#eee] dark:border-dark-3">
              {columns.map((column) => (
                <TableCell key={column}>{String(row[column] ?? "-")}</TableCell>
              ))}
              <TableCell>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openModal({ type: "detail", row })}
                    className="rounded border border-stroke bg-transparent px-2.5 py-1 text-xs text-dark dark:border-dark-3 dark:text-white"
                  >
                    Chi tiết
                  </button>
                  <button
                    type="button"
                    onClick={() => openModal({ type: "update", row })}
                    className="rounded bg-primary px-2.5 py-1 text-xs text-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => openModal({ type: "delete", row })}
                    className="rounded bg-red px-2.5 py-1 text-xs text-white"
                  >
                    Delete
                  </button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stroke pt-4 dark:border-dark-3">
        <p className="text-sm text-dark-6">
          {displayTotalCount > 0 ? (
            <>
              Hiển thị{" "}
              <span className="font-medium text-dark dark:text-white">
                {displayPageIndex * pageSize + 1}
              </span>
              –
              <span className="font-medium text-dark dark:text-white">
                {Math.min((displayPageIndex + 1) * pageSize, Math.max(displayTotalCount, 0))}
              </span>{" "}
              / {displayTotalCount} bản ghi
            </>
          ) : (
            "Không có bản ghi."
          )}
        </p>
        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="crud-page-size"
              className="whitespace-nowrap text-sm text-dark-6"
            >
              Số dòng/trang
            </label>
            <select
              id="crud-page-size"
              value={pageSize}
              disabled={busy}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (!Number.isFinite(n) || n < 1) {
                  return;
                }
                setPageSize(n);
                setPage(0);
                setSearchPage(0);
              }}
              className="rounded-lg border border-stroke bg-transparent px-2 py-1.5 text-sm outline-none focus:border-primary disabled:opacity-50 dark:border-dark-3 dark:text-white"
            >
              {pageSizeSelectOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={goPrev}
              disabled={displayPageIndex <= 0 || busy}
              className="rounded-lg border border-stroke px-3 py-1.5 text-sm disabled:opacity-50 dark:border-dark-3"
            >
              Trước
            </button>
            {pageItems.map((item, idx) =>
              item === "ellipsis" ? (
                <span
                  key={`e-${idx}`}
                  className="px-1.5 text-sm text-dark-6"
                  aria-hidden
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => goToPage(item)}
                  disabled={busy}
                  className={
                    item === displayPageIndex
                      ? "min-w-[2rem] rounded-lg bg-primary px-2 py-1.5 text-sm font-medium text-white disabled:opacity-50"
                      : "min-w-[2rem] rounded-lg border border-stroke px-2 py-1.5 text-sm disabled:opacity-50 dark:border-dark-3"
                  }
                  aria-label={`Trang ${item + 1}`}
                  aria-current={item === displayPageIndex ? "page" : undefined}
                >
                  {item + 1}
                </button>
              ),
            )}
            <button
              type="button"
              onClick={goNext}
              disabled={displayPageIndex >= displayTotalPages - 1 || busy}
              className="rounded-lg border border-stroke px-3 py-1.5 text-sm disabled:opacity-50 dark:border-dark-3"
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      {modal && mounted
        ? createPortal(
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
              <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 dark:bg-gray-dark">
                {modal.type === "detail" ? (
                  <>
                    <h4 className="mb-4 text-lg font-semibold text-dark dark:text-white">
                      Chi tiết bản ghi
                    </h4>
                    <dl className="space-y-2 text-sm">
                      {Object.entries(modal.row).map(([key, val]) => (
                        <div
                          key={key}
                          className="flex flex-col gap-0.5 border-b border-stroke pb-2 last:border-b-0 dark:border-dark-3"
                        >
                          <dt className="font-medium capitalize text-dark-6">{key}</dt>
                          <dd className="break-all text-dark dark:text-white">
                            {val === null || val === undefined
                              ? "—"
                              : typeof val === "object"
                                ? JSON.stringify(val)
                                : String(val)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-6 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setModal(null)}
                        className="rounded-lg border border-stroke px-4 py-2 text-sm dark:border-dark-3"
                      >
                        Đóng
                      </button>
                    </div>
                  </>
                ) : modal.type === "delete" ? (
                  <>
                    <h4 className="mb-2 text-lg font-semibold text-dark dark:text-white">
                      {deleteConfig.title}
                    </h4>
                    <p className="mb-4 text-sm text-dark-6">
                      Bạn có chắc muốn xóa? Thao tác này không thể hoàn tác.
                    </p>
                    <form className="space-y-3" onSubmit={handleSubmit}>
                      <dl className="space-y-3">
                        {deleteConfig.fields.map((field) => (
                          <div key={field.name}>
                            <dt className="mb-1 text-sm font-medium text-dark dark:text-white">
                              {field.label}
                            </dt>
                            <dd className="rounded-lg border border-stroke bg-gray-2 px-3 py-2.5 text-sm text-dark dark:border-dark-3 dark:bg-dark-2 dark:text-white">
                              {formData[field.name] !== undefined &&
                              formData[field.name] !== ""
                                ? String(formData[field.name])
                                : "—"}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      <div className="flex items-center gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                        >
                          {submitting ? "Đang xử lý…" : deleteConfig.submitText}
                        </button>
                        <button
                          type="button"
                          onClick={() => setModal(null)}
                          className="rounded-lg border border-stroke px-4 py-2 text-sm dark:border-dark-3"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  </>
                ) : (
                  <>
                    <h4 className="mb-4 text-lg font-semibold text-dark dark:text-white">
                      {getConfig()?.title}
                    </h4>
                    <form className="space-y-3" onSubmit={handleSubmit}>
                      {getConfig()?.fields.map((field) => (
                        <div key={field.name}>
                          <label className="mb-1 block text-sm font-medium text-dark dark:text-white">
                            {field.label}
                          </label>
                          <input
                            type={field.inputType ?? "text"}
                            step={field.step}
                            className="w-full rounded-lg border border-stroke bg-transparent px-3 py-2.5 outline-none focus:border-primary dark:border-dark-3 dark:text-white"
                            required={field.required}
                            value={formData[field.name] ?? ""}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                [field.name]: e.target.value,
                              }))
                            }
                          />
                        </div>
                      ))}
                      <div className="flex items-center gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                        >
                          {submitting ? "Đang xử lý…" : getConfig()?.submitText}
                        </button>
                        <button
                          type="button"
                          onClick={() => setModal(null)}
                          className="rounded-lg border border-stroke px-4 py-2 text-sm dark:border-dark-3"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
