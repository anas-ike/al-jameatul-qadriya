import {
  Activity, AlertTriangle, ArrowLeft, Bell, ChevronRight, FileText, FolderKanban, Globe2, ImagePlus,
  LayoutDashboard, LogOut, Mail, Megaphone, Menu, MessageSquare, Plus, Save, ScrollText,
  Settings, ShieldCheck, Trash2, Users, Wrench, X, Youtube,
} from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

type RecordValue = Record<string, unknown>;
type Language = "en" | "ur" | "ar";

const navigation = [
  ["/admin/dashboard", "Overview", LayoutDashboard],
  ["/admin/alerts", "Alerts", Bell],
  ["/admin/content", "Website content", FileText],
  ["/admin/gallery", "Gallery", ImagePlus],
  ["/admin/teachers", "Teachers", Users],
  ["/admin/events", "Events", FolderKanban],
  ["/admin/live", "Live", Youtube],
  ["/admin/announcements", "Announcements", Megaphone],
  ["/admin/maintenance", "Maintenance", Wrench],
  ["/admin/messages", "Contact messages", MessageSquare],
  ["/admin/email", "Email settings", Mail],
  ["/admin/donations", "Donations", Activity],
  ["/admin/api", "API settings", Globe2],
  ["/admin/users", "Users", Users],
  ["/admin/diagnostics", "Diagnostics", Activity],
  ["/admin/audit", "Audit log", ScrollText],
  ["/admin/settings", "Website settings", Settings],
] as const;

function text(value: unknown) { return value == null ? "" : String(value); }
function number(value: unknown) { return value == null || value === "" ? 0 : Number(value); }
function bool(value: unknown) { return Boolean(value); }
function fieldName(base: string, language: Language) { return `${base}${language === "en" ? "En" : language === "ur" ? "Ur" : "Ar"}`; }

function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
}

function LangTabs({ language, onChange }: { language: Language; onChange: (value: Language) => void }) {
  return (
    <div className="admin-lang-tabs" role="tablist" aria-label="Content language">
      {(["en", "ur", "ar"] as Language[]).map(item => (
        <button type="button" key={item} aria-pressed={language === item} onClick={() => onChange(item)}>
          {item === "en" ? "English" : item === "ur" ? "اردو" : "العربية"}
        </button>
      ))}
    </div>
  );
}

function AdminTitle({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 16, marginBottom: 24 }}>
      <div style={{ flex: 1, minWidth: 240 }}>
        <h1>{title}</h1>
        <p className="sheet-lead" style={{ marginBottom: 0 }}>{description}</p>
      </div>
      {children}
    </div>
  );
}

function LoadingPanel() {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setSlow(true), 10_000); return () => clearTimeout(timer); }, []);
  return (
    <div className="card admin-card load-loading">
      <span>Loading data…</span>
      {slow && <p className="admin-help">Still loading — this usually means the database is slow. Check Admin &gt; Diagnostics for the database response time.</p>}
    </div>
  );
}

function ErrorPanel({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="load-error" role="alert" style={{ margin: 0 }}>
      <p>Could not load this page: {message}</p>
      {onRetry && <button type="button" className="quran-retry" onClick={onRetry}>Retry</button>}
    </div>
  );
}

function EmptyPanel({ text: emptyText }: { text: string }) {
  return <div className="card admin-card"><p className="admin-muted" style={{ margin: 0 }}>{emptyText}</p></div>;
}

/* ---------- Shell + login ---------- */

function AdminShell({ children }: { children: React.ReactNode }) {
  const [path] = useLocation();
  const [, navigate] = useLocation();
  const auth = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const maintenanceQuery = trpc.cms.admin.maintenance.useQuery(undefined, { enabled: Boolean(auth.user), retry: false });
  const alertsQuery = trpc.cms.admin.alerts.useQuery(undefined, { enabled: Boolean(auth.user), retry: false });
  const alertCount = alertsQuery.data?.alerts.length ?? 0;
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [menuOpen]);
  if (auth.loading) return <div className="admin-loading">Loading secure administration…</div>;
  if (!auth.user) return <AdminLogin />;
  if (auth.user.role !== "admin") {
    return (
      <div className="admin-login-page">
        <div className="panel admin-login-card" style={{ textAlign: "center" }}>
          <ShieldCheck size={34} aria-hidden="true" />
          <h1>Administrator access is required</h1>
          <p>Your authenticated account does not have the administrator role for this institution website.</p>
          <Link href="/" className="btn btn-secondary">Return to the public website</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="admin-app">
      {menuOpen && <button type="button" aria-label="Close admin menu" className="admin-sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <aside className={`admin-sidebar${menuOpen ? " is-open" : ""}`}>
        <Link href="/" className="admin-brand">
          <span className="brand-mark" aria-hidden="true">ق</span>
          <strong>AL-JAMEATUL<br />QADRIYA</strong>
        </Link>
        <p className="admin-scope">Institution CMS</p>
        <nav aria-label="Administration navigation">
          {navigation.map(([href, label, Icon]) => (
            <Link key={href} href={href} className={path === href ? "is-active" : ""} onClick={() => setMenuOpen(false)}>
              <Icon size={17} aria-hidden="true" /><span>{label}</span>
              {href === "/admin/alerts" && alertCount > 0 && <span className="admin-nav-badge" aria-label={`${alertCount} alerts`}>{alertCount}</span>}
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link href="/" onClick={() => setMenuOpen(false)}><ArrowLeft size={16} aria-hidden="true" /> Public website</Link>
          <button type="button" onClick={async () => { await auth.logout(); navigate("/"); }}><LogOut size={16} aria-hidden="true" /> Sign out</button>
        </div>
      </aside>
      <div className="admin-frame">
        {maintenanceQuery.data?.enabled && (
          <div className="admin-maintenance-banner" role="status">
            Maintenance mode is ON — visitors see the maintenance notice. <Link href="/admin/maintenance">Change maintenance settings</Link>
          </div>
        )}
        <header className="admin-topbar">
          <button className="admin-menu-button" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle admin menu">
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
          <span className="admin-crumb">AL-JAMEATUL QADRIYA <ChevronRight size={14} aria-hidden="true" /> {navigation.find(item => item[0] === path)?.[1] ?? "Administration"}</span>
          <span className="admin-user">{auth.user.name || auth.user.email || "Administrator"}</span>
        </header>
        <main className="admin-sheet">{children}</main>
      </div>
    </div>
  );
}

function AdminLogin() {
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try { await auth.login(email, password); }
    catch (err) {
      const message = err instanceof Error ? err.message : "Sign-in failed.";
      setError(message.includes("transform") ? "The server did not return a valid sign-in response. Please reload this page on the site's own address and try again; if it persists, check the server console." : message);
    }
  }
  return (
    <div className="admin-login-page">
      <div className="panel admin-login-card">
        <span className="brand-mark" aria-hidden="true" style={{ marginBottom: 16 }}>ق</span>
        <h1>Administration sign in</h1>
        <p>Sign in with the institution administrator email and password configured in the server environment.</p>
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="admin-email">Email</label>
            <input id="admin-email" required type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="admin-password">Password</label>
            <input id="admin-password" required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} />
          </div>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={auth.loginPending}>
            {auth.loginPending ? "Signing in…" : <>Sign in <ChevronRight size={16} aria-hidden="true" /></>}
          </button>
        </form>
        <p style={{ marginTop: 20, marginBottom: 0 }}><Link href="/" className="text-link">Return to the public website</Link></p>
      </div>
    </div>
  );
}

/* ---------- Dashboard ---------- */

function Dashboard() {
  const query = trpc.cms.admin.dashboard.useQuery();
  const data = query.data;
  if (query.isLoading) return <LoadingPanel />;
  if (query.isError || !data) return <ErrorPanel message={query.error?.message ?? "Unknown error"} onRetry={() => query.refetch()} />;
  const total = data.totals;
  return (
    <>
      <AdminTitle title="Overview" description="A live view of the website’s managed records and service readiness." />
      <div className="admin-grid" style={{ marginBottom: 20 }}>
        <div className="card admin-stat"><span className="stat-label">Gallery images</span><div className="stat-value">{total.galleryImageCount}</div></div>
        <div className="card admin-stat"><span className="stat-label">Gallery categories</span><div className="stat-value">{total.categoryCount}</div></div>
        <div className="card admin-stat"><span className="stat-label">Published faculty</span><div className="stat-value">{total.teacherCount}</div></div>
        <div className="card admin-stat"><span className="stat-label">Published events</span><div className="stat-value">{total.eventCount}</div></div>
        <div className="card admin-stat"><span className="stat-label">Unread messages</span><div className="stat-value">{total.unreadCount}</div></div>
      </div>
      <div className="admin-grid">
        <section className="card admin-card">
          <h2>Website readiness</h2>
          <div className="admin-mini-list">
            <span>CMS database — <strong>Connected</strong></span>
            <span>Stripe donations — <strong>Blocked for India</strong></span>
            <span>SMTP delivery — <strong>{data.smtp.some(profile => profile.connectionStatus === "verified") ? "Profile verified" : "Not verified"}</strong></span>
            <span>Public media — <strong>{total.galleryImageCount} indexed images</strong></span>
          </div>
          <div className="admin-form-actions">
            <Link href="/admin/content" className="btn btn-secondary">Edit homepage</Link>
            <Link href="/admin/gallery" className="btn btn-secondary">Manage gallery</Link>
            <Link href="/admin/messages" className="btn btn-secondary">Review messages</Link>
          </div>
        </section>
        <section className="card admin-card">
          <h2>Recent contact messages</h2>
          {data.recentMessages.length ? (
            <div className="admin-mini-list">
              {data.recentMessages.map(message => (
                <Link href="/admin/messages" key={message.id}><span>{message.name}</span><small>{message.status} · {new Date(message.createdAt).toLocaleDateString()}</small></Link>
              ))}
            </div>
          ) : <p className="admin-muted">No contact messages yet.</p>}
        </section>
        <section className="card admin-card">
          <h2>Donation records</h2>
          {data.recentDonations.length ? (
            <div className="admin-mini-list">
              {data.recentDonations.map(donation => (
                <Link href="/admin/donations" key={donation.id}><span>{donation.donorName || donation.donorEmail || "Anonymous donor"}</span><small>{donation.status} · {donation.currency} {Number(donation.amountMinor || 0) / 100}</small></Link>
              ))}
            </div>
          ) : <p className="admin-muted">No verified donation records. Stripe checkout is intentionally unavailable for India.</p>}
        </section>
        <section className="card admin-card">
          <h2>Messages by status</h2>
          <div className="admin-mini-list">{data.messagesByStatus.map(row => <span key={row.status}>{row.status}: {row.count}</span>)}</div>
          <h2 style={{ marginTop: 16 }}>Gallery by category</h2>
          <div className="admin-mini-list">{data.galleryByCategory.map(row => <span key={row.category}>{row.category}: {row.count}</span>)}</div>
          <p className="admin-muted">Teachers: {data.teacherVisibility.published} published / {data.teacherVisibility.hidden} hidden · Events: {data.eventVisibility.published} published / {data.eventVisibility.hidden} hidden</p>
        </section>
        <section className="card admin-card">
          <h2>Recent audit entries</h2>
          {data.recentAudit.length ? (
            <div className="admin-mini-list">{data.recentAudit.map(entry => <span key={entry.id}>{entry.action} · {entry.entity} · {new Date(entry.createdAt).toLocaleString()}</span>)}</div>
          ) : <p className="admin-muted">No audit entries yet.</p>}
          <p><Link href="/admin/audit" className="text-link">View full audit log</Link></p>
        </section>
      </div>
    </>
  );
}

/* ---------- Content editor ---------- */

function ContentEditor({ groups }: { groups?: string[] }) {
  const list = trpc.cms.admin.list.useQuery("content");
  const save = trpc.cms.admin.saveContent.useMutation({ onSuccess: () => list.refetch() });
  const source = (list.data ?? []) as unknown as RecordValue[];
  const entries = groups ? source.filter(entry => groups.includes(text(entry.group))) : source;
  const [selectedId, setSelectedId] = useState<number | "new">("new");
  const [draft, setDraft] = useState<RecordValue>({});
  const [language, setLanguage] = useState<Language>("en");
  const [dirty, setDirty] = useState(false);
  useUnsavedGuard(dirty);
  useEffect(() => {
    if (entries.length && selectedId === "new" && !draft.key) setSelectedId(number(entries[0].id));
  }, [entries.length]);
  useEffect(() => {
    const current = entries.find(entry => number(entry.id) === selectedId);
    setDraft(current ? { ...current } : { key: "", group: groups?.[0] || "home", published: true, titleEn: "", titleUr: "", titleAr: "", bodyEn: "", bodyUr: "", bodyAr: "", data: "{}" });
    setDirty(false);
  }, [selectedId, list.data]);
  if (list.isLoading) return <LoadingPanel />;
  if (list.isError) return <ErrorPanel message={list.error?.message ?? "Unknown error"} onRetry={() => list.refetch()} />;
  const update = (key: string, value: unknown) => { setDraft(current => ({ ...current, [key]: value })); setDirty(true); };
  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await save.mutateAsync({
        id: draft.id ? number(draft.id) : undefined, key: text(draft.key), group: text(draft.group),
        titleEn: text(draft.titleEn) || null, titleUr: text(draft.titleUr) || null, titleAr: text(draft.titleAr) || null,
        bodyEn: text(draft.bodyEn) || null, bodyUr: text(draft.bodyUr) || null, bodyAr: text(draft.bodyAr) || null,
        data: text(draft.data) || null, published: bool(draft.published),
      });
      setDirty(false);
    } catch (error) { alert(error instanceof Error ? error.message : "Could not save content."); }
  }
  const titleKey = fieldName("title", language);
  const bodyKey = fieldName("body", language);
  return (
    <div className="admin-editor-grid">
      <aside className="admin-record-list">
        <button type="button" className="admin-add" onClick={() => setSelectedId("new")}><Plus size={16} aria-hidden="true" /> New content block</button>
        {entries.map(item => (
          <button key={number(item.id)} type="button" className={selectedId === number(item.id) ? "is-selected" : ""} onClick={() => setSelectedId(number(item.id))}>
            <span>{text(item.key)}</span><small>{text(item.group)}</small>
          </button>
        ))}
      </aside>
      <form className="card admin-card" onSubmit={submit}>
        <h2>{draft.id ? "Edit content block" : "New content block"}</h2>
        <p>Text is stored separately for English, Urdu and Arabic.</p>
        <div className="admin-field-row">
          <div className="field"><label htmlFor="content-key">Content key</label><input id="content-key" required value={text(draft.key)} onChange={event => update("key", event.target.value)} /></div>
          <div className="field"><label htmlFor="content-group">Content group</label><input id="content-group" required value={text(draft.group)} onChange={event => update("group", event.target.value)} /></div>
        </div>
        <LangTabs language={language} onChange={setLanguage} />
        <div className="field">
          <label htmlFor="content-title">Title</label>
          <input id="content-title" dir={language === "en" ? "ltr" : "rtl"} value={text(draft[titleKey])} onChange={event => update(titleKey, event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="content-body">Body</label>
          <textarea id="content-body" dir={language === "en" ? "ltr" : "rtl"} rows={7} value={text(draft[bodyKey])} onChange={event => update(bodyKey, event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="content-data">Structured settings (JSON)</label>
          <textarea id="content-data" className="input-code" rows={6} value={text(draft.data)} onChange={event => update("data", event.target.value)} aria-describedby="content-json-help" />
          <p id="content-json-help" className="field-hint">Use this for settings such as footer links, display options or page-specific structured data. It must be valid JSON.</p>
        </div>
        <label className="admin-check"><input type="checkbox" checked={bool(draft.published)} onChange={event => update("published", event.target.checked)} /> Published</label>
        <div className="admin-save-row">
          <button type="submit" className="btn btn-primary" disabled={save.isPending}><Save size={16} aria-hidden="true" />{save.isPending ? "Saving…" : "Save changes"}</button>
          {dirty && <span className="admin-save-note">Unsaved changes</span>}
        </div>
      </form>
    </div>
  );
}

/* ---------- Gallery ---------- */

// The proxy in front of the site rejects request bodies over ~1 MB, so large
// phone photos are resized in the browser before upload.
async function downscaleForUpload(file: File): Promise<Blob> {
  const LIMIT = 900 * 1024;
  if (file.size <= LIMIT) return file;
  try {
    const bitmap = await createImageBitmap(file);
    let maxDim = 1920;
    let quality = 0.85;
    let smallest: Blob | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) break;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && (!smallest || blob.size < smallest.size)) smallest = blob;
      if (blob && blob.size <= LIMIT) { bitmap.close(); return blob; }
      maxDim = Math.round(maxDim * 0.75);
      quality = Math.max(0.6, quality - 0.12);
    }
    bitmap.close();
    return smallest ?? file;
  } catch {
    return file;
  }
}

async function uploadImageFile(file: File, nameHint?: string): Promise<{ url: string; key: string }> {
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("Select a JPEG, PNG, WebP, or AVIF image up to 10 MB.");
  }
  const body = await downscaleForUpload(file);
  const query = nameHint ? `?name=${encodeURIComponent(nameHint)}` : "";
  const result = await fetch(`/api/admin/uploads${query}`, { method: "POST", headers: { "Content-Type": body.type || file.type }, body });
  const raw = await result.text();
  let payload: { url?: string; key?: string; error?: string } = {};
  try { payload = JSON.parse(raw) as typeof payload; } catch { /* proxy error page, not JSON */ }
  if (!result.ok || !payload.url) {
    if (result.status === 413) throw new Error("That photo is too large for the server. Try a smaller photo.");
    throw new Error(payload.error || "Upload failed. Please try again.");
  }
  return { url: payload.url, key: payload.key ?? "" };
}

function GalleryManager() {
  const categoriesQuery = trpc.cms.admin.list.useQuery("galleryCategory");
  const imagesQuery = trpc.cms.admin.list.useQuery("galleryImage");
  const saveCategory = trpc.cms.admin.saveCategory.useMutation({ onSuccess: () => categoriesQuery.refetch() });
  const saveImage = trpc.cms.admin.saveImage.useMutation({ onSuccess: () => imagesQuery.refetch() });
  const remove = trpc.cms.admin.remove.useMutation({ onSuccess: () => { categoriesQuery.refetch(); imagesQuery.refetch(); } });
  const categories = (categoriesQuery.data ?? []) as unknown as RecordValue[];
  const images = (imagesQuery.data ?? []) as unknown as RecordValue[];
  const [selected, setSelected] = useState<RecordValue | null>(null);
  const [uploading, setUploading] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState<RecordValue>({ slug: "", nameEn: "", nameUr: "", nameAr: "", sortOrder: 0, published: true });
  const newImage = () => ({ categoryId: categories[0] ? number(categories[0].id) : 0, url: "", titleEn: "", titleUr: "", titleAr: "", captionEn: "", captionUr: "", captionAr: "", altEn: "", altUr: "", altAr: "", width: null, height: null, sortOrder: images.length + 1, published: true });
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url, key } = await uploadImageFile(file, text(selected?.titleEn) || file.name);
      setSelected(current => ({ ...(current ?? newImage()), url, storageKey: key || url.replace("/uploads/", "") }));
    } catch (error) { alert(error instanceof Error ? error.message : "Upload failed."); }
    finally { setUploading(false); event.target.value = ""; }
  }
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  async function syncCdn() {
    setSyncing(true);
    setSyncMessage("");
    try {
      const res = await fetch("/api/admin/sync-cdn", { method: "POST" });
      const data = await res.json().catch(() => ({})) as { uploaded?: string[]; skipped?: number; failed?: string[]; error?: string };
      if (!res.ok) throw new Error(data.error || "CDN sync failed. Please try again.");
      setSyncMessage(`CDN sync done: ${data.uploaded?.length ?? 0} uploaded, ${data.skipped ?? 0} already synced${data.failed?.length ? `, ${data.failed.length} failed (${data.failed.join(", ")})` : ""}.`);
      await imagesQuery.refetch();
    } catch (error) { setSyncMessage(error instanceof Error ? error.message : "CDN sync failed. Please try again."); }
    finally { setSyncing(false); }
  }
  async function renameImage(image: RecordValue) {
    const current = text(image.titleEn) || text(image.altEn);
    const next = prompt("Rename this image (English title)", current);
    if (next === null) return;
    const title = next.trim();
    if (!title || title === current) return;
    await saveImage.mutateAsync({ id: number(image.id), categoryId: number(image.categoryId), storageKey: text(image.storageKey) || null, url: text(image.url), titleEn: title, titleUr: text(image.titleUr) || null, titleAr: text(image.titleAr) || null, captionEn: text(image.captionEn) || null, captionUr: text(image.captionUr) || null, captionAr: text(image.captionAr) || null, altEn: text(image.altEn), altUr: text(image.altUr) || null, altAr: text(image.altAr) || null, width: image.width ? number(image.width) : null, height: image.height ? number(image.height) : null, sortOrder: number(image.sortOrder), published: bool(image.published) });
  }
  if (categoriesQuery.isLoading || imagesQuery.isLoading) return <LoadingPanel />;
  const loadError = categoriesQuery.error ?? imagesQuery.error;
  if (loadError) return <ErrorPanel message={loadError.message} onRetry={() => { categoriesQuery.refetch(); imagesQuery.refetch(); }} />;
  return (
    <>
      <AdminTitle title="Gallery" description="Upload, categorize, publish, describe, reorder and remove campus media.">
        <button type="button" className="btn btn-secondary" onClick={syncCdn} disabled={syncing}>{syncing ? "Syncing…" : "Sync images to CDN"}</button>
        <button type="button" className="btn btn-primary" onClick={() => setSelected(newImage())}><Plus size={16} aria-hidden="true" /> Add image</button>
      </AdminTitle>
      {syncMessage && <p className="admin-muted" role="status">{syncMessage}</p>}
      <div className="admin-grid" style={{ gridTemplateColumns: "minmax(280px, 1fr) 2fr" }}>
        <section className="card admin-card">
          <h2>Categories</h2>
          <div className="admin-settings-list">
            {categories.map(category => (
              <div key={number(category.id)}>
                <div><strong>{text(category.nameEn)}</strong><small>{text(category.slug)} · {bool(category.published) ? "Published" : "Hidden"}</small></div>
                <span className="admin-row-actions">
                  <button type="button" onClick={() => setCategoryDraft({ id: number(category.id), slug: text(category.slug), nameEn: text(category.nameEn), nameUr: text(category.nameUr), nameAr: text(category.nameAr), sortOrder: number(category.sortOrder), published: bool(category.published) })}>Edit</button>
                </span>
              </div>
            ))}
          </div>
          <form className="admin-inline-form" onSubmit={async event => {
            event.preventDefault();
            await saveCategory.mutateAsync({
              id: categoryDraft.id ? number(categoryDraft.id) : undefined,
              slug: text(categoryDraft.slug), nameEn: text(categoryDraft.nameEn),
              nameUr: text(categoryDraft.nameUr) || null, nameAr: text(categoryDraft.nameAr) || null,
              sortOrder: number(categoryDraft.sortOrder), published: bool(categoryDraft.published),
            });
            setCategoryDraft({ slug: "", nameEn: "", nameUr: "", nameAr: "", sortOrder: categories.length + 1, published: true });
          }}>
            <strong style={{ width: "100%" }}>{categoryDraft.id ? "Edit category" : "Add category"}</strong>
            <input required placeholder="Slug" value={text(categoryDraft.slug)} onChange={event => setCategoryDraft({ ...categoryDraft, slug: event.target.value })} />
            <input required placeholder="English name" value={text(categoryDraft.nameEn)} onChange={event => setCategoryDraft({ ...categoryDraft, nameEn: event.target.value })} />
            <button className="btn btn-secondary" type="submit">Save category</button>
          </form>
        </section>
        <section className="card admin-card">
          <h2>Image library</h2>
          {images.length ? (
            <div className="admin-media-grid">
              {images.map(image => (
                <div className="admin-media-tile" key={number(image.id)}>
                  <button type="button" className="open" onClick={() => setSelected({ ...image })}>
                    <img src={text(image.url)} alt="" />
                    <span className="tile-meta">
                      <strong>{text(image.titleEn) || text(image.altEn)}</strong>
                      <small>{bool(image.published) ? "Published" : "Hidden"}</small>
                    </span>
                  </button>
                  <button type="button" className="tile-rename" onClick={() => renameImage(image)}>Rename</button>
                </div>
              ))}
            </div>
          ) : <p className="admin-muted">No images yet. Add one to start the library.</p>}
        </section>
      </div>
      {selected && (
        <ImageEditor draft={selected} categories={categories} saving={saveImage.isPending} uploading={uploading}
          onClose={() => setSelected(null)} onUpload={upload}
          onSave={async value => {
            await saveImage.mutateAsync({ id: value.id ? number(value.id) : undefined, categoryId: number(value.categoryId), storageKey: text(value.storageKey) || null, url: text(value.url), titleEn: text(value.titleEn) || null, titleUr: text(value.titleUr) || null, titleAr: text(value.titleAr) || null, captionEn: text(value.captionEn) || null, captionUr: text(value.captionUr) || null, captionAr: text(value.captionAr) || null, altEn: text(value.altEn), altUr: text(value.altUr) || null, altAr: text(value.altAr) || null, width: value.width ? number(value.width) : null, height: value.height ? number(value.height) : null, sortOrder: number(value.sortOrder), published: bool(value.published) });
            setSelected(null);
          }}
          onDelete={async () => { if (selected.id && confirm("Remove this media record? The storage object is retained, but it will no longer be shown by the CMS.")) { await remove.mutateAsync({ entity: "galleryImage", id: number(selected.id) }); setSelected(null); } }}
        />
      )}
    </>
  );
}

function ImageEditor({ draft, categories, saving, uploading, onClose, onUpload, onSave, onDelete }: {
  draft: RecordValue; categories: RecordValue[]; saving: boolean; uploading: boolean;
  onClose: () => void; onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onSave: (value: RecordValue) => Promise<void>; onDelete: () => Promise<void>;
}) {
  const [value, setValue] = useState(draft);
  const [language, setLanguage] = useState<Language>("en");
  const update = (key: string, next: unknown) => setValue(current => ({ ...current, [key]: next }));
  useEffect(() => setValue(draft), [draft.url]);
  return (
    <div className="admin-drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="image-editor-title" onKeyDown={event => { if (event.key === "Escape") onClose(); }}>
      <form className="admin-drawer" onSubmit={async event => { event.preventDefault(); await onSave(value); }}>
        <div className="admin-drawer-head">
          <div><h2 id="image-editor-title">{bool(value.id) ? "Edit image" : "Add image"}</h2><p>Images are saved to the project files, then served from the ImageKit CDN.</p></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close image editor" autoFocus><X aria-hidden="true" /></button>
        </div>
        <div className="field">
          <label htmlFor="image-upload">Upload image</label>
          <input id="image-upload" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={onUpload} disabled={uploading} />
          <p className="field-hint">{uploading ? "Uploading…" : "JPEG, PNG, WebP or AVIF, maximum 10 MB. Large photos are resized automatically. SVG files are rejected."}</p>
        </div>
        <div className="field"><label htmlFor="image-url">Image URL</label><input id="image-url" required value={text(value.url)} onChange={event => update("url", event.target.value)} /></div>
        <div className="field">
          <label htmlFor="image-category">Category</label>
          <select id="image-category" required value={number(value.categoryId)} onChange={event => update("categoryId", number(event.target.value))}>
            {categories.map(category => <option key={number(category.id)} value={number(category.id)}>{text(category.nameEn)}</option>)}
          </select>
        </div>
        <LangTabs language={language} onChange={setLanguage} />
        <div className="field"><label htmlFor="image-title">Title</label><input id="image-title" value={text(value[fieldName("title", language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => update(fieldName("title", language), event.target.value)} /></div>
        <div className="field"><label htmlFor="image-alt">Alt text *</label><input id="image-alt" required value={text(value[fieldName("alt", language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => update(fieldName("alt", language), event.target.value)} /></div>
        <div className="field"><label htmlFor="image-caption">Caption</label><textarea id="image-caption" rows={3} value={text(value[fieldName("caption", language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => update(fieldName("caption", language), event.target.value)} /></div>
        <div className="admin-field-row">
          <div className="field"><label htmlFor="image-order">Display order</label><input id="image-order" type="number" min="0" value={number(value.sortOrder)} onChange={event => update("sortOrder", number(event.target.value))} /></div>
        </div>
        <label className="admin-check"><input type="checkbox" checked={bool(value.published)} onChange={event => update("published", event.target.checked)} /> Published</label>
        <div className="admin-form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save image"}</button>
          {bool(value.id) && <button type="button" className="btn btn-secondary" onClick={onDelete}><Trash2 size={16} aria-hidden="true" /> Remove</button>}
        </div>
      </form>
    </div>
  );
}

/* ---------- Faculty ---------- */

function FacultyManager() {
  const list = trpc.cms.admin.list.useQuery("teacher");
  const save = trpc.cms.admin.saveTeacher.useMutation({ onSuccess: () => list.refetch() });
  const remove = trpc.cms.admin.remove.useMutation({ onSuccess: () => list.refetch() });
  const entries = (list.data ?? []) as unknown as RecordValue[];
  const [draft, setDraft] = useState<RecordValue | null>(null);
  const [uploading, setUploading] = useState(false);
  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadImageFile(file, text(draft?.nameEn) || file.name);
      setDraft(current => current ? { ...current, photoUrl: url } : current);
    } catch (error) { alert(error instanceof Error ? error.message : "Upload failed."); }
    finally { setUploading(false); event.target.value = ""; }
  }
  const blank = () => ({ nameEn: "", nameUr: "", nameAr: "", designationEn: "", designationUr: "", designationAr: "", qualificationEn: "", qualificationUr: "", qualificationAr: "", subjectsEn: "", subjectsUr: "", subjectsAr: "", biographyEn: "", biographyUr: "", biographyAr: "", experienceEn: "", photoUrl: "", sortOrder: entries.length + 1, published: false });
  if (list.isLoading) return <LoadingPanel />;
  if (list.isError) return <ErrorPanel message={list.error?.message ?? "Unknown error"} onRetry={() => list.refetch()} />;
  return (
    <>
      <AdminTitle title="Teachers" description="Only publish verified faculty profiles. The two profiles from the donation poster were added at the administrator's request — add their photos and full details from their editors.">
        <button type="button" className="btn btn-primary" onClick={() => setDraft(blank())}><Plus size={16} aria-hidden="true" /> Add verified profile</button>
      </AdminTitle>
      {entries.length ? (
        <div className="card admin-card" style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Designation</th><th>Visibility</th><th /></tr></thead>
            <tbody>
              {entries.map(item => (
                <tr key={number(item.id)}>
                  <td>{text(item.nameEn)}</td><td>{text(item.designationEn) || "—"}</td><td>{bool(item.published) ? "Published" : "Draft"}</td>
                  <td><span className="admin-row-actions"><button type="button" onClick={() => setDraft({ ...item })}>Edit</button></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyPanel text="No faculty profile has been added. Select “Add verified profile” once details and a real photo are available." />}
      {draft && (
        <TeacherEditor draft={draft} saving={save.isPending} uploading={uploading} onUpload={uploadPhoto} onClose={() => setDraft(null)}
          onSave={async value => {
            await save.mutateAsync({ id: value.id ? number(value.id) : undefined, photoUrl: text(value.photoUrl) || null, nameEn: text(value.nameEn), nameUr: text(value.nameUr) || null, nameAr: text(value.nameAr) || null, designationEn: text(value.designationEn) || null, designationUr: text(value.designationUr) || null, designationAr: text(value.designationAr) || null, qualificationEn: text(value.qualificationEn) || null, qualificationUr: text(value.qualificationUr) || null, qualificationAr: text(value.qualificationAr) || null, subjectsEn: text(value.subjectsEn) || null, subjectsUr: text(value.subjectsUr) || null, subjectsAr: text(value.subjectsAr) || null, biographyEn: text(value.biographyEn) || null, biographyUr: text(value.biographyUr) || null, biographyAr: text(value.biographyAr) || null, experienceEn: text(value.experienceEn) || null, sortOrder: number(value.sortOrder), published: bool(value.published) });
            setDraft(null);
          }}
          onDelete={async () => { if (draft.id && confirm("Delete this faculty record?")) { await remove.mutateAsync({ entity: "teacher", id: number(draft.id) }); setDraft(null); } }}
        />
      )}
    </>
  );
}

function TeacherEditor({ draft, saving, uploading, onUpload, onClose, onSave, onDelete }: {
  draft: RecordValue; saving: boolean; uploading: boolean;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  onClose: () => void; onSave: (value: RecordValue) => Promise<void>; onDelete: () => Promise<void>;
}) {
  const [value, setValue] = useState(draft);
  const [language, setLanguage] = useState<Language>("en");
  const update = (key: string, next: unknown) => setValue(current => ({ ...current, [key]: next }));
  useEffect(() => setValue(draft), [draft.photoUrl]);
  const fields = [["name", "Name"], ["designation", "Designation"], ["qualification", "Qualification"], ["subjects", "Subjects"], ["biography", "Short biography"]] as const;
  return (
    <div className="admin-drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="teacher-editor-title" onKeyDown={event => { if (event.key === "Escape") onClose(); }}>
      <form className="admin-drawer" onSubmit={async event => { event.preventDefault(); await onSave(value); }}>
        <div className="admin-drawer-head">
          <div><h2 id="teacher-editor-title">{bool(value.id) ? "Edit faculty profile" : "New verified faculty profile"}</h2><p>Do not publish a profile until the person’s details and photograph are verified.</p></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" autoFocus><X aria-hidden="true" /></button>
        </div>
        <div className="field">
          <label htmlFor="teacher-photo">Upload photograph</label>
          <input id="teacher-photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={onUpload} disabled={uploading} />
          <p className="field-hint">{uploading ? "Uploading…" : "Upload a photo, or paste a link below instead."}</p>
        </div>
        <div className="field"><label htmlFor="teacher-photo-url">Photograph link (URL)</label><input id="teacher-photo-url" value={text(value.photoUrl)} onChange={event => update("photoUrl", event.target.value)} /></div>
        <LangTabs language={language} onChange={setLanguage} />
        {fields.map(([key, label]) => (
          <div className="field" key={key}>
            <label htmlFor={`teacher-${key}`}>{label}</label>
            {key === "biography" || key === "qualification" || key === "subjects"
              ? <textarea id={`teacher-${key}`} rows={key === "biography" ? 5 : 3} value={text(value[fieldName(key, language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => update(fieldName(key, language), event.target.value)} />
              : <input id={`teacher-${key}`} required={key === "name" && language === "en"} value={text(value[fieldName(key, language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => update(fieldName(key, language), event.target.value)} />}
          </div>
        ))}
        <div className="field"><label htmlFor="teacher-experience">Experience (English)</label><input id="teacher-experience" value={text(value.experienceEn)} onChange={event => update("experienceEn", event.target.value)} /></div>
        <div className="admin-field-row">
          <div className="field"><label htmlFor="teacher-order">Display order</label><input id="teacher-order" type="number" min="0" value={number(value.sortOrder)} onChange={event => update("sortOrder", number(event.target.value))} /></div>
        </div>
        <label className="admin-check"><input type="checkbox" checked={bool(value.published)} onChange={event => update("published", event.target.checked)} /> Published</label>
        <div className="admin-form-actions">
          <button className="btn btn-primary" type="submit" disabled={saving}>Save profile</button>
          {bool(value.id) && <button type="button" className="btn btn-secondary" onClick={onDelete}><Trash2 size={16} aria-hidden="true" /> Delete</button>}
        </div>
      </form>
    </div>
  );
}

/* ---------- Events ---------- */

function EventManager() {
  const list = trpc.cms.admin.list.useQuery("event");
  const save = trpc.cms.admin.saveEvent.useMutation({ onSuccess: () => list.refetch() });
  const remove = trpc.cms.admin.remove.useMutation({ onSuccess: () => list.refetch() });
  const entries = (list.data ?? []) as unknown as RecordValue[];
  const [draft, setDraft] = useState<RecordValue | null>(null);
  const blank = () => ({ slug: "", titleEn: "", titleUr: "", titleAr: "", descriptionEn: "", descriptionUr: "", descriptionAr: "", eventDate: "", eventTime: "", locationEn: "", locationUr: "", locationAr: "", coverImageUrl: "", galleryImageIds: "[]", featured: false, published: false });
  if (list.isLoading) return <LoadingPanel />;
  if (list.isError) return <ErrorPanel message={list.error?.message ?? "Unknown error"} onRetry={() => list.refetch()} />;
  return (
    <>
      <AdminTitle title="Events" description="Create upcoming or past events with a real date, location, cover image, gallery references, and multilingual information.">
        <button type="button" className="btn btn-primary" onClick={() => setDraft(blank())}><Plus size={16} aria-hidden="true" /> Add event</button>
      </AdminTitle>
      {entries.length ? (
        <div className="card admin-card" style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead><tr><th>Event</th><th>Date</th><th>Featured</th><th>Visibility</th><th /></tr></thead>
            <tbody>
              {entries.map(item => (
                <tr key={number(item.id)}>
                  <td>{text(item.titleEn)}</td>
                  <td>{item.eventDate ? new Date(text(item.eventDate)).toLocaleDateString() : "—"}</td>
                  <td>{bool(item.featured) ? "Yes" : "No"}</td>
                  <td>{bool(item.published) ? "Published" : "Draft"}</td>
                  <td><span className="admin-row-actions"><button type="button" onClick={() => setDraft({ ...item, eventDate: item.eventDate ? new Date(text(item.eventDate)).toISOString().slice(0, 10) : "" })}>Edit</button></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyPanel text="No events have been added. The public page will show its honest empty state until one is published." />}
      {draft && (
        <EventEditor draft={draft} saving={save.isPending} onClose={() => setDraft(null)}
          onSave={async value => {
            await save.mutateAsync({ id: value.id ? number(value.id) : undefined, slug: text(value.slug), titleEn: text(value.titleEn), titleUr: text(value.titleUr) || null, titleAr: text(value.titleAr) || null, descriptionEn: text(value.descriptionEn) || null, descriptionUr: text(value.descriptionUr) || null, descriptionAr: text(value.descriptionAr) || null, eventDate: text(value.eventDate) ? new Date(`${text(value.eventDate)}T12:00:00`) : null, eventTime: text(value.eventTime) || null, locationEn: text(value.locationEn) || null, locationUr: text(value.locationUr) || null, locationAr: text(value.locationAr) || null, coverImageUrl: text(value.coverImageUrl) || null, galleryImageIds: text(value.galleryImageIds) || null, featured: bool(value.featured), published: bool(value.published) });
            setDraft(null);
          }}
          onDelete={async () => { if (draft.id && confirm("Delete this event?")) { await remove.mutateAsync({ entity: "event", id: number(draft.id) }); setDraft(null); } }}
        />
      )}
    </>
  );
}

function EventEditor({ draft, saving, onClose, onSave, onDelete }: {
  draft: RecordValue; saving: boolean; onClose: () => void;
  onSave: (value: RecordValue) => Promise<void>; onDelete: () => Promise<void>;
}) {
  const [value, setValue] = useState(draft);
  const [language, setLanguage] = useState<Language>("en");
  const update = (key: string, next: unknown) => setValue(current => ({ ...current, [key]: next }));
  return (
    <div className="admin-drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="event-editor-title" onKeyDown={event => { if (event.key === "Escape") onClose(); }}>
      <form className="admin-drawer" onSubmit={async event => { event.preventDefault(); await onSave(value); }}>
        <div className="admin-drawer-head">
          <div><h2 id="event-editor-title">{bool(value.id) ? "Edit event" : "New event"}</h2><p>Publish only when the event information is ready for visitors.</p></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" autoFocus><X aria-hidden="true" /></button>
        </div>
        <div className="field"><label htmlFor="event-slug">URL slug</label><input id="event-slug" required pattern="[a-z0-9-]+" value={text(value.slug)} onChange={event => update("slug", event.target.value)} /></div>
        <LangTabs language={language} onChange={setLanguage} />
        <div className="field"><label htmlFor="event-title">Title</label><input id="event-title" required={language === "en"} value={text(value[fieldName("title", language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => update(fieldName("title", language), event.target.value)} /></div>
        <div className="field"><label htmlFor="event-description">Description</label><textarea id="event-description" rows={5} value={text(value[fieldName("description", language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => update(fieldName("description", language), event.target.value)} /></div>
        <div className="field"><label htmlFor="event-location">Location</label><input id="event-location" value={text(value[fieldName("location", language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => update(fieldName("location", language), event.target.value)} /></div>
        <div className="admin-field-row">
          <div className="field"><label htmlFor="event-date">Date</label><input id="event-date" type="date" value={text(value.eventDate)} onChange={event => update("eventDate", event.target.value)} /></div>
          <div className="field"><label htmlFor="event-time">Time</label><input id="event-time" value={text(value.eventTime)} onChange={event => update("eventTime", event.target.value)} /></div>
        </div>
        <div className="field"><label htmlFor="event-cover">Cover image URL</label><input id="event-cover" value={text(value.coverImageUrl)} onChange={event => update("coverImageUrl", event.target.value)} /></div>
        <div className="field"><label htmlFor="event-gallery-ids">Gallery image IDs (JSON array)</label><textarea id="event-gallery-ids" className="input-code" rows={2} value={text(value.galleryImageIds)} onChange={event => update("galleryImageIds", event.target.value)} /></div>
        <div style={{ display: "flex", gap: 24 }}>
          <label className="admin-check"><input type="checkbox" checked={bool(value.featured)} onChange={event => update("featured", event.target.checked)} /> Featured</label>
          <label className="admin-check"><input type="checkbox" checked={bool(value.published)} onChange={event => update("published", event.target.checked)} /> Published</label>
        </div>
        <div className="admin-form-actions">
          <button className="btn btn-primary" type="submit" disabled={saving}>Save event</button>
          {bool(value.id) && <button type="button" className="btn btn-secondary" onClick={onDelete}><Trash2 size={16} aria-hidden="true" /> Delete</button>}
        </div>
      </form>
    </div>
  );
}

/* ---------- Messages ---------- */

function MessagesManager() {
  const list = trpc.cms.admin.list.useQuery("message");
  const update = trpc.cms.admin.updateMessageStatus.useMutation({ onSuccess: () => list.refetch() });
  const remove = trpc.cms.admin.remove.useMutation({ onSuccess: () => list.refetch() });
  const entries = (list.data ?? []) as unknown as RecordValue[];
  const [filter, setFilter] = useState("all");
  const filtered = entries.filter(item => filter === "all" || text(item.status) === filter);
  if (list.isLoading) return <LoadingPanel />;
  if (list.isError) return <ErrorPanel message={list.error?.message ?? "Unknown error"} onRetry={() => list.refetch()} />;
  return (
    <>
      <AdminTitle title="Contact messages" description="Messages are stored in the database. Delivery status only reports actual configured email delivery attempts." />
      <div className="admin-filter-row">
        <button type="button" className={filter === "all" ? "is-active" : ""} onClick={() => setFilter("all")}>All ({entries.length})</button>
        <button type="button" className={filter === "new" ? "is-active" : ""} onClick={() => setFilter("new")}>Unread</button>
        <button type="button" className={filter === "read" ? "is-active" : ""} onClick={() => setFilter("read")}>Read</button>
        <button type="button" className={filter === "archived" ? "is-active" : ""} onClick={() => setFilter("archived")}>Archived</button>
      </div>
      {filtered.length ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {filtered.map(item => (
            <article className="card admin-card" key={number(item.id)}>
              <h2>{text(item.subject) || "Website message"}</h2>
              <p className="admin-message-meta">{text(item.name)} · {text(item.email)} · {new Date(text(item.createdAt)).toLocaleString()}</p>
              <p>{text(item.message)}</p>
              <small className="admin-muted">Notification delivery: {text(item.deliveryStatus)}</small>
              <div className="admin-form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => update.mutate({ id: number(item.id), status: item.status === "read" ? "new" : "read" })}>{item.status === "read" ? "Mark unread" : "Mark read"}</button>
                <button type="button" className="btn btn-secondary" onClick={() => update.mutate({ id: number(item.id), status: "archived" })}>Archive</button>
                <button type="button" className="btn btn-secondary" onClick={() => { if (confirm("Delete this contact message?")) remove.mutate({ entity: "message", id: number(item.id) }); }}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      ) : <EmptyPanel text="No messages in this filter." />}
    </>
  );
}

/* ---------- Email ---------- */

function EmailManager() {
  const profilesQuery = trpc.cms.admin.list.useQuery("smtp");
  const recipientsQuery = trpc.cms.admin.list.useQuery("recipient");
  const templatesQuery = trpc.cms.admin.list.useQuery("emailTemplate");
  const saveSmtp = trpc.cms.admin.saveSmtp.useMutation({ onSuccess: () => profilesQuery.refetch() });
  const saveRecipient = trpc.cms.admin.saveRecipient.useMutation({ onSuccess: () => recipientsQuery.refetch() });
  const saveTemplate = trpc.cms.admin.saveTemplate.useMutation({ onSuccess: () => templatesQuery.refetch() });
  const testSmtp = trpc.cms.admin.testSmtp.useMutation({ onSuccess: () => profilesQuery.refetch() });
  const remove = trpc.cms.admin.remove.useMutation({ onSuccess: () => { profilesQuery.refetch(); recipientsQuery.refetch(); templatesQuery.refetch(); } });
  const profiles = (profilesQuery.data ?? []) as unknown as RecordValue[];
  const recipients = (recipientsQuery.data ?? []) as unknown as RecordValue[];
  const templates = (templatesQuery.data ?? []) as unknown as RecordValue[];
  const [profile, setProfile] = useState<RecordValue | null>(null);
  const [template, setTemplate] = useState<RecordValue | null>(null);
  const [recipient, setRecipient] = useState({ purpose: "contact", email: "", enabled: true });
  const htmlBodyRef = useRef<HTMLTextAreaElement>(null);
  const textBodyRef = useRef<HTMLTextAreaElement>(null);
  const insertTemplateVariable = (variable: string) => {
    if (!template) return;
    const active = document.activeElement;
    const target = active === textBodyRef.current ? "plainTextBody" : "htmlBody";
    const el = target === "plainTextBody" ? textBodyRef.current : htmlBodyRef.current;
    const current = text(template[target]);
    const start = el ? el.selectionStart ?? current.length : current.length;
    const end = el ? el.selectionEnd ?? current.length : current.length;
    setTemplate({ ...template, [target]: current.slice(0, start) + variable + current.slice(end) });
  };
  const runTest = (profileId: number) => {
    const recipientEmail = prompt("Test recipient email");
    if (recipientEmail) testSmtp.mutate({ profileId, recipient: recipientEmail }, { onError: error => alert(error.message), onSuccess: result => alert(result.message) });
  };
  if (profilesQuery.isLoading || recipientsQuery.isLoading || templatesQuery.isLoading) return <LoadingPanel />;
  const loadError = profilesQuery.error ?? recipientsQuery.error ?? templatesQuery.error;
  if (loadError) return <ErrorPanel message={loadError.message} onRetry={() => { profilesQuery.refetch(); recipientsQuery.refetch(); templatesQuery.refetch(); }} />;
  return (
    <>
      <AdminTitle title="Email settings" description="Add a profile here and save its password directly — no separate encryption key is needed. Passwords are encrypted server-side before storage and are never sent back to the browser. Contact-form messages and replies use the default profile.">
        <button type="button" className="btn btn-primary" onClick={() => setProfile({ profileName: "", host: "", port: 465, secure: true, username: "", password: "", credentialReference: "", fromName: "AL-JAMEATUL QADRIYA", fromEmail: "", enabled: false, isDefault: false, priority: 100 })}><Plus size={16} aria-hidden="true" /> Add SMTP profile</button>
      </AdminTitle>
      <section className="card admin-card">
        <h2>SMTP profiles</h2>
        {profiles.length ? (
          <div className="admin-settings-list">
            {profiles.map(item => (
              <div key={number(item.id)}>
                <div><strong>{text(item.profileName)}</strong><small>{text(item.host)}:{number(item.port)} · {text(item.connectionStatus)} · {bool(item.passwordConfigured) ? "Credential configured" : "No credential"}</small></div>
                <span className="admin-row-actions">
                  <button type="button" onClick={() => setProfile({ ...item })}>Edit</button>
                  <button type="button" onClick={() => runTest(number(item.id))}>Test</button>
                  <button type="button" className="danger" onClick={() => { if (confirm("Delete this SMTP profile?")) remove.mutate({ entity: "smtp", id: number(item.id) }); }}>Delete</button>
                </span>
              </div>
            ))}
          </div>
        ) : <p className="admin-muted">No SMTP profile. Add a profile and save its password directly — no separate encryption key is needed.</p>}
      </section>
      <section className="card admin-card">
        <h2>Notification recipients</h2>
        <div className="admin-settings-list">
          {recipients.map(item => (
            <div key={number(item.id)}>
              <div><strong>{text(item.email)}</strong><small>{text(item.purpose)} · {bool(item.enabled) ? "Enabled" : "Disabled"}</small></div>
              <span className="admin-row-actions"><button type="button" className="danger" onClick={() => { if (confirm("Remove recipient?")) remove.mutate({ entity: "recipient", id: number(item.id) }); }}>Remove</button></span>
            </div>
          ))}
        </div>
        <form className="admin-inline-form" onSubmit={async event => {
          event.preventDefault();
          await saveRecipient.mutateAsync(recipient as { purpose: "contact" | "donation" | "general" | "admin"; email: string; enabled: boolean });
          setRecipient({ purpose: "contact", email: "", enabled: true });
        }}>
          <select value={recipient.purpose} onChange={event => setRecipient({ ...recipient, purpose: event.target.value })} aria-label="Recipient purpose">
            <option value="contact">Contact</option><option value="donation">Donation</option><option value="general">General</option><option value="admin">Administrative alert</option>
          </select>
          <input required type="email" placeholder="recipient@example.com" value={recipient.email} onChange={event => setRecipient({ ...recipient, email: event.target.value })} aria-label="Recipient email" />
          <button className="btn btn-secondary" type="submit">Add recipient</button>
        </form>
      </section>
      <section className="card admin-card">
        <h2>Email templates</h2>
        <p>Each template below is edited here. Only these variables are replaced when a mail is sent: {"{{name}}"} (sender name), {"{{email}}"} (sender address), {"{{message}}"} (message text). Any other placeholder is sent as written.</p>
        <ul className="admin-muted" style={{ paddingInlineStart: 20 }}>
          <li><strong>contact.admin</strong> — sent to your contact recipients when someone submits the contact form.</li>
          <li><strong>contact.confirmation</strong> — sent to the visitor who submitted the contact form.</li>
          <li><strong>donation.admin / donation.confirmation</strong> — reserved for donation notifications (no donation mail is sent while online donations stay blocked for India).</li>
          <li><strong>general.notification</strong> — general notifications, using {"{{message}}"} only.</li>
          <li><strong>smtp.test</strong> — the mail sent by the Test button, to any address you enter.</li>
        </ul>
        <div className="admin-template-list">
          {templates.map(item => (
            <button type="button" key={number(item.id)} className={template?.id === item.id ? "is-selected" : ""} onClick={() => setTemplate({ ...item })}>{text(item.key)}</button>
          ))}
        </div>
        {template && (
          <form onSubmit={async event => {
            event.preventDefault();
            await saveTemplate.mutateAsync({ id: number(template.id), key: text(template.key), subject: text(template.subject), htmlBody: text(template.htmlBody), plainTextBody: text(template.plainTextBody), enabled: bool(template.enabled) });
          }}>
            <div className="field"><label htmlFor="template-key">Template key</label><input id="template-key" readOnly value={text(template.key)} /></div>
            <div className="field"><label htmlFor="template-subject">Subject</label><input id="template-subject" value={text(template.subject)} onChange={event => setTemplate({ ...template, subject: event.target.value })} /></div>
            <p className="admin-help">
              Insert variable into the body field you clicked last:{" "}
              <button type="button" className="text-link" onClick={() => insertTemplateVariable("{{name}}")}>{"{{name}}"}</button>{" "}
              <button type="button" className="text-link" onClick={() => insertTemplateVariable("{{email}}")}>{"{{email}}"}</button>{" "}
              <button type="button" className="text-link" onClick={() => insertTemplateVariable("{{message}}")}>{"{{message}}"}</button>
            </p>
            <div className="field"><label htmlFor="template-html">HTML body</label><textarea id="template-html" ref={htmlBodyRef} className="input-code" rows={7} value={text(template.htmlBody)} onChange={event => setTemplate({ ...template, htmlBody: event.target.value })} /></div>
            <div className="field"><label htmlFor="template-text">Plain text body</label><textarea id="template-text" ref={textBodyRef} rows={5} value={text(template.plainTextBody)} onChange={event => setTemplate({ ...template, plainTextBody: event.target.value })} /></div>
            <label className="admin-check"><input type="checkbox" checked={bool(template.enabled)} onChange={event => setTemplate({ ...template, enabled: event.target.checked })} /> Enabled</label>
            <div className="admin-form-actions"><button type="submit" className="btn btn-primary">Save template</button></div>
          </form>
        )}
      </section>
      {profile && (
        <SmtpEditor draft={profile} saving={saveSmtp.isPending} onClose={() => setProfile(null)}
          onTest={async () => { if (profile.id) runTest(number(profile.id)); }}
          onSave={async value => {
            await saveSmtp.mutateAsync({ id: value.id ? number(value.id) : undefined, profileName: text(value.profileName), host: text(value.host), port: number(value.port), secure: bool(value.secure), username: text(value.username) || null, password: text(value.password) || undefined, credentialReference: text(value.credentialReference) || null, fromName: text(value.fromName), fromEmail: text(value.fromEmail), enabled: bool(value.enabled), isDefault: bool(value.isDefault), priority: number(value.priority) });
            setProfile(null);
          }}
        />
      )}
    </>
  );
}

function SmtpEditor({ draft, saving, onClose, onSave, onTest }: {
  draft: RecordValue; saving: boolean; onClose: () => void;
  onSave: (value: RecordValue) => Promise<void>; onTest?: () => Promise<void>;
}) {
  const [value, setValue] = useState(draft);
  const update = (key: string, next: unknown) => setValue(current => ({ ...current, [key]: next }));
  return (
    <div className="admin-drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="smtp-editor-title" onKeyDown={event => { if (event.key === "Escape") onClose(); }}>
      <form className="admin-drawer" onSubmit={async event => { event.preventDefault(); await onSave(value); }}>
        <div className="admin-drawer-head">
          <div><h2 id="smtp-editor-title">SMTP profile</h2><p>Credentials remain server-side. Passwords are encrypted server-side before storage. No separate encryption key is needed.</p></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" autoFocus><X aria-hidden="true" /></button>
        </div>
        <div className="field"><label htmlFor="smtp-name">Profile name</label><input id="smtp-name" required value={text(value.profileName)} onChange={event => update("profileName", event.target.value)} /></div>
        <div className="admin-field-row">
          <div className="field"><label htmlFor="smtp-host">Host</label><input id="smtp-host" required value={text(value.host)} onChange={event => update("host", event.target.value)} /></div>
          <div className="field"><label htmlFor="smtp-port">Port</label><input id="smtp-port" required type="number" min="1" max="65535" value={number(value.port)} onChange={event => update("port", number(event.target.value))} /></div>
        </div>
        <div className="field"><label htmlFor="smtp-username">Username</label><input id="smtp-username" value={text(value.username)} onChange={event => update("username", event.target.value)} autoComplete="username" /></div>
        <div className="field"><label htmlFor="smtp-password">New password {bool(value.passwordConfigured) && "(leave blank to keep current)"}</label><input id="smtp-password" type="password" value={text(value.password)} onChange={event => update("password", event.target.value)} autoComplete="new-password" /></div>
        <div className="field"><label htmlFor="smtp-ref">Credential reference (optional)</label><input id="smtp-ref" value={text(value.credentialReference)} onChange={event => update("credentialReference", event.target.value)} /></div>
        <p className="field-hint">Optional note only — for example, where you keep this password. It is never used to send mail, so leave it blank when you enter a password above.</p>
        <div className="admin-field-row">
          <div className="field"><label htmlFor="smtp-from-name">From name</label><input id="smtp-from-name" required value={text(value.fromName)} onChange={event => update("fromName", event.target.value)} /></div>
          <div className="field"><label htmlFor="smtp-from-email">From email</label><input id="smtp-from-email" required type="email" value={text(value.fromEmail)} onChange={event => update("fromEmail", event.target.value)} /></div>
        </div>
        <div className="admin-field-row">
          <div className="field"><label htmlFor="smtp-priority">Priority</label><input id="smtp-priority" type="number" min="1" value={number(value.priority)} onChange={event => update("priority", number(event.target.value))} /></div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
          <label className="admin-check"><input type="checkbox" checked={bool(value.secure)} onChange={event => update("secure", event.target.checked)} /> TLS/secure</label>
          <label className="admin-check"><input type="checkbox" checked={bool(value.enabled)} onChange={event => update("enabled", event.target.checked)} /> Enabled</label>
          <label className="admin-check"><input type="checkbox" checked={bool(value.isDefault)} onChange={event => update("isDefault", event.target.checked)} /> Default</label>
        </div>
        <div className="admin-form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>Save SMTP profile</button>
          {bool(value.id) && onTest ? <button type="button" className="btn btn-secondary" onClick={onTest}>Send test email</button> : null}
        </div>
        {!bool(value.id) && <p className="field-hint">Save the profile first, then send a test email to any normal address from here or from the profile list.</p>}
      </form>
    </div>
  );
}

/* ---------- Donations ---------- */

function DonationsManager() {
  const records = trpc.cms.admin.list.useQuery("donation");
  const integrations = trpc.cms.admin.list.useQuery("integration");
  const donations = (records.data ?? []) as unknown as RecordValue[];
  const stripe = ((integrations.data ?? []) as unknown as RecordValue[]).find(item => text(item.key) === "stripe.donations");
  if (records.isLoading || integrations.isLoading) return <LoadingPanel />;
  const loadError = records.error ?? integrations.error;
  if (loadError) return <ErrorPanel message={loadError.message} onRetry={() => { records.refetch(); integrations.refetch(); }} />;
  return (
    <>
      <AdminTitle title="Donations" description="Financial status is read-only in the CMS. Successful payments must be verified by a provider webhook, never by a manual status change." />
      <div className="admin-warning">
        <AlertTriangle size={20} aria-hidden="true" />
        <div><strong>Stripe integration is intentionally blocked.</strong><p>{text(stripe?.note) || "Stripe is not configured."}</p></div>
      </div>
      {donations.length ? (
        <div className="card admin-card" style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead><tr><th>Date</th><th>Donor</th><th>Amount</th><th>Provider</th><th>Status</th></tr></thead>
            <tbody>
              {donations.map(item => (
                <tr key={number(item.id)}>
                  <td>{new Date(text(item.createdAt)).toLocaleDateString()}</td>
                  <td>{text(item.donorName) || text(item.donorEmail) || "—"}</td>
                  <td>{text(item.currency)} {number(item.amountMinor) / 100}</td>
                  <td>{text(item.provider)}</td><td>{text(item.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyPanel text="No donation records. No checkout is available while the India eligibility restriction applies." />}
    </>
  );
}

/* ---------- API settings ---------- */

const defaultApiSettings: Record<string, RecordValue> = {
  "prayer.aladhan": { key: "prayer.aladhan", provider: "AlAdhan Prayer Times", status: "live", publicConfig: JSON.stringify({ enabled: true, endpoint: "https://api.aladhan.com/v1/timings", geolocationEndpoint: "https://ipwho.is/{ip}", method: 2 }, null, 2), note: "Prayer times use the visitor IP to estimate location. IP addresses are not stored." },
  "events.aladhan": { key: "events.aladhan", provider: "AlAdhan Islamic Calendar", status: "live", publicConfig: JSON.stringify({ enabled: true, endpoint: "https://api.aladhan.com/v1/hToG?date={date}", currentDateEndpoint: "https://api.aladhan.com/v1/gToH?date={date}", calendarEndpoint: "https://api.aladhan.com/v1/hToGCalendar/{month}/{year}", timezone: "Asia/Kolkata", adjustment: 0 }, null, 2), note: "Important Islamic dates are converted from Hijri dates by AlAdhan. Local moon-sighting announcements can differ by one day." },
};

function prettyJson(value: unknown) {
  try { return JSON.stringify(JSON.parse(text(value)), null, 2); } catch { return text(value); }
}

function ApiIntegrationEditor({ initial, title, description, saving, onSave }: {
  initial: RecordValue; title: string; description: string; saving: boolean; onSave: (value: RecordValue) => Promise<void>;
}) {
  const [value, setValue] = useState(initial);
  useEffect(() => setValue(initial), [initial.key, initial.id]);
  const update = (key: string, next: unknown) => setValue(current => ({ ...current, [key]: next }));
  return (
    <section className="card admin-card">
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1 }}><h2>{title}</h2><p>{description}</p></div>
        <span className={`admin-status status-${text(value.status)}`}>{text(value.status) || "not configured"}</span>
      </div>
      <form onSubmit={async event => { event.preventDefault(); await onSave(value); }}>
        <div className="admin-field-row">
          <div className="field"><label htmlFor={`api-provider-${text(value.key)}`}>Provider</label><input id={`api-provider-${text(value.key)}`} required value={text(value.provider)} onChange={event => update("provider", event.target.value)} /></div>
          <div className="field">
            <label htmlFor={`api-status-${text(value.key)}`}>Status</label>
            <select id={`api-status-${text(value.key)}`} value={text(value.status)} onChange={event => update("status", event.target.value)}>
              <option value="live">Live</option><option value="test">Test</option><option value="disabled">Disabled</option><option value="not_configured">Not configured</option>
            </select>
          </div>
        </div>
        <div className="field"><label htmlFor={`api-config-${text(value.key)}`}>Public API settings (JSON)</label><textarea id={`api-config-${text(value.key)}`} className="input-code" required rows={8} spellCheck={false} value={text(value.publicConfig)} onChange={event => update("publicConfig", event.target.value)} /></div>
        <div className="field"><label htmlFor={`api-note-${text(value.key)}`}>Admin note</label><textarea id={`api-note-${text(value.key)}`} rows={3} value={text(value.note)} onChange={event => update("note", event.target.value)} /></div>
        <div className="admin-form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}><Save size={16} aria-hidden="true" /> {saving ? "Saving…" : "Save API settings"}</button>
          <button type="button" className="btn btn-secondary" onClick={() => update("publicConfig", prettyJson(value.publicConfig))}>Format JSON</button>
        </div>
      </form>
    </section>
  );
}

function ApiSettingsPage() {
  const list = trpc.cms.admin.list.useQuery("integration");
  const save = trpc.cms.admin.saveIntegration.useMutation({ onSuccess: () => list.refetch() });
  const entries = (list.data ?? []) as unknown as RecordValue[];
  if (list.isLoading) return <LoadingPanel />;
  if (list.isError) return <ErrorPanel message={list.error?.message ?? "Unknown error"} onRetry={() => list.refetch()} />;
  return (
    <>
      <AdminTitle title="API settings" description="Control the public prayer-time and Islamic-calendar providers. Public settings contain endpoints and calculation choices only; secrets are never shown here." />
      {Object.entries(defaultApiSettings).map(([key, fallback]) => {
        const stored = entries.find(item => text(item.key) === key);
        const initial = stored ? { ...fallback, ...stored, publicConfig: prettyJson(stored.publicConfig) } : fallback;
        const title = key === "prayer.aladhan" ? "Prayer times & visitor location" : "Islamic events calendar";
        const description = key === "prayer.aladhan" ? "Uses IP geolocation to estimate the visitor timezone and AlAdhan for local prayer timings." : "Converts Ramadan, Eid and other configured Hijri dates into upcoming Gregorian dates.";
        return (
          <ApiIntegrationEditor key={key} initial={initial} title={title} description={description} saving={save.isPending}
            onSave={async value => {
              await save.mutateAsync({ id: value.id ? number(value.id) : undefined, key, provider: text(value.provider), status: (["not_configured", "blocked", "test", "live", "disabled"] as const).includes(value.status as "live") ? value.status as "not_configured" | "blocked" | "test" | "live" | "disabled" : "not_configured", publicConfig: text(value.publicConfig), privateReference: text(value.privateReference) || null, note: text(value.note) || null });
            }}
          />
        );
      })}
      <section className="card admin-card">
        <h2>How dates are kept current</h2>
        <p>API events are generated at request time, cached briefly, and filtered against the visitor’s current date. Once a date passes it is removed automatically; the next upcoming year is fetched without manual database edits. School events remain managed in the Events section.</p>
      </section>
    </>
  );
}

/* ---------- Settings ---------- */

function SettingsPage() {
  const nav = trpc.cms.admin.list.useQuery("navigation");
  const saveNav = trpc.cms.admin.saveNavigation.useMutation({ onSuccess: () => nav.refetch() });
  const remove = trpc.cms.admin.remove.useMutation({ onSuccess: () => nav.refetch() });
  const items = (nav.data ?? []) as unknown as RecordValue[];
  const [newItem, setNewItem] = useState({ area: "header", labelEn: "", labelUr: "", labelAr: "", href: "", external: false, sortOrder: items.length + 1, published: true });
  return (
    <>
      <AdminTitle title="Website settings" description="Edit footer/header navigation, site-wide metadata, footer wording and multilingual content. Changes are immediately reflected by the public CMS data." />
      <section className="card admin-card">
        <h2>Navigation menu</h2>
        <div className="admin-settings-list">
          {items.map(item => (
            <div key={number(item.id)}>
              <div><strong>{text(item.labelEn)}</strong><small>{text(item.area)} · {text(item.href)} · {bool(item.published) ? "Published" : "Hidden"}</small></div>
              <span className="admin-row-actions"><button type="button" className="danger" onClick={() => { if (confirm("Remove this navigation item?")) remove.mutate({ entity: "navigation", id: number(item.id) }); }}>Remove</button></span>
            </div>
          ))}
        </div>
        <form className="admin-inline-form" onSubmit={async event => {
          event.preventDefault();
          await saveNav.mutateAsync(newItem as { area: "header" | "footer" | "important"; labelEn: string; labelUr: string; labelAr: string; href: string; external: boolean; sortOrder: number; published: boolean });
          setNewItem({ ...newItem, labelEn: "", labelUr: "", labelAr: "", href: "", sortOrder: newItem.sortOrder + 1 });
        }}>
          <select value={newItem.area} onChange={event => setNewItem({ ...newItem, area: event.target.value })} aria-label="Navigation area">
            <option value="header">Header</option><option value="footer">Footer</option><option value="important">Important</option>
          </select>
          <input required placeholder="English label" value={newItem.labelEn} onChange={event => setNewItem({ ...newItem, labelEn: event.target.value })} aria-label="English label" />
          <input required placeholder="URL" value={newItem.href} onChange={event => setNewItem({ ...newItem, href: event.target.value })} aria-label="URL" />
          <button className="btn btn-secondary" type="submit">Add link</button>
        </form>
        <p className="admin-help">Use the Footer settings block below to edit the full copyright sentence, automatic/custom year behaviour, legal text and language selector.</p>
      </section>
      <ContentEditor groups={["site", "footer", "seo", "contact", "live", "donation"]} />
    </>
  );
}

/* ---------- Announcements ---------- */

function AnnouncementsManager() {
  const list = trpc.cms.admin.list.useQuery("announcement");
  const save = trpc.cms.admin.saveAnnouncement.useMutation({ onSuccess: () => list.refetch() });
  const remove = trpc.cms.admin.remove.useMutation({ onSuccess: () => list.refetch() });
  const entries = (list.data ?? []) as unknown as RecordValue[];
  const [draft, setDraft] = useState<RecordValue | null>(null);
  const [language, setLanguage] = useState<Language>("en");
  const [preview, setPreview] = useState(false);
  const blank = () => ({ titleEn: "", titleUr: "", titleAr: "", bodyEn: "", bodyUr: "", bodyAr: "", display: "banner", target: "all", targetRoutes: "[]", startsAt: "", endsAt: "", active: true });
  if (list.isLoading) return <LoadingPanel />;
  if (list.isError) return <ErrorPanel message={list.error?.message ?? "Unknown error"} onRetry={() => list.refetch()} />;
  const toDateInput = (value: unknown) => value ? new Date(text(value)).toISOString().slice(0, 16) : "";
  return (
    <>
      <AdminTitle title="Announcements" description="Banner or popup notices for the public website, in English, Urdu and Arabic, with page targeting and scheduling.">
        <button type="button" className="btn btn-primary" onClick={() => { setDraft(blank()); setPreview(false); }}><Plus size={16} aria-hidden="true" /> Add announcement</button>
      </AdminTitle>
      {entries.length ? (
        <div className="card admin-card" style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead><tr><th>Title</th><th>Display</th><th>Target</th><th>Active</th><th /></tr></thead>
            <tbody>
              {entries.map(item => (
                <tr key={number(item.id)}>
                  <td>{text(item.titleEn)}</td><td>{text(item.display)}</td><td>{text(item.target)}</td><td>{bool(item.active) ? "Yes" : "No"}</td>
                  <td><span className="admin-row-actions"><button type="button" onClick={() => { setDraft({ ...item, startsAt: toDateInput(item.startsAt), endsAt: toDateInput(item.endsAt) }); setPreview(false); }}>Edit</button></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyPanel text="No announcements yet." />}
      {draft && (
        <section className="card admin-card">
          <h2>{draft.id ? "Edit announcement" : "New announcement"}</h2>
          <form onSubmit={async event => {
            event.preventDefault();
            await save.mutateAsync({ id: draft.id ? number(draft.id) : undefined, titleEn: text(draft.titleEn), titleUr: text(draft.titleUr) || null, titleAr: text(draft.titleAr) || null, bodyEn: text(draft.bodyEn) || null, bodyUr: text(draft.bodyUr) || null, bodyAr: text(draft.bodyAr) || null, display: draft.display === "popup" ? "popup" : "banner", target: (["all", "home", "routes"] as const).includes(draft.target as "all") ? draft.target as "all" | "home" | "routes" : "all", targetRoutes: text(draft.targetRoutes) || null, startsAt: text(draft.startsAt) ? new Date(text(draft.startsAt)) : null, endsAt: text(draft.endsAt) ? new Date(text(draft.endsAt)) : null, active: bool(draft.active) });
            setDraft(null);
          }}>
            <LangTabs language={language} onChange={setLanguage} />
            <div className="field"><label htmlFor="ann-title">Title</label><input id="ann-title" required value={text(draft[fieldName("title", language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => setDraft({ ...draft, [fieldName("title", language)]: event.target.value })} /></div>
            <div className="field"><label htmlFor="ann-body">Body</label><textarea id="ann-body" rows={4} value={text(draft[fieldName("body", language)])} dir={language === "en" ? "ltr" : "rtl"} onChange={event => setDraft({ ...draft, [fieldName("body", language)]: event.target.value })} /></div>
            <div className="admin-field-row">
              <div className="field"><label htmlFor="ann-display">Display</label><select id="ann-display" value={text(draft.display)} onChange={event => setDraft({ ...draft, display: event.target.value })}><option value="banner">Banner</option><option value="popup">Popup</option></select></div>
              <div className="field"><label htmlFor="ann-target">Target</label><select id="ann-target" value={text(draft.target)} onChange={event => setDraft({ ...draft, target: event.target.value })}><option value="all">All pages</option><option value="home">Home only</option><option value="routes">Selected routes</option></select></div>
            </div>
            <div className="field"><label htmlFor="ann-routes">Target routes (JSON array, e.g. ["/about", "/events"])</label><textarea id="ann-routes" className="input-code" rows={2} value={text(draft.targetRoutes)} onChange={event => setDraft({ ...draft, targetRoutes: event.target.value })} /></div>
            <div className="admin-field-row">
              <div className="field"><label htmlFor="ann-start">Start</label><input id="ann-start" type="datetime-local" value={text(draft.startsAt)} onChange={event => setDraft({ ...draft, startsAt: event.target.value })} /></div>
              <div className="field"><label htmlFor="ann-end">End</label><input id="ann-end" type="datetime-local" value={text(draft.endsAt)} onChange={event => setDraft({ ...draft, endsAt: event.target.value })} /></div>
            </div>
            <label className="admin-check"><input type="checkbox" checked={bool(draft.active)} onChange={event => setDraft({ ...draft, active: event.target.checked })} /> Active</label>
            <div className="admin-form-actions">
              <button type="submit" className="btn btn-primary" disabled={save.isPending}>Save announcement</button>
              <button type="button" className="btn btn-secondary" onClick={() => setPreview(!preview)}>Preview</button>
              {bool(draft.id) && <button type="button" className="btn btn-secondary" onClick={async () => { if (confirm("Delete this announcement?")) { await remove.mutateAsync({ entity: "announcement", id: number(draft.id) }); setDraft(null); } }}>Delete</button>}
            </div>
          </form>
          {preview && (
            <div className="admin-preview">
              <h3>Preview ({text(draft.display)})</h3>
              <p><strong>{text(draft[fieldName("title", language)])}</strong></p>
              <p>{text(draft[fieldName("body", language)])}</p>
              <p className="admin-muted">Target: {text(draft.target)} · Active: {bool(draft.active) ? "yes" : "no"}</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}

/* ---------- Maintenance ---------- */

function MaintenanceManager() {
  const query = trpc.cms.admin.maintenance.useQuery();
  const save = trpc.cms.admin.setMaintenance.useMutation({ onSuccess: () => query.refetch() });
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState(false);
  useEffect(() => { if (query.data) { setEnabled(query.data.enabled); setMessage(query.data.message); } }, [query.data]);
  if (query.isLoading) return <LoadingPanel />;
  if (query.isError) return <ErrorPanel message={query.error?.message ?? "Unknown error"} onRetry={() => query.refetch()} />;
  return (
    <>
      <AdminTitle title="Maintenance" description="When maintenance mode is on, visitors see a maintenance notice. Signed-in administrators can still browse the public site." />
      <section className="card admin-card">
        <form onSubmit={async event => { event.preventDefault(); await save.mutateAsync({ enabled, message: message || null }); }}>
          <label className="admin-check"><input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} /> Maintenance mode is ON</label>
          <div className="field" style={{ marginTop: 12 }}>
            <label htmlFor="maintenance-message">Maintenance message</label>
            <textarea id="maintenance-message" rows={4} value={message} onChange={event => setMessage(event.target.value)} placeholder="The website is under maintenance. Please check back soon." />
          </div>
          <div className="admin-form-actions">
            <button type="submit" className="btn btn-primary" disabled={save.isPending}>Save maintenance settings</button>
            <button type="button" className="btn btn-secondary" onClick={() => setPreview(!preview)}>Preview notice</button>
          </div>
        </form>
        {preview && (
          <div className="admin-preview">
            <h3>Visitor preview</h3>
            <p><strong>Temporarily unavailable</strong></p>
            <p>{message || "The website is under maintenance. Please check back soon."}</p>
          </div>
        )}
      </section>
    </>
  );
}

/* ---------- Users ---------- */

function UsersManager() {
  const list = trpc.cms.admin.list.useQuery("user");
  const updateRole = trpc.cms.admin.updateUserRole.useMutation({ onSuccess: () => list.refetch() });
  const remove = trpc.cms.admin.deleteUser.useMutation({ onSuccess: () => list.refetch(), onError: error => alert(error.message) });
  const entries = (list.data ?? []) as unknown as RecordValue[];
  if (list.isLoading) return <LoadingPanel />;
  if (list.isError) return <ErrorPanel message={list.error?.message ?? "Unknown error"} onRetry={() => list.refetch()} />;
  return (
    <>
      <AdminTitle title="Users" description="Accounts recorded in the users table. The env admin account signs in without a database row and cannot be deleted here; the last administrator account is protected." />
      {entries.length ? (
        <div className="card admin-card" style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Last signed in</th><th /></tr></thead>
            <tbody>
              {entries.map(item => (
                <tr key={number(item.id)}>
                  <td>{text(item.name) || "—"}</td><td>{text(item.email) || "—"}</td>
                  <td>
                    <select value={text(item.role)} onChange={event => updateRole.mutate({ id: number(item.id), role: event.target.value === "admin" ? "admin" : "user" })} aria-label="User role">
                      <option value="user">user</option><option value="admin">admin</option>
                    </select>
                  </td>
                  <td>{item.lastSignedIn ? new Date(text(item.lastSignedIn)).toLocaleString() : "—"}</td>
                  <td><span className="admin-row-actions"><button type="button" className="danger" onClick={() => { if (confirm("Delete this user?")) remove.mutate({ id: number(item.id) }); }}>Delete</button></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyPanel text="No users recorded in the database. The env admin account still signs in." />}
    </>
  );
}

/* ---------- Diagnostics + audit ---------- */

function AlertsPanel() {
  const query = trpc.cms.admin.alerts.useQuery();
  if (query.isLoading) return <LoadingPanel />;
  if (query.isError || !query.data) return <ErrorPanel message={query.error?.message ?? "Unknown error"} onRetry={() => query.refetch()} />;
  const alerts = query.data.alerts;
  return (
    <>
      <AdminTitle title="Alerts" description="Admin notifications live here — never on the public website." />
      {alerts.length === 0 ? (
        <div className="card admin-card"><p style={{ margin: 0 }}>No alerts — everything looks good.</p></div>
      ) : alerts.map((alert, index) => (
        <div key={index} className={`card admin-card admin-alert is-${alert.severity}`}>
          <div className="admin-alert-head">
            {alert.severity === "warning" ? <AlertTriangle size={18} aria-hidden="true" /> : <Bell size={18} aria-hidden="true" />}
            <strong>{alert.title}</strong>
          </div>
          <p style={{ margin: "6px 0 0" }}>{alert.detail}</p>
          {alert.href && <p style={{ margin: "10px 0 0" }}><Link href={alert.href} className="text-link">Open</Link></p>}
        </div>
      ))}
    </>
  );
}

function DiagnosticsPanel() {
  const query = trpc.cms.admin.diagnostics.useQuery();
  if (query.isLoading) return <LoadingPanel />;
  if (query.isError || !query.data) return <ErrorPanel message={query.error?.message ?? "Unknown error"} onRetry={() => query.refetch()} />;
  const d = query.data;
  return (
    <>
      <AdminTitle title="Diagnostics" description="Configuration state only — no secret values are shown here." />
      <div className="card admin-card" style={{ overflowX: "auto" }}>
        <table className="admin-table">
          <tbody>
            <tr><td>Build</td><td>{d.buildTag}</td></tr>
            <tr><td>Database connected</td><td>{d.dbConnected ? "Yes" : "No"}</td></tr>
            <tr><td>Database response time</td><td>{typeof d.dbLatencyMs === "number" ? `${d.dbLatencyMs} ms` : "Unavailable — if admin pages hang, this is the number to report"}</td></tr>
            <tr><td>Database tables</td><td>{d.dbTablesOk ? "OK" : "Missing or unreachable — run npm run db:migrate once on the server, then reload"}</td></tr>
            {d.dbTablesError ? <tr><td>Database error</td><td>{d.dbTablesError}</td></tr> : null}
            <tr><td>Migration folder</td><td>{d.migrationFolder}</td></tr>
            <tr><td>Storage mode</td><td>{d.storageMode}</td></tr>
            <tr><td>Public origin configured</td><td>{d.publicOriginConfigured ? "Yes" : "No"}</td></tr>
            <tr><td>SMTP configured</td><td>{d.smtpConfigured ? "Yes" : "No"}</td></tr>
            <tr><td>Maintenance mode</td><td>{d.maintenance.enabled ? "ON" : "Off"}</td></tr>
            {Object.entries(d.envSet).map(([name, set]) => <tr key={name}><td>Env {name}</td><td>{set ? "Set" : "Not set"}</td></tr>)}
          </tbody>
        </table>
      </div>
    </>
  );
}

function AuditManager() {
  const list = trpc.cms.admin.list.useQuery("audit");
  const entries = (list.data ?? []) as unknown as RecordValue[];
  if (list.isLoading) return <LoadingPanel />;
  if (list.isError) return <ErrorPanel message={list.error?.message ?? "Unknown error"} onRetry={() => list.refetch()} />;
  return (
    <>
      <AdminTitle title="Audit log" description="Read-only record of CMS actions, latest 100 entries." />
      {entries.length ? (
        <div className="card admin-card" style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead><tr><th>Date</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead>
            <tbody>
              {entries.map(item => (
                <tr key={number(item.id)}>
                  <td>{new Date(text(item.createdAt)).toLocaleString()}</td>
                  <td>{item.actorUserId == null ? "—" : text(item.actorUserId)}</td>
                  <td>{text(item.action)}</td>
                  <td>{text(item.entity)}{item.entityId ? ` (${text(item.entityId)})` : ""}</td>
                  <td>{text(item.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyPanel text="No audit entries yet." />}
    </>
  );
}

/* ---------- Route ---------- */

function AdminRoute() {
  const [path] = useLocation();
  let page: React.ReactNode;
  switch (path) {
    case "/admin/dashboard": page = <Dashboard />; break;
    case "/admin/alerts": page = <AlertsPanel />; break;
    case "/admin/content": page = <><AdminTitle title="Website content" description="Manage home, About, educational programmes, facilities, live stream content, donation copy and every language variant." /><ContentEditor /></>; break;
    case "/admin/gallery": page = <GalleryManager />; break;
    case "/admin/teachers": page = <FacultyManager />; break;
    case "/admin/events": page = <EventManager />; break;
    case "/admin/live": page = <><AdminTitle title="Live stream" description="Set what the public Live page shows: stream status, video URL and schedule, from the live.stream content block." /><ContentEditor groups={["live"]} /></>; break;
    case "/admin/announcements": page = <AnnouncementsManager />; break;
    case "/admin/maintenance": page = <MaintenanceManager />; break;
    case "/admin/messages": page = <MessagesManager />; break;
    case "/admin/email": page = <EmailManager />; break;
    case "/admin/donations": page = <DonationsManager />; break;
    case "/admin/api": page = <ApiSettingsPage />; break;
    case "/admin/users": page = <UsersManager />; break;
    case "/admin/diagnostics": page = <DiagnosticsPanel />; break;
    case "/admin/audit": page = <AuditManager />; break;
    case "/admin/settings": page = <SettingsPage />; break;
    default: page = <Dashboard />;
  }
  return <AdminShell>{page}</AdminShell>;
}

export default AdminRoute;
