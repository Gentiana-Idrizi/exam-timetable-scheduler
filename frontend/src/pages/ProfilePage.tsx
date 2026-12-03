import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { api } from "../api/client";
import type { AuthUser, ProfileInput } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import PageHead from "../components/PageHead";
import { formatDateTime } from "../utils/slots";
import { t } from "../i18n";

const FACULTIES = [
  "Fakulteti i Inxhinierisë Elektrike dhe Kompjuterike",
  "Fakulteti i Inxhinierisë Mekanike",
  "Fakulteti i Inxhinierisë së Ndërtimit",
  "Fakulteti i Arkitekturës",
  "Fakulteti i Shkencave Matematike-Natyrore",
  "Fakulteti i Ekonomisë",
  "Fakulteti Juridik",
  "Fakulteti Filozofik",
  "Fakulteti i Filologjisë",
  "Fakulteti i Mjekësisë",
  "Fakulteti i Edukimit",
  "Fakulteti i Arteve",
  "Fakulteti i Bujqësisë dhe Veterinarisë",
  "Fakulteti i Edukimit Fizik dhe Sportit",
];
const PROGRAMS = [
  "Inxhinieri Kompjuterike",
  "Elektronikë, Automatikë dhe Robotikë",
  "Telekomunikacion",
  "Sistemet Elektroenergjetike",
];
const TITLES = ["Prof. Dr.", "Prof. Asoc. Dr.", "Prof. Ass. Dr.", "Dr. Sc.", "MSc.", "Ass."];
const DEPARTMENTS = ["Kompjuterikë", "Elektronikë", "Telekomunikacion", "Elektroenergjetikë", "Automatikë"];
const ROLE_LABEL = { admin: t("Administrata e fakultetit"), staff: t("Staf akademik"), student: t("Student") } as const;

type Form = Required<Omit<ProfileInput, "studyYear" | "studentCode">> & { studyYear: string; studentCode: string };

function toForm(p: AuthUser): Form {
  return {
    name: p.name ?? "",
    phone: p.phone ?? "",
    birthplace: p.birthplace ?? "",
    faculty: p.faculty ?? "",
    program: p.program ?? "",
    studyYear: p.studyYear ? String(p.studyYear) : "",
    academicTitle: p.academicTitle ?? "",
    department: p.department ?? "",
    studentCode: p.studentCode ?? "",
  };
}

function Field({ label, htmlFor, help, children }: { label: string; htmlFor: string; help?: ReactNode; children: ReactNode }) {
  return (
    <div className="row g-2 align-items-start mb-3">
      <label htmlFor={htmlFor} className="col-md-4 col-form-label text-md-end pe-md-4">{label}</label>
      <div className="col-md-8">
        {children}
        {help && <div className="form-text">{help}</div>}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .profile()
      .then(({ profile }) => {
        setProfile(profile);
        setForm(toForm(profile));
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  if (!profile || !form) {
    return (
      <>
        <PageHead title={t("Profili")} />
        <div className="app-content">
          {error ? <div className="alert alert-danger">{error}</div> : <span className="spinner-border text-maroon" />}
        </div>
      </>
    );
  }

  const isStudent = profile.role === "student";
  const set = (key: keyof Form) => (e: { target: { value: string } }) => {
    setForm({ ...form, [key]: e.target.value });
    setSaved(false);
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    const data: ProfileInput = {
      name: form.name,
      phone: form.phone,
      birthplace: form.birthplace,
      faculty: form.faculty,
      ...(isStudent
        ? { program: form.program, studyYear: form.studyYear ? Number(form.studyYear) : null, studentCode: form.studentCode || null }
        : { academicTitle: form.academicTitle, department: form.department }),
    };
    try {
      const res = await api.updateProfile(data);
      setProfile(res.profile);
      setForm(toForm(res.profile));
      updateUser(res.user);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Ruajtja dështoi."));
    } finally {
      setSaving(false);
    }
  }

  const initials = profile.name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  const displayName = !isStudent && profile.academicTitle ? `${profile.academicTitle} ${profile.name}` : profile.name;

  const facts: [string, ReactNode][] = isStudent
    ? [
        [t("ID-ja e studentit"), profile.studentCode ?? "–"],
        [t("Drejtimi"), profile.program ?? "–"],
        [t("Viti i studimeve"), profile.studyYear ? t("Viti {0}", [profile.studyYear]) : "–"],
        [t("Telefoni"), profile.phone ?? "–"],
        [t("Vendlindja"), profile.birthplace ?? "–"],
      ]
    : [
        [t("Roli"), ROLE_LABEL[profile.role]],
        [t("Departamenti"), profile.department ?? "–"],
        [t("Lëndët që ligjëroj"), profile.courses && profile.courses.length > 0 ? profile.courses.join(", ") : "–"],
        [t("Telefoni"), profile.phone ?? "–"],
        [t("Vendlindja"), profile.birthplace ?? "–"],
      ];

  return (
    <>
      <PageHead title={t("Profili")} />
      <div className="app-content">
        <div className="row g-4">
          <div className="col-xl-4">
            <div className="card profile-card">
              <div className="card-body text-center p-4">
                <div className="profile-card__avatar">{initials}</div>
                <h2 className="h4 mb-1">{displayName}</h2>
                <div className="text-body-secondary">{isStudent ? profile.studentCode ?? t("ID e palidhur") : ROLE_LABEL[profile.role]}</div>
                <div className="text-body-secondary small mt-1">{profile.faculty ?? t("Fakulteti nuk është plotësuar")}</div>
              </div>
              <ul className="list-group list-group-flush">
                <li className="list-group-item px-4 py-3">
                  <div className="fw-semibold">{t("Email zyrtar")}</div>
                  <div className="text-body-secondary text-break">{profile.email}</div>
                </li>
                {facts.map(([label, value]) => (
                  <li className="list-group-item px-4 py-3" key={label}>
                    <div className="fw-semibold">{label}</div>
                    <div className="text-body-secondary">{value}</div>
                  </li>
                ))}
                <li className="list-group-item px-4 py-3">
                  <div className="fw-semibold">{t("Llogaria e krijuar")}</div>
                  <div className="text-maroon">{formatDateTime(profile.createdAt)}</div>
                </li>
              </ul>
            </div>
          </div>

          <div className="col-xl-8">
            <form className="card" onSubmit={handleSubmit}>
              <div className="card-head">
                <i className="bi bi-person-vcard" />
                <h2>{isStudent ? t("Profili i studentit") : t("Profili i stafit")}</h2>
              </div>
              <div className="card-body p-4">
                <Field label={t("Emri dhe mbiemri")} htmlFor="p-name">
                  <input id="p-name" className="form-control" value={form.name} onChange={set("name")} required />
                </Field>
                <Field label={t("Email zyrtar")} htmlFor="p-email" help={t("Email-i zyrtar nuk mund të ndryshohet.")}>
                  <input id="p-email" className="form-control" value={profile.email} readOnly disabled />
                </Field>

                {isStudent ? (
                  <>
                    <Field label={t("ID-ja e studentit")} htmlFor="p-code" help={t("Si në SEMS, p.sh. 200719100024. Përdoret për “Provimet e mia”.")}>
                      <input id="p-code" className="form-control" inputMode="numeric" value={form.studentCode}
                        onChange={(e) => set("studentCode")({ target: { value: e.target.value.replace(/\s/g, "") } })} />
                    </Field>
                    <Field label={t("Drejtimi")} htmlFor="p-program">
                      <input id="p-program" className="form-control" list="programs" value={form.program} onChange={set("program")}
                        placeholder={t("p.sh. Inxhinieri Kompjuterike")} />
                    </Field>
                    <Field label={t("Viti i studimeve")} htmlFor="p-year">
                      <select id="p-year" className="form-select" value={form.studyYear} onChange={set("studyYear")}>
                        <option value="">–</option>
                        {[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>{t("Viti")} {y}</option>)}
                      </select>
                    </Field>
                  </>
                ) : (
                  <>
                    <Field label={t("Titulli akademik")} htmlFor="p-title">
                      <input id="p-title" className="form-control" list="titles" value={form.academicTitle} onChange={set("academicTitle")}
                        placeholder={t("p.sh. Prof. Asoc. Dr.")} />
                    </Field>
                    <Field label={t("Departamenti")} htmlFor="p-dept">
                      <input id="p-dept" className="form-control" list="departments" value={form.department} onChange={set("department")} />
                    </Field>
                  </>
                )}

                <Field label={t("Fakulteti")} htmlFor="p-faculty">
                  <input id="p-faculty" className="form-control" list="faculties" value={form.faculty} onChange={set("faculty")}
                    placeholder={t("Fakulteti i Inxhinierisë Elektrike dhe Kompjuterike")} />
                </Field>
                <Field label={t("Telefoni")} htmlFor="p-phone" help={t("Formati: +383 pa hapësira + 8 shifra (p.sh. +38344123456).")}>
                  <input id="p-phone" className="form-control" type="tel" value={form.phone} onChange={set("phone")} />
                </Field>
                <Field label={t("Vendlindja")} htmlFor="p-birthplace">
                  <input id="p-birthplace" className="form-control" value={form.birthplace} onChange={set("birthplace")} />
                </Field>

                <datalist id="faculties">{FACULTIES.map((f) => <option key={f} value={f} />)}</datalist>
                <datalist id="programs">{PROGRAMS.map((p) => <option key={p} value={p} />)}</datalist>
                <datalist id="titles">{TITLES.map((t) => <option key={t} value={t} />)}</datalist>
                <datalist id="departments">{DEPARTMENTS.map((d) => <option key={d} value={d} />)}</datalist>

                {error && <div className="alert alert-danger small">{error}</div>}
                {saved && <div className="alert alert-success small"><i className="bi bi-check-circle me-1" />{t("Profili u përditësua.")}</div>}

                <div className="small text-body-secondary">
                  <i className="bi bi-lock me-1" />{t("Telefoni dhe vendlindja janë opsionalë dhe i shihni vetëm ju.")}
                </div>
              </div>
              <div className="card-footer bg-transparent px-4 py-3 d-flex gap-2 justify-content-md-end">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <span className="spinner-border spinner-border-sm" /> : t("Modifiko")}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => { setForm(toForm(profile)); setError(null); setSaved(false); }}>
                  {t("Anulo")}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
