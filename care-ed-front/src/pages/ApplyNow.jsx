import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  User, MapPin, GraduationCap, Upload, CheckCircle, Loader2, Send, X, AlertCircle, ClipboardList, FileText
} from "lucide-react";
import useCareEdData from "../hooks/useCareEdData";
import { applicationsAPI } from "../services/api";
import { COUNTRIES, PROVINCES } from "../data/countries";

// Field set, order, labels and options follow the reference application form.

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
const SALUTATIONS = ["Mr", "Miss.", "Mrs.", "Ms.", "Dr."];
const GENDERS = ["Male", "Female", "Unknown", "Other"];
const EDUCATION_LEVELS = ["University", "College", "High School", "Other", "Trade"];
const MAX_FILE_MB = 10;
const ACCEPT = ".jpg,.jpeg,.png,.webp,.pdf";

// Document types offered in the "select the document type" dropdown
const DOC_TYPES = [
  { key: "hsDiploma", label: "HS Diploma" },
  { key: "nursingLicence", label: "Nursing License" },
  { key: "photo", label: "Photo" }
];

const emptyDate = { month: "", day: "", year: "" };

const initialForm = {
  employerDirected: "", salutation: "", firstName: "", lastName: "", email: "",
  homePhone: "", mobilePhone: "", gender: "", dateOfBirth: emptyDate, sin: "",
  hasNursingLicence: "", nursingLicenceNumber: "", nursingLicenceProvince: "",
  country: "Canada", address1: "", address2: "", city: "", province: "", postalCode: "",
  programId: "", startYear: "", startMonth: "", highSchoolGradDate: emptyDate, educationLevel: ""
};

// {month:"6", day:"15", year:"1995"} -> "1995-06-15" ("" until all three are chosen)
const toIsoDate = ({ month, day, year }) =>
  month && day && year ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}` : "";
const isPartialDate = (d) => [d.month, d.day, d.year].some(Boolean) && !toIsoDate(d);
const daysInMonth = (month, year) => new Date(Number(year) || 2000, Number(month) || 1, 0).getDate();

// ---------- Presentational helpers ----------
const inputCls = (hasError) =>
  `w-full px-4 py-3 rounded-xl border bg-white text-gray-800 outline-none transition-all focus:ring-2 focus:ring-secondary/40 focus:border-secondary ${
    hasError ? "border-red-400" : "border-gray-300"
  }`;

const Field = ({ label, required, error, children, className = "" }) => (
  <div className={className}>
    <label className="block text-sm font-medium text-gray-700 mb-1.5">
      {label}{required && <span className="text-primary">*</span>}
    </label>
    {children}
    {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
  </div>
);

const Section = ({ icon: Icon, title, subtitle, children }) => (
  <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 sm:p-8">
    <div className="flex items-start gap-3 mb-6 pb-4 border-b border-gray-100">
      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
        <Icon size={20} />
      </div>
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-primary">{title}</h2>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">{children}</div>
  </section>
);

// Month / Day / Year dropdowns
const DateSelect = ({ name, value, onChange, years, hasError, labels }) => {
  const maxDay = daysInMonth(value.month, value.year);
  // Three selects share one column, so use tighter side padding than other inputs
  const dateCls = inputCls(hasError).replace("px-4", "px-3");
  const update = (part) => (e) => {
    const next = { ...value, [part]: e.target.value };
    // Drop a day that no longer exists in the chosen month/year (e.g. Feb 30)
    if (next.day && Number(next.day) > daysInMonth(next.month, next.year)) next.day = "";
    onChange(next);
  };
  return (
    <div className="grid grid-cols-[1.4fr_1fr_1.1fr] gap-2">
      <select name={name} aria-label={labels[0]} value={value.month} onChange={update("month")} className={dateCls}>
        <option value="">{labels[0]}</option>
        {MONTHS.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
      </select>
      <select aria-label={labels[1]} value={value.day} onChange={update("day")} className={dateCls}>
        <option value="">{labels[1]}</option>
        {Array.from({ length: maxDay }, (_, i) => String(i + 1)).map((d) => <option key={d} value={d}>{d}</option>)}
      </select>
      <select aria-label={labels[2]} value={value.year} onChange={update("year")} className={dateCls}>
        <option value="">{labels[2]}</option>
        {years.map((y) => <option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );
};

function ApplyNow() {
  const [searchParams] = useSearchParams();
  const { programsSection, loading: programsLoading } = useCareEdData();

  const programs = useMemo(
    () => (programsSection?.items || [])
      .filter((p) => p?.id?.trim() && p?.title)
      .map((p) => ({ id: p.id.trim(), title: p.title })),
    [programsSection]
  );

  const [form, setForm] = useState(() => ({ ...initialForm, programId: searchParams.get("program") || "" }));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [success, setSuccess] = useState(false);
  const topRef = useRef(null);

  // Document upload widget: pick type -> pick file -> click Upload (one at a time)
  const [docType, setDocType] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [documents, setDocuments] = useState({}); // { [docTypeKey]: File }
  const [docError, setDocError] = useState(null);
  const fileInputRef = useRef(null);

  const thisYear = new Date().getFullYear();
  // Same ranges as the reference form
  const birthYears = Array.from({ length: 67 }, (_, i) => String(thisYear - 10 - i));
  const gradYears = Array.from({ length: thisYear + 13 - 1970 + 1 }, (_, i) => String(thisYear + 13 - i));
  const startYears = Array.from({ length: 7 }, (_, i) => String(thisYear + i));

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const setDate = (field) => (next) => {
    setForm((f) => ({ ...f, [field]: next }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const handleDocUpload = () => {
    setDocError(null);
    if (!docType) return setDocError("1. Please select the document type.");
    if (!pendingFile) return setDocError("2. Please select the document on your computer.");
    if (pendingFile.size > MAX_FILE_MB * 1024 * 1024) return setDocError(`File must be ${MAX_FILE_MB}MB or smaller.`);
    setDocuments((d) => ({ ...d, [docType]: pendingFile }));
    setPendingFile(null);
    setDocType("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeDoc = (key) => setDocuments((d) => {
    const next = { ...d };
    delete next[key];
    return next;
  });

  const validate = () => {
    const e = {};
    const req = (k, msg) => { if (!String(form[k] ?? "").trim()) e[k] = msg; };
    req("firstName", "First name is required");
    req("lastName", "Last name is required");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = "Enter a valid e-mail address";
    req("homePhone", "Home phone is required");
    req("mobilePhone", "Mobile is required");
    req("gender", "Please select a gender");
    if (!toIsoDate(form.dateOfBirth)) e.dateOfBirth = "Please select birth date month, day and year";
    if (!/^\d{9}$/.test(form.sin.replace(/[\s-]/g, ""))) e.sin = "SIN must be 9 digits";
    req("country", "Country is required");
    req("programId", "Please choose a program of interest");
    if (isPartialDate(form.highSchoolGradDate)) e.highSchoolGradDate = "Please select month, day and year (or leave all blank)";
    req("educationLevel", "Please select your highest level of completed education");
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setSubmitError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const first = document.querySelector(`[name="${Object.keys(e)[0]}"]`);
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.focus?.({ preventScroll: true });
      return;
    }

    const program = programs.find((p) => p.id === form.programId);
    const payload = {
      ...form,
      dateOfBirth: toIsoDate(form.dateOfBirth),
      highSchoolGradDate: toIsoDate(form.highSchoolGradDate),
      programTitle: program?.title || form.programId,
      // Submitting the form is the consent (statement shown above the button)
      consent: "true"
    };
    const fd = new FormData();
    Object.entries(payload).forEach(([k, v]) => fd.append(k, v));
    Object.entries(documents).forEach(([k, file]) => fd.append(k, file));

    setSubmitting(true);
    try {
      await applicationsAPI.submitFull(fd);
      setSuccess(true);
      topRef.current?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      setSubmitError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={topRef} className="bg-gray-50 min-h-screen">
      {/* Hero */}
      <section className="bg-gradient-to-r from-primary-dark to-primary text-white py-14 sm:py-20">
        {/* .container-custom sets padding/max-width in unlayered CSS, which beats
            Tailwind utilities on the same element — so spacing lives on wrappers. */}
        <div className="container-custom">
          <div className="text-center">
            <p className="uppercase tracking-widest text-secondary-light text-sm font-semibold mb-3">Admissions</p>
            <h1 className="text-3xl sm:text-5xl font-bold mb-4">Student Application Form</h1>
            <p className="text-white/85 max-w-2xl mx-auto">
              Take the first step toward your healthcare career. Complete the form below and our
              admissions team will contact you about the next steps.
            </p>
          </div>
        </div>
      </section>

      <div className="container-custom">
        <div className="max-w-5xl mx-auto py-10 sm:py-14">
          {success ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 sm:p-12 text-center">
              <CheckCircle size={64} className="mx-auto text-green-600 mb-4" />
              <h2 className="text-2xl sm:text-3xl font-bold text-primary mb-3">Application Submitted!</h2>
              <p className="text-gray-600 max-w-xl mx-auto mb-8">
                Thank you, {form.firstName}. We have received your application. Our admissions team will
                contact you at <span className="font-medium">{form.email}</span> soon.
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-primary to-primary-dark text-white px-8 py-3 rounded-full font-semibold shadow-lg shadow-primary/30"
              >
                Back to Home
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6 sm:space-y-8">
              <p className="text-sm text-gray-500">
                Fields marked with <span className="text-primary font-semibold">*</span> are required.
              </p>

              {/* ---------- Applicant Information ---------- */}
              <Section icon={User} title="Applicant Information">
                <Field label="Did your employer direct you to fill out an application form?" className="sm:col-span-2">
                  <select name="employerDirected" value={form.employerDirected} onChange={set("employerDirected")} className={inputCls()}>
                    <option value="">Select…</option>
                    <option>Yes</option>
                    <option>No</option>
                  </select>
                </Field>

                <Field label="Salutation:">
                  <select name="salutation" value={form.salutation} onChange={set("salutation")} className={inputCls()}>
                    <option value="">&lt;--Select--&gt;</option>
                    {SALUTATIONS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="First Name:" required error={errors.firstName}>
                  <input name="firstName" value={form.firstName} onChange={set("firstName")} autoComplete="given-name" className={inputCls(errors.firstName)} />
                </Field>
                <Field label="Last Name:" required error={errors.lastName}>
                  <input name="lastName" value={form.lastName} onChange={set("lastName")} autoComplete="family-name" className={inputCls(errors.lastName)} />
                </Field>
                <Field label="E-Mail:" required error={errors.email}>
                  <input type="email" name="email" value={form.email} onChange={set("email")} autoComplete="email" className={inputCls(errors.email)} />
                </Field>
                <Field label="Home Phone:" required error={errors.homePhone}>
                  <input type="tel" name="homePhone" value={form.homePhone} onChange={set("homePhone")} autoComplete="tel" className={inputCls(errors.homePhone)} />
                </Field>
                <Field label="Mobile:" required error={errors.mobilePhone}>
                  <input type="tel" name="mobilePhone" value={form.mobilePhone} onChange={set("mobilePhone")} autoComplete="tel" className={inputCls(errors.mobilePhone)} />
                </Field>
                <Field label="Gender" required error={errors.gender}>
                  <select name="gender" value={form.gender} onChange={set("gender")} className={inputCls(errors.gender)}>
                    <option value="">Select…</option>
                    {GENDERS.map((g) => <option key={g}>{g}</option>)}
                  </select>
                </Field>
                <Field label="Birth Date:" required error={errors.dateOfBirth}>
                  <DateSelect
                    name="dateOfBirth"
                    value={form.dateOfBirth}
                    onChange={setDate("dateOfBirth")}
                    years={birthYears}
                    hasError={errors.dateOfBirth}
                    labels={["Month", "Day", "Year"]}
                  />
                </Field>
                <Field label="SIN - do not input a fake number" required error={errors.sin}>
                  <input name="sin" inputMode="numeric" maxLength={11} placeholder="123 456 789" value={form.sin} onChange={set("sin")} autoComplete="off" className={inputCls(errors.sin)} />
                </Field>
                <Field label="Do you hold a current Nursing Licence?">
                  <select name="hasNursingLicence" value={form.hasNursingLicence} onChange={set("hasNursingLicence")} className={inputCls()}>
                    <option value="">Select…</option>
                    <option>Yes</option>
                    <option>No</option>
                  </select>
                </Field>
                <Field label="Nursing License Number">
                  <input name="nursingLicenceNumber" value={form.nursingLicenceNumber} onChange={set("nursingLicenceNumber")} className={inputCls()} />
                </Field>
                <Field label="Nursing License Province">
                  <input name="nursingLicenceProvince" value={form.nursingLicenceProvince} onChange={set("nursingLicenceProvince")} className={inputCls()} />
                </Field>

                {/* Documents — same flow as the reference: type -> file -> Upload, one at a time */}
                <div className="sm:col-span-2 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
                  <p className="text-sm font-semibold text-gray-800 mb-2">Please upload and attach:</p>
                  <ul className="list-disc pl-5 text-sm text-gray-700 space-y-0.5 mb-4">
                    <li>Nursing License if applicable</li>
                    <li>if under the age of 21, upload your highschool diploma</li>
                    <li>A passport sized photo</li>
                  </ul>
                  <div className="text-sm text-gray-700 bg-white border border-secondary/30 rounded-lg p-3 mb-4">
                    <p className="font-semibold text-primary">****Important</p>
                    <p>1. select the document type</p>
                    <p>2. select the document on your computer</p>
                    <p>3. click upload.</p>
                    <p className="mt-1">This must be done for each document you wish to upload - one at a time.</p>
                  </div>

                  <p className="text-sm font-medium text-gray-700 mb-1.5">Documents</p>
                  <div className="grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-3">
                    <select aria-label="Document type" value={docType} onChange={(e) => setDocType(e.target.value)} className={inputCls()}>
                      <option value="">Document type…</option>
                      {DOC_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                    </select>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={ACCEPT}
                      onChange={(e) => setPendingFile(e.target.files?.[0] || null)}
                      className="w-full text-sm text-gray-700 bg-white border border-gray-300 rounded-xl px-3 py-2.5 file:mr-3 file:px-4 file:py-1.5 file:rounded-lg file:border-0 file:bg-secondary/10 file:text-secondary file:font-medium hover:file:bg-secondary/20"
                    />
                    <button
                      type="button"
                      onClick={handleDocUpload}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-secondary hover:bg-secondary-dark text-white font-semibold transition-colors"
                    >
                      <Upload size={16} /> Upload
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">JPG, PNG, WEBP or PDF, up to {MAX_FILE_MB}MB each.</p>
                  {docError && <p className="text-xs text-red-600 mt-1">{docError}</p>}

                  {Object.keys(documents).length > 0 && (
                    <ul className="mt-4 space-y-2">
                      {DOC_TYPES.filter((t) => documents[t.key]).map((t) => (
                        <li key={t.key} className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-green-300 bg-green-50 text-sm">
                          <span className="flex items-center gap-2 min-w-0 text-green-800">
                            <FileText size={16} className="shrink-0" />
                            <span className="font-semibold shrink-0">{t.label}:</span>
                            <span className="truncate">{documents[t.key].name}</span>
                          </span>
                          <button type="button" onClick={() => removeDoc(t.key)} className="p-1 rounded-lg hover:bg-green-100 text-green-800" aria-label={`Remove ${t.label}`}>
                            <X size={16} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <Field label="Country:" required error={errors.country}>
                  <select name="country" value={form.country} onChange={set("country")} className={inputCls(errors.country)}>
                    <option value="">Select…</option>
                    {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
              </Section>

              {/* ---------- Address in Canada ---------- */}
              <Section icon={MapPin} title="Address in Canada">
                <Field label="Address1:">
                  <input name="address1" value={form.address1} onChange={set("address1")} autoComplete="address-line1" className={inputCls()} />
                </Field>
                <Field label="Address2:">
                  <input name="address2" value={form.address2} onChange={set("address2")} autoComplete="address-line2" className={inputCls()} />
                </Field>
                <Field label="City:">
                  <input name="city" value={form.city} onChange={set("city")} autoComplete="address-level2" className={inputCls()} />
                </Field>
                <Field label="Province/State:">
                  <select name="province" value={form.province} onChange={set("province")} className={inputCls()}>
                    <option value="">Select…</option>
                    {PROVINCES.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </Field>
                <Field label="Postal/ZipCode:">
                  <input name="postalCode" value={form.postalCode} onChange={set("postalCode")} autoComplete="postal-code" className={inputCls()} />
                </Field>
              </Section>

              {/* ---------- Program Information ---------- */}
              <Section icon={GraduationCap} title="Program Information">
                <Field label="Program of Interest?" required error={errors.programId} className="sm:col-span-2">
                  <select name="programId" value={form.programId} onChange={set("programId")} className={inputCls(errors.programId)} disabled={programsLoading && !programs.length}>
                    <option value="">{programsLoading && !programs.length ? "Loading programs…" : "Program of Interest?*"}</option>
                    {programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </Field>
                <div className="sm:col-span-2 -mb-2">
                  <p className="text-sm font-medium text-gray-700">What is your desired start Year and Month.</p>
                  <p className="text-sm text-gray-500">We will confirm your actual start date based on the registration process completion.</p>
                </div>
                <Field label="Expected Start Year">
                  <select name="startYear" value={form.startYear} onChange={set("startYear")} className={inputCls()}>
                    <option value="">Expected Start Year</option>
                    {startYears.map((y) => <option key={y}>{y}</option>)}
                  </select>
                </Field>
                <Field label="Expected Start Month">
                  <select name="startMonth" value={form.startMonth} onChange={set("startMonth")} className={inputCls()}>
                    <option value="">Expected Start Month</option>
                    {MONTHS.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </Field>
              </Section>

              {/* ---------- Additional Information ---------- */}
              <Section icon={ClipboardList} title="Additional Information">
                <Field label="High School Grad Date" error={errors.highSchoolGradDate}>
                  <DateSelect
                    name="highSchoolGradDate"
                    value={form.highSchoolGradDate}
                    onChange={setDate("highSchoolGradDate")}
                    years={gradYears}
                    hasError={errors.highSchoolGradDate}
                    labels={["Month", "Day", "Year"]}
                  />
                </Field>
                <Field label="Highest Level of Completed Education" required error={errors.educationLevel}>
                  <select name="educationLevel" value={form.educationLevel} onChange={set("educationLevel")} className={inputCls(errors.educationLevel)}>
                    <option value="">Select…</option>
                    {EDUCATION_LEVELS.map((l) => <option key={l}>{l}</option>)}
                  </select>
                </Field>
              </Section>

              {/* ---------- Consent + submit ---------- */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 sm:p-8 space-y-5">
                <p className="text-sm text-gray-700">
                  By submitting this form, I agree that Care-Ed Learning Center may call, text and/or email me
                  about their educational services
                </p>

                {submitError && (
                  <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    {submitError}
                  </div>
                )}
                {Object.values(errors).some(Boolean) && !submitError && (
                  <p className="text-sm text-red-600">Please fix the highlighted fields above.</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-primary-dark hover:from-primary-dark hover:to-primary text-white px-12 py-4 rounded-full font-semibold shadow-lg shadow-primary/30 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  {submitting ? "Submitting…" : "Submit"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default ApplyNow;
