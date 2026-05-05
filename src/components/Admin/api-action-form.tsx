"use client";

import { useState } from "react";

type Field = {
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
};

type Props = {
  title: string;
  endpoint: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  fields: Field[];
  submitText: string;
};

export function ApiActionForm({
  title,
  endpoint,
  method,
  fields,
  submitText,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [formData, setFormData] = useState<Record<string, string>>(
    fields.reduce((acc, field) => ({ ...acc, [field.name]: "" }), {}),
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin-proxy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          endpoint,
          method,
          payload: formData,
        }),
      });

      const result = (await response.json()) as {
        body?: string;
        error?: string;
        status?: number;
      };
      const safeMessage = result.body
        ? result.body.slice(0, 300)
        : result.error || "Success";

      if (!response.ok) {
        setError(`${result.status ?? response.status} - ${safeMessage}`);
        return;
      }

      setMessage(`Success: ${safeMessage}`);
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Unknown error";
      setError(reason);
    } finally {
      setLoading(false);
    }
  };

  return (
    
    <div className="rounded-[10px] border border-stroke bg-white p-5 shadow-1 dark:border-dark-3 dark:bg-gray-dark">
      <h3 className="mb-4 text-lg font-semibold text-dark dark:text-white">
        {title}
      </h3>

      <form className="space-y-3" onSubmit={handleSubmit}>
        {fields.map((field) => (
          <div key={field.name}>
            <label className="mb-1 block text-sm font-medium text-dark dark:text-white">
              {field.label}
            </label>
            <input
              className="w-full rounded-lg border border-stroke bg-transparent px-3 py-2.5 text-sm outline-none focus:border-primary dark:border-dark-3 dark:text-white"
              value={formData[field.name] ?? ""}
              placeholder={field.placeholder}
              required={field.required}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  [field.name]: e.target.value,
                }))
              }
            />
          </div>
        ))}

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {loading ? "Processing..." : submitText}
        </button>

        {message ? <p className="text-sm text-green">{message}</p> : null}
        {error ? <p className="text-sm text-red">{error}</p> : null}
      </form>
    </div>
  );
}
