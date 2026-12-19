"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, ClipboardPaste, Loader2 } from "lucide-react";
import { HOURS_PER_DAY } from "@/config/params";
import {
  DEFAULT_TEMPLATE_ID,
  TRAFFIC_TEMPLATES,
  getTemplateById,
  type TemplateId,
} from "@/config/templates";
import {
  parseRpsText,
  validateWorkloadInput,
  type FieldErrors,
  type WorkloadInput,
} from "@/lib/validation";
import { formatHour } from "@/lib/format";

interface WorkloadFormProps {
  onEstimate: (input: WorkloadInput) => Promise<void>;
  loading: boolean;
  initialInput?: WorkloadInput;
}

export function getDefaultWorkloadInput(): WorkloadInput {
  return {
    users: 100,
    rps: [...getTemplateById(DEFAULT_TEMPLATE_ID).rps],
    storageGb: 100,
    dataOutGb: 200,
    needsOsControl: false,
    dataMustStayOnCampus: false,
    sharedWithColleges: false,
    readyMadeSoftwareEnough: false,
  };
}

export function WorkloadForm({ onEstimate, loading, initialInput }: WorkloadFormProps) {
  const defaults = initialInput ?? getDefaultWorkloadInput();

  const [users, setUsers] = useState<string>(String(defaults.users));
  const [storageGb, setStorageGb] = useState<string>(String(defaults.storageGb));
  const [dataOutGb, setDataOutGb] = useState<string>(String(defaults.dataOutGb));
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId | "custom">(
    initialInput ? "custom" : DEFAULT_TEMPLATE_ID,
  );
  const [rpsStrings, setRpsStrings] = useState<string[]>(defaults.rps.map(String));
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState(defaults.rps.join(", "));
  const [pasteError, setPasteError] = useState<string | null>(null);

  const [needsOsControl, setNeedsOsControl] = useState(defaults.needsOsControl);
  const [dataMustStayOnCampus, setDataMustStayOnCampus] = useState(
    defaults.dataMustStayOnCampus,
  );
  const [sharedWithColleges, setSharedWithColleges] = useState(defaults.sharedWithColleges);
  const [readyMadeSoftwareEnough, setReadyMadeSoftwareEnough] = useState(
    defaults.readyMadeSoftwareEnough,
  );

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  function handleTemplateChange(value: string) {
    if (value === "custom") {
      setSelectedTemplate("custom");
      return;
    }
    const template = getTemplateById(value as TemplateId);
    setSelectedTemplate(template.id);
    setRpsStrings(template.rps.map(String));
    setPasteText(template.rps.join(", "));
    setPasteError(null);
    setFieldErrors((prev) => ({ ...prev, rps: undefined }));
  }

  function handleHourChange(index: number, value: string) {
    setSelectedTemplate("custom");
    setRpsStrings((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    setFieldErrors((prev) => ({ ...prev, rps: undefined }));
  }

  function handleApplyPaste() {
    const parsed = parseRpsText(pasteText);
    if (parsed.error) {
      setPasteError(parsed.error);
      return;
    }
    setPasteError(null);
    setSelectedTemplate("custom");
    setRpsStrings(parsed.values.map(String));
    setPasteMode(false);
    setFieldErrors((prev) => ({ ...prev, rps: undefined }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsedRps = rpsStrings.map((raw) => (raw.trim() === "" ? Number.NaN : Number(raw)));
    const candidate = {
      users: users.trim() === "" ? Number.NaN : Number(users),
      rps: parsedRps,
      storageGb: storageGb.trim() === "" ? Number.NaN : Number(storageGb),
      dataOutGb: dataOutGb.trim() === "" ? Number.NaN : Number(dataOutGb),
      needsOsControl,
      dataMustStayOnCampus,
      sharedWithColleges,
      readyMadeSoftwareEnough,
    };

    const validation = validateWorkloadInput(candidate);
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors);
      setFormError(validation.error);
      return;
    }

    setFieldErrors({});
    await onEstimate(validation.value);
  }

  const activeTemplateObj =
    selectedTemplate === "custom" ? null : getTemplateById(selectedTemplate);

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      noValidate
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Workload Profile</h2>
          <p className="text-sm text-slate-500">
            Enter your expected demand and constraints to compare cloud models.
          </p>
        </div>
      </div>

      {/* Numeric core fields */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="users" className="block text-sm font-medium text-slate-700">
            Number of users
          </label>
          <input
            id="users"
            type="number"
            min={1}
            step={1}
            value={users}
            onChange={(e) => {
              setUsers(e.target.value);
              setFieldErrors((prev) => ({ ...prev, users: undefined }));
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
          {fieldErrors.users && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.users}</p>
          )}
        </div>

        <div>
          <label htmlFor="storageGb" className="block text-sm font-medium text-slate-700">
            Storage (GB)
          </label>
          <input
            id="storageGb"
            type="number"
            min={0}
            step="any"
            value={storageGb}
            onChange={(e) => {
              setStorageGb(e.target.value);
              setFieldErrors((prev) => ({ ...prev, storageGb: undefined }));
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
          {fieldErrors.storageGb && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.storageGb}</p>
          )}
        </div>

        <div>
          <label htmlFor="dataOutGb" className="block text-sm font-medium text-slate-700">
            Data transfer out (GB / month)
          </label>
          <input
            id="dataOutGb"
            type="number"
            min={0}
            step="any"
            value={dataOutGb}
            onChange={(e) => {
              setDataOutGb(e.target.value);
              setFieldErrors((prev) => ({ ...prev, dataOutGb: undefined }));
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
          {fieldErrors.dataOutGb && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.dataOutGb}</p>
          )}
        </div>
      </div>

      {/* Traffic curve section */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[220px]">
            <label htmlFor="template" className="block text-sm font-medium text-slate-700">
              24-hour traffic curve (req/s)
            </label>
            <select
              id="template"
              value={selectedTemplate}
              onChange={(e) => handleTemplateChange(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            >
              {TRAFFIC_TEMPLATES.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
              <option value="custom">Custom (24 values)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setPasteText(rpsStrings.join(", "));
              setPasteError(null);
              setPasteMode((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            {pasteMode ? "Edit hourly grid" : "Paste 24 values"}
          </button>
        </div>

        {activeTemplateObj && (
          <p className="mt-2 text-xs text-slate-500">{activeTemplateObj.description}</p>
        )}

        {pasteMode ? (
          <div className="mt-3">
            <textarea
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste exactly 24 non-negative numbers separated by commas, spaces, or newlines"
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 font-mono text-xs text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
            {pasteError && <p className="mt-1 text-xs text-rose-600">{pasteError}</p>}
            <button
              type="button"
              onClick={handleApplyPaste}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Apply {HOURS_PER_DAY} values
            </button>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
            {rpsStrings.map((val, h) => (
              <label key={h} className="flex flex-col">
                <span className="text-[11px] font-medium text-slate-500">{formatHour(h)}</span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  aria-label={`Hour ${h} req/s`}
                  value={val}
                  onChange={(e) => handleHourChange(h, e.target.value)}
                  className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-200"
                />
              </label>
            ))}
          </div>
        )}

        {fieldErrors.rps && <p className="mt-2 text-xs text-rose-600">{fieldErrors.rps}</p>}
      </div>

      {/* Constraints & optional flags */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 transition hover:border-teal-300">
          <input
            type="checkbox"
            checked={needsOsControl}
            onChange={(e) => setNeedsOsControl(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
          />
          <span>
            <span className="block text-sm font-medium text-slate-900">
              Needs OS-level control
            </span>
            <span className="block text-xs text-slate-500">
              Requires root VM access, custom kernels, or system packages (favours IaaS).
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 transition hover:border-teal-300">
          <input
            type="checkbox"
            checked={dataMustStayOnCampus}
            onChange={(e) => setDataMustStayOnCampus(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
          />
          <span>
            <span className="block text-sm font-medium text-slate-900">
              Data must stay on campus
            </span>
            <span className="block text-xs text-slate-500">
              Strict residency rules (favours Private, or Hybrid when traffic is spiky).
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-dashed border-slate-300 p-3 transition hover:border-teal-300">
          <input
            type="checkbox"
            checked={sharedWithColleges}
            onChange={(e) => setSharedWithColleges(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
          />
          <span>
            <span className="block text-sm font-medium text-slate-900">
              Shared with other colleges/clubs{" "}
              <span className="text-xs font-normal text-slate-400">(optional)</span>
            </span>
            <span className="block text-xs text-slate-500">
              Suggests a Community cloud shared across partner institutions.
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-dashed border-slate-300 p-3 transition hover:border-teal-300">
          <input
            type="checkbox"
            checked={readyMadeSoftwareEnough}
            onChange={(e) => setReadyMadeSoftwareEnough(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
          />
          <span>
            <span className="block text-sm font-medium text-slate-900">
              Ready-made software is enough{" "}
              <span className="text-xs font-normal text-slate-400">(optional)</span>
            </span>
            <span className="block text-xs text-slate-500">
              No custom backend code needed; standard SaaS fits if OS control is off.
            </span>
          </span>
        </label>
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Calculating..." : "Analyze workload"}
        </button>
      </div>
    </form>
  );
}
