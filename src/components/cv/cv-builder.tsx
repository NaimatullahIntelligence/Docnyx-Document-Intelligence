"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  GripVertical,
  Loader2,
  Plus,
  Save,
  Trash2,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  createEmptyCv,
  countWords,
  PERSONAL_FIELD_LABELS,
  PERSONAL_FIELD_ORDER,
  type CvDocument,
  type CvExperienceItem,
  type CvPhoto,
  type PersonalFieldKey,
} from "@/lib/cv/model";
import { PhotoEditor } from "@/components/cv/photo-editor";
import { CV_TEMPLATES } from "@/lib/cv/templates";
import {
  applyCountryToCv,
  createEmptyCvForCountry,
  getCountryTemplate,
  isCountryTemplateId,
  resolveTemplate,
} from "@/lib/cv/country-templates";
import { COUNTRY_PACKS, CONVENTION_LABELS, getCountryPack, paperLabel } from "@/lib/cv/countries";
import { renderCvHtml } from "@/lib/cv/render";
import { cn } from "@/lib/utils";

type OutputFile = { name: string; mime: string; data: string };

type ApiResponse = {
  ok: boolean;
  error?: string;
  files?: OutputFile[];
};

const SECTION_LABELS: Record<string, string> = {
  objective: "Career Objective",
  summary: "Summary",
  experience: "Experience",
  responsibilities: "Roles & Responsibilities",
  education: "Education",
  skills: "Skills",
  computerSkills: "Computer Skills",
  technicalSkills: "Technical Skills",
  skillsCompetencies: "Skills & Competencies",
  projects: "Projects",
  certifications: "Certifications",
  languages: "Languages",
  awards: "Awards",
  declaration: "Declaration",
};

export function CvBuilder({
  initial,
  initialTemplateId,
  initialCountry,
}: {
  initial?: CvDocument;
  initialTemplateId?: string;
  initialCountry?: string;
}) {
  const [cv, setCv] = useState<CvDocument>(() => {
    const base = initial ?? (initialCountry ? createEmptyCvForCountry(initialCountry) : createEmptyCv());
    return initialTemplateId ? { ...base, templateId: initialTemplateId } : base;
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(initial?.id ?? null);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(() => JSON.stringify(cv));

  const template = useMemo(() => resolveTemplate(cv.templateId), [cv.templateId]);
  const countryPack = getCountryPack(cv.country);
  const activeCountryTemplate = isCountryTemplateId(cv.templateId) ? template : null;
  const countryTemplateForPack = countryPack.code !== "INT" ? getCountryTemplate(countryPack.code) : null;
  const personalFieldKeys = cv.personalFields ?? template.personalFields ?? [];
  const templateExpectsPhoto = template.photo === "left" || template.photo === "right";
  const photoWidthMm = template.photoWidthMm && template.photoWidthMm > 0 ? template.photoWidthMm : 28;

  const preview = useMemo(() => renderCvHtml(cv, template), [cv, template]);

  const dirty = savedSnapshot !== null && JSON.stringify(cv) !== savedSnapshot;

  const patch = useCallback((changes: Partial<CvDocument>) => {
    setCv((current) => ({ ...current, ...changes }));
  }, []);

  const updateSection = useCallback((id: string, changes: Partial<CvDocument["sections"][number]>) => {
    setCv((current) => ({
      ...current,
      sections: current.sections.map((section) => (section.id === id ? { ...section, ...changes } : section)),
    }));
  }, []);

  const togglePersonalField = useCallback((key: PersonalFieldKey, enabled: boolean) => {
    setCv((current) => {
      const currentFields = current.personalFields ?? resolveTemplate(current.templateId).personalFields ?? [];
      const next = new Set(currentFields);
      if (enabled) next.add(key);
      else next.delete(key);
      return { ...current, personalFields: PERSONAL_FIELD_ORDER.filter((field) => next.has(field)) };
    });
  }, []);

  const setPhoto = useCallback((photo: CvPhoto | undefined) => {
    setCv((current) => ({ ...current, photo, photoEnabled: photo ? true : current.photoEnabled }));
  }, []);

  const setPhotoEnabled = useCallback((enabled: boolean) => {
    setCv((current) => ({ ...current, photoEnabled: enabled, photo: enabled ? current.photo : undefined }));
  }, []);

  const moveSection = useCallback((id: string, direction: -1 | 1) => {
    setCv((current) => {
      const index = current.sections.findIndex((section) => section.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.sections.length) return current;
      const sections = [...current.sections];
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...current, sections };
    });
  }, []);

  const addExperience = useCallback(() => {
    setCv((current) => ({
      ...current,
      experience: [
        ...current.experience,
        { id: crypto.randomUUID(), role: "", company: "", bullets: [] } as CvExperienceItem,
      ],
    }));
  }, []);

  const updateExperience = useCallback((id: string, changes: Partial<CvExperienceItem>) => {
    setCv((current) => ({
      ...current,
      experience: current.experience.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    }));
  }, []);

  const removeExperience = useCallback((id: string) => {
    setCv((current) => ({ ...current, experience: current.experience.filter((item) => item.id !== id) }));
  }, []);

  const addResponsibility = useCallback(() => {
    setCv((current) => ({
      ...current,
      responsibilities: [...(current.responsibilities ?? []), { id: crypto.randomUUID(), heading: "", bullets: [] }],
    }));
  }, []);

  const updateResponsibility = useCallback((id: string, changes: Partial<CvDocument["responsibilities"][number]>) => {
    setCv((current) => ({
      ...current,
      responsibilities: (current.responsibilities ?? []).map((item) => (item.id === id ? { ...item, ...changes } : item)),
    }));
  }, []);

  const removeResponsibility = useCallback((id: string) => {
    setCv((current) => ({ ...current, responsibilities: (current.responsibilities ?? []).filter((item) => item.id !== id) }));
  }, []);

  const addEducation = useCallback(() => {
    setCv((current) => ({
      ...current,
      education: [...current.education, { id: crypto.randomUUID(), degree: "", institution: "" }],
    }));
  }, []);

  const updateEducation = useCallback((id: string, changes: Partial<CvDocument["education"][number]>) => {
    setCv((current) => ({
      ...current,
      education: current.education.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    }));
  }, []);

  const removeEducation = useCallback((id: string) => {
    setCv((current) => ({ ...current, education: current.education.filter((item) => item.id !== id) }));
  }, []);

  const addSkillGroup = useCallback(() => {
    setCv((current) => ({
      ...current,
      skills: [...current.skills, { id: crypto.randomUUID(), label: "Skills", items: [] }],
    }));
  }, []);

  const updateSkillGroup = useCallback((id: string, changes: Partial<CvDocument["skills"][number]>) => {
    setCv((current) => ({
      ...current,
      skills: current.skills.map((group) => (group.id === id ? { ...group, ...changes } : group)),
    }));
  }, []);

  const removeSkillGroup = useCallback((id: string) => {
    setCv((current) => ({ ...current, skills: current.skills.filter((group) => group.id !== id) }));
  }, []);

  const addProject = useCallback(() => {
    setCv((current) => ({
      ...current,
      projects: [...current.projects, { id: crypto.randomUUID(), name: "", bullets: [] }],
    }));
  }, []);

  const updateProject = useCallback((id: string, changes: Partial<CvDocument["projects"][number]>) => {
    setCv((current) => ({
      ...current,
      projects: current.projects.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    }));
  }, []);

  const removeProject = useCallback((id: string) => {
    setCv((current) => ({ ...current, projects: current.projects.filter((item) => item.id !== id) }));
  }, []);

  async function exportCv(format: "docx" | "pdf" | "html") {
    setBusy(`export-${format}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/cv/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cv, format }),
      });
      const data = (await res.json()) as ApiResponse;
      if (!data.ok || !data.files?.[0]) {
        setError(data.error ?? "The export failed.");
        return;
      }
      const file = data.files[0];
      const blob = new Blob([Uint8Array.from(atob(file.data), (char) => char.charCodeAt(0))], {
        type: file.mime,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      anchor.click();
      URL.revokeObjectURL(url);
      setNotice(`Downloaded ${file.name}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The export failed.");
    } finally {
      setBusy(null);
    }
  }

  async function saveCv() {
    setBusy("save");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/cv/versions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: savedId ?? undefined,
          name: cv.name,
          templateId: cv.templateId,
          cv,
        }),
      });
      const data = (await res.json()) as ApiResponse & { id?: string };
      if (!data.ok) {
        setError(data.error ?? "The CV was not saved. Sign in to save versions.");
        return;
      }
      setSavedId(data.id ?? null);
      setSavedSnapshot(JSON.stringify(cv));
      setNotice("Saved to your account.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The CV was not saved.");
    } finally {
      setBusy(null);
    }
  }

  function printPreview() {
    const frame = document.getElementById("cv-preview-frame") as HTMLIFrameElement | null;
    if (!frame) return;
    const document_ = frame.contentDocument;
    if (!document_) return;
    document_.open();
    document_.write(preview);
    document_.close();
    frame.contentWindow?.print();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <Label htmlFor="cv-name">CV name</Label>
            <Input
              id="cv-name"
              value={cv.name}
              onChange={(event) => patch({ name: event.target.value })}
              className="mt-1"
              placeholder="Product Designer CV"
            />
          </div>
          <div className="min-w-0 flex-1">
            <Label htmlFor="cv-target-role">Target role (optional)</Label>
            <Input
              id="cv-target-role"
              value={cv.targetRole ?? ""}
              onChange={(event) => patch({ targetRole: event.target.value })}
              className="mt-1"
              placeholder="Senior Product Designer"
            />
          </div>
          <div className="min-w-48">
            <Label htmlFor="cv-template">Layout</Label>
            <Select value={cv.templateId} onValueChange={(value) => patch({ templateId: value })}>
              <SelectTrigger id="cv-template" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {isCountryTemplateId(cv.templateId) ? (
                  <SelectItem value={cv.templateId}>{template.name}</SelectItem>
                ) : null}
                {CV_TEMPLATES.map((candidate) => (
                  <SelectItem key={candidate.id} value={candidate.id}>
                    {candidate.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-52">
            <Label htmlFor="cv-country">Country / region</Label>
            <Select
              value={countryPack.code}
              onValueChange={(value) => setCv((current) => applyCountryToCv(current, value))}
            >
              <SelectTrigger id="cv-country" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COUNTRY_PACKS.map((pack) => (
                  <SelectItem key={pack.code} value={pack.code}>
                    {pack.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div
          className={cn(
            "flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm",
            activeCountryTemplate
              ? "border-primary/40 bg-primary/5"
              : "border-border bg-muted/30 text-muted-foreground",
          )}
        >
          {activeCountryTemplate ? (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span>
                <strong>{countryPack.name}</strong> template active —{" "}
                {paperLabel(countryPack.paper)},{" "}
                {template.photo && template.photo !== "none" ? "photo area" : "no photo"},{" "}
                {personalFieldKeys.length > 0 ? `${personalFieldKeys.length} personal fields` : "no personal details"}
              </span>
            </>
          ) : countryTemplateForPack ? (
            <>
              <span>
                Using a generic layout. The <strong>{countryTemplateForPack.name}</strong> template sets the local
                paper, photo and personal-detail defaults.
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setCv((current) => applyCountryToCv(current, countryTemplateForPack.code))}
              >
                Apply {countryTemplateForPack.name} template
              </Button>
            </>
          ) : (
            <span>International / neutral template. Pick a target country to apply its conventions.</span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {countWords(cv)} words · {template.name} · {paperLabel(countryPack.paper)} paper ·{" "}
            <a href={`/cv/templates`} className="underline underline-offset-2 hover:text-foreground">
              browse all templates
            </a>
          </p>
          <span
            aria-live="polite"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-2xs font-medium",
              busy === "save"
                ? "border-border bg-muted text-muted-foreground"
                : dirty
                  ? "border-warning/40 bg-warning/10 text-warning"
                  : savedId
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-border bg-muted text-muted-foreground",
            )}
          >
            {busy === "save" ? (
              <Loader2 className="h-3 w-3 animate-spin motion-reduce:animate-none" />
            ) : dirty ? (
              <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3 w-3" />
            )}
            {busy === "save" ? "Saving…" : dirty ? "Unsaved changes" : savedId ? "Saved" : "Draft"}
          </span>
        </div>

        <div className="rounded-lg border bg-muted/30 p-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{countryPack.name} conventions</p>
            <Badge variant="outline" className="text-2xs">{paperLabel(countryPack.paper)}</Badge>
            <Badge variant="outline" className="text-2xs">Photo: {CONVENTION_LABELS[countryPack.photo]}</Badge>
            <Badge variant="outline" className="text-2xs">
              Personal details: {CONVENTION_LABELS[countryPack.personalDetails]}
            </Badge>
          </div>
          <p className="mt-2 text-muted-foreground">{countryPack.summary}</p>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            {countryPack.notes.map((note) => (
              <li key={note}>— {note}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Regional guidance, not legal advice. Choose what you are comfortable sharing.
          </p>
        </div>

        {error ? (
          <p className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="flex items-center gap-2 rounded-lg border border-info/40 bg-info/10 p-3 text-sm text-foreground">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-info" />
            {notice}
          </p>
        ) : null}

        <Tabs defaultValue="contact">
          <TabsList className="flex-wrap">
            <TabsTrigger value="contact">Contact</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="sections">Sections</TabsTrigger>
          </TabsList>

          <TabsContent value="contact" className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="cv-fullname">Full name</Label>
                <Input
                  id="cv-fullname"
                  value={cv.contact.fullName}
                  onChange={(event) => patch({ contact: { ...cv.contact, fullName: event.target.value } })}
                  className="mt-1"
                  autoComplete="name"
                />
              </div>
              <div>
                <Label htmlFor="cv-title">Headline</Label>
                <Input
                  id="cv-title"
                  value={cv.contact.title ?? ""}
                  onChange={(event) => patch({ contact: { ...cv.contact, title: event.target.value } })}
                  className="mt-1"
                  placeholder="Senior Data Engineer"
                />
              </div>
              <div>
                <Label htmlFor="cv-email">Email</Label>
                <Input
                  id="cv-email"
                  type="email"
                  value={cv.contact.email ?? ""}
                  onChange={(event) => patch({ contact: { ...cv.contact, email: event.target.value } })}
                  className="mt-1"
                  autoComplete="email"
                />
              </div>
              <div>
                <Label htmlFor="cv-phone">Phone</Label>
                <Input
                  id="cv-phone"
                  type="tel"
                  value={cv.contact.phone ?? ""}
                  onChange={(event) => patch({ contact: { ...cv.contact, phone: event.target.value } })}
                  className="mt-1"
                  autoComplete="tel"
                />
              </div>
              <div>
                <Label htmlFor="cv-location">Location</Label>
                <Input
                  id="cv-location"
                  value={cv.contact.location ?? ""}
                  onChange={(event) => patch({ contact: { ...cv.contact, location: event.target.value } })}
                  className="mt-1"
                  placeholder="City, Country"
                />
              </div>
              <div>
                <Label htmlFor="cv-website">Website</Label>
                <Input
                  id="cv-website"
                  value={cv.contact.website ?? ""}
                  onChange={(event) => patch({ contact: { ...cv.contact, website: event.target.value } })}
                  className="mt-1"
                  placeholder="yourdomain.com"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="cv-linkedin">LinkedIn</Label>
                <Input
                  id="cv-linkedin"
                  value={cv.contact.linkedin ?? ""}
                  onChange={(event) => patch({ contact: { ...cv.contact, linkedin: event.target.value } })}
                  className="mt-1"
                  placeholder="linkedin.com/in/yourname"
                />
              </div>
            </div>

            <section className="rounded-xl border bg-muted/20 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">Personal details</h3>
                  <p className="mt-1 max-w-prose text-xs text-muted-foreground">
                    Common in some markets and usually omitted in others. Only the fields you switch on appear in the
                    document.
                  </p>
                </div>
                {template.headingsAr ? (
                  <label className="flex items-center gap-2 text-xs font-medium">
                    <Switch
                      checked={(cv.headingLanguage ?? "en") === "ar"}
                      onCheckedChange={(checked) => patch({ headingLanguage: checked ? "ar" : "en" })}
                      aria-label="Use Arabic section headings"
                    />
                    Arabic headings (Word / HTML)
                  </label>
                ) : null}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {PERSONAL_FIELD_ORDER.map((key) => {
                  const enabled = personalFieldKeys.includes(key);
                  return (
                    <div key={key} className="rounded-lg border bg-background p-3">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor={`pd-${key}`} className="text-xs font-medium">
                          {PERSONAL_FIELD_LABELS[key]}
                        </Label>
                        <Switch
                          checked={enabled}
                          onCheckedChange={(checked) => togglePersonalField(key, checked)}
                          aria-label={`Show ${PERSONAL_FIELD_LABELS[key]}`}
                        />
                      </div>
                      <Input
                        id={`pd-${key}`}
                        value={cv.personalDetails?.[key] ?? ""}
                        onChange={(event) =>
                          patch({
                            personalDetails: { ...(cv.personalDetails ?? {}), [key]: event.target.value },
                          })
                        }
                        className="mt-2 h-9"
                        disabled={!enabled}
                      />
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Regional guidance, not legal advice. A photo, date of birth, nationality or marital status is common in
                some countries and discouraged — or unlawful to weigh — in others.
              </p>
            </section>

            <PhotoEditor
              photo={cv.photo}
              photoEnabled={cv.photoEnabled}
              widthMm={photoWidthMm}
              expectsPhoto={templateExpectsPhoto}
              countryName={countryPack.name}
              onChange={setPhoto}
              onEnable={setPhotoEnabled}
            />

            {([
              ["objective", "Career Objective", "One or two lines on the role you want — leave empty to hide"],
              ["declaration", "Declaration", "e.g. I hereby declare that the above information is true — leave empty to hide"],
              ["computerSkills", "Computer Skills", "e.g. MS Office, Windows, AutoCAD, SAP — one full line, leave empty to hide"],
              ["technicalSkills", "Technical Skills", "e.g. Document control, OCR pipelines, QA/QC — one full line, leave empty to hide"],
              ["skillsCompetencies", "Skills & Competencies", "e.g. Team leadership, reporting, client coordination — one full line, leave empty to hide"],
            ] as const).map(([key, label, placeholder]) => (
              <div key={key}>
                <Label htmlFor={`cv-${key}`}>{label} (optional)</Label>
                <Textarea
                  id={`cv-${key}`}
                  value={cv[key] ?? ""}
                  onChange={(event) => patch({ [key]: event.target.value })}
                  className="mt-1 min-h-16"
                  placeholder={placeholder}
                />
              </div>
            ))}

            <div>
              <Label htmlFor="cv-summary">Professional summary</Label>
              <Textarea
                id="cv-summary"
                value={cv.summary}
                onChange={(event) => patch({ summary: event.target.value })}
                className="mt-1 min-h-32"
                placeholder="Two to four lines on who you are, the depth of your experience and what you want next."
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {cv.summary.split(/\s+/).filter(Boolean).length} words — aim for 40–70.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="content" className="mt-5 space-y-8">
            <section>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Work experience</h3>
                <Button type="button" size="sm" variant="outline" onClick={addExperience}>
                  <Plus className="me-1 h-3.5 w-3.5" /> Add role
                </Button>
              </div>
              <div className="mt-3 space-y-3">
                {cv.experience.length === 0 ? (
                  <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No roles yet. Add your most recent role first — most readers stop there.
                  </p>
                ) : null}
                {cv.experience.map((item) => (
                  <div key={item.id} className="rounded-xl border bg-card p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor={`exp-role-${item.id}`}>Designation</Label>
                        <Input
                          id={`exp-role-${item.id}`}
                          value={item.role}
                          onChange={(event) => updateExperience(item.id, { role: event.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`exp-company-${item.id}`}>Company</Label>
                        <Input
                          id={`exp-company-${item.id}`}
                          value={item.company}
                          onChange={(event) => updateExperience(item.id, { company: event.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`exp-project-${item.id}`}>Project</Label>
                        <Input
                          id={`exp-project-${item.id}`}
                          value={item.project ?? ""}
                          onChange={(event) => updateExperience(item.id, { project: event.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`exp-client-${item.id}`}>Client</Label>
                        <Input
                          id={`exp-client-${item.id}`}
                          value={item.client ?? ""}
                          onChange={(event) => updateExperience(item.id, { client: event.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`exp-start-${item.id}`}>Start</Label>
                        <Input
                          id={`exp-start-${item.id}`}
                          value={item.start ?? ""}
                          onChange={(event) => updateExperience(item.id, { start: event.target.value })}
                          className="mt-1"
                          placeholder="2021"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`exp-end-${item.id}`}>End</Label>
                        <Input
                          id={`exp-end-${item.id}`}
                          value={item.end ?? ""}
                          onChange={(event) => updateExperience(item.id, { end: event.target.value })}
                          className="mt-1"
                          placeholder="Present"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-2 text-destructive"
                      onClick={() => removeExperience(item.id)}
                    >
                      <Trash2 className="me-1 h-3.5 w-3.5" /> Remove role
                    </Button>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Roles &amp; Responsibilities</h3>
                <Button type="button" size="sm" variant="outline" onClick={addResponsibility}>
                  <Plus className="me-1 h-3.5 w-3.5" /> Add entry
                </Button>
              </div>
              <div className="mt-3 space-y-3">
                {(cv.responsibilities ?? []).length === 0 ? (
                  <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No responsibilities yet.
                  </p>
                ) : null}
                {(cv.responsibilities ?? []).map((item) => (
                  <div key={item.id} className="rounded-xl border bg-card p-4">
                    <Label htmlFor={`resp-heading-${item.id}`}>Role / project</Label>
                    <Input
                      id={`resp-heading-${item.id}`}
                      value={item.heading}
                      onChange={(event) => updateResponsibility(item.id, { heading: event.target.value })}
                      className="mt-1"
                    />
                    <Label htmlFor={`resp-bullets-${item.id}`} className="mt-3 block">
                      Responsibilities
                    </Label>
                    <Textarea
                      id={`resp-bullets-${item.id}`}
                      value={item.bullets.join("\n")}
                      onChange={(event) =>
                        updateResponsibility(item.id, {
                          bullets: event.target.value.split("\n").filter((line) => line.trim()),
                        })
                      }
                      className="mt-1 min-h-24"
                      placeholder={"One responsibility per line"}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-2 text-destructive"
                      onClick={() => removeResponsibility(item.id)}
                    >
                      <Trash2 className="me-1 h-3.5 w-3.5" /> Remove
                    </Button>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Education</h3>
                <Button type="button" size="sm" variant="outline" onClick={addEducation}>
                  <Plus className="me-1 h-3.5 w-3.5" /> Add qualification
                </Button>
              </div>
              <div className="mt-3 space-y-3">
                {cv.education.length === 0 ? (
                  <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No qualifications yet.
                  </p>
                ) : null}
                {cv.education.map((item) => (
                  <div key={item.id} className="rounded-xl border bg-card p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor={`edu-degree-${item.id}`}>Qualification</Label>
                        <Input
                          id={`edu-degree-${item.id}`}
                          value={item.degree}
                          onChange={(event) => updateEducation(item.id, { degree: event.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`edu-inst-${item.id}`}>Institution</Label>
                        <Input
                          id={`edu-inst-${item.id}`}
                          value={item.institution}
                          onChange={(event) => updateEducation(item.id, { institution: event.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`edu-start-${item.id}`}>Start</Label>
                        <Input
                          id={`edu-start-${item.id}`}
                          value={item.start ?? ""}
                          onChange={(event) => updateEducation(item.id, { start: event.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`edu-end-${item.id}`}>End</Label>
                        <Input
                          id={`edu-end-${item.id}`}
                          value={item.end ?? ""}
                          onChange={(event) => updateEducation(item.id, { end: event.target.value })}
                          className="mt-1"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-2 text-destructive"
                      onClick={() => removeEducation(item.id)}
                    >
                      <Trash2 className="me-1 h-3.5 w-3.5" /> Remove
                    </Button>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Skills</h3>
                <Button type="button" size="sm" variant="outline" onClick={addSkillGroup}>
                  <Plus className="me-1 h-3.5 w-3.5" /> Add group
                </Button>
              </div>
              <div className="mt-3 space-y-3">
                {cv.skills.length === 0 ? (
                  <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No skills yet. Group them so a reader can scan them quickly.
                  </p>
                ) : null}
                {cv.skills.map((group) => (
                  <div key={group.id} className="rounded-xl border bg-card p-4">
                    <Label htmlFor={`skill-label-${group.id}`}>Group label</Label>
                    <Input
                      id={`skill-label-${group.id}`}
                      value={group.label}
                      onChange={(event) => updateSkillGroup(group.id, { label: event.target.value })}
                      className="mt-1"
                      placeholder="Languages"
                    />
                    <Label htmlFor={`skill-items-${group.id}`} className="mt-3 block">
                      Skills (comma separated)
                    </Label>
                    <Input
                      id={`skill-items-${group.id}`}
                      value={group.items.join(", ")}
                      onChange={(event) =>
                        updateSkillGroup(group.id, {
                          items: event.target.value.split(",").map((value) => value.trim()).filter(Boolean),
                        })
                      }
                      className="mt-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-2 text-destructive"
                      onClick={() => removeSkillGroup(group.id)}
                    >
                      <Trash2 className="me-1 h-3.5 w-3.5" /> Remove group
                    </Button>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Projects</h3>
                <Button type="button" size="sm" variant="outline" onClick={addProject}>
                  <Plus className="me-1 h-3.5 w-3.5" /> Add project
                </Button>
              </div>
              <div className="mt-3 space-y-3">
                {cv.projects.length === 0 ? (
                  <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No projects yet.
                  </p>
                ) : null}
                {cv.projects.map((item) => (
                  <div key={item.id} className="rounded-xl border bg-card p-4">
                    <Label htmlFor={`proj-name-${item.id}`}>Project name</Label>
                    <Input
                      id={`proj-name-${item.id}`}
                      value={item.name}
                      onChange={(event) => updateProject(item.id, { name: event.target.value })}
                      className="mt-1"
                    />
                    <Label htmlFor={`proj-detail-${item.id}`} className="mt-3 block">
                      One-line description
                    </Label>
                    <Input
                      id={`proj-detail-${item.id}`}
                      value={item.detail ?? ""}
                      onChange={(event) => updateProject(item.id, { detail: event.target.value })}
                      className="mt-1"
                    />
                    <Label htmlFor={`proj-bullets-${item.id}`} className="mt-3 block">
                      Bullet points
                    </Label>
                    <Textarea
                      id={`proj-bullets-${item.id}`}
                      value={item.bullets.join("\n")}
                      onChange={(event) =>
                        updateProject(item.id, {
                          bullets: event.target.value.split("\n").filter((line) => line.trim()),
                        })
                      }
                      className="mt-1 min-h-20"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-2 text-destructive"
                      onClick={() => removeProject(item.id)}
                    >
                      <Trash2 className="me-1 h-3.5 w-3.5" /> Remove
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="sections" className="mt-5">
            <p className="text-xs text-muted-foreground">
              Turn sections on or off, and reorder them. The order here is the order in the exported document.
            </p>
            <ul className="mt-4 space-y-2">
              {cv.sections.map((section, index) => (
                <li
                  key={section.id}
                  className="flex items-center gap-3 rounded-xl border bg-card p-3"
                >
                  <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{section.title}</p>
                    <p className="text-xs text-muted-foreground">{SECTION_LABELS[section.kind]}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Move ${section.title} up`}
                      disabled={index === 0}
                      onClick={() => moveSection(section.id, -1)}
                    >
                      ↑
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Move ${section.title} down`}
                      disabled={index === cv.sections.length - 1}
                      onClick={() => moveSection(section.id, 1)}
                    >
                      ↓
                    </Button>
                  </div>
                  <Switch
                    checked={section.visible}
                    onCheckedChange={(checked) => updateSection(section.id, { visible: checked })}
                    aria-label={`Show ${section.title}`}
                  />
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>

        <div className="flex flex-wrap gap-2 border-t pt-5">
          <Button onClick={() => void exportCv("pdf")} disabled={busy !== null}>
            {busy === "export-pdf" ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Download className="me-2 h-4 w-4" />}
            Download PDF
          </Button>
          <Button variant="outline" onClick={() => void exportCv("docx")} disabled={busy !== null}>
            {busy === "export-docx" ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : null}
            Download Word
          </Button>
          <Button variant="outline" onClick={() => void exportCv("html")} disabled={busy !== null}>
            {busy === "export-html" ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : null}
            Download HTML
          </Button>
          <Button variant="outline" onClick={printPreview}>
            <Wand2 className="me-2 h-4 w-4" /> Print
          </Button>
          <Button variant="ghost" onClick={() => void saveCv()} disabled={busy !== null}>
            {busy === "save" ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Save className="me-2 h-4 w-4" />}
            Save version
          </Button>
        </div>
      </div>

      <div className="min-w-0">
        <div className="sticky top-20">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2" aria-hidden="true">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-success/60 motion-reduce:hidden" />
                  <span className="relative inline-flex size-2 rounded-full bg-success" />
                </span>
                <h2 className="text-sm font-semibold">Live preview</h2>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-2xs">{paperLabel(countryPack.paper)}</Badge>
                <Badge variant="outline" className="text-2xs">
                  {template.layout === "two" ? "Two column" : "Single column"}
                </Badge>
              </div>
            </div>
            <div className="bg-muted/40 p-3">
              <div className="overflow-hidden rounded-xl border border-border bg-white">
                <iframe
                  id="cv-preview-frame"
                  title="CV preview"
                  srcDoc={preview}
                  className="h-[70vh] w-full bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CvTemplateCard({
  templateId,
  onSelect,
  selected,
}: {
  templateId: string;
  onSelect: (id: string) => void;
  selected?: boolean;
}) {
  const template = resolveTemplate(templateId);
  return (
    <button
      type="button"
      onClick={() => onSelect(templateId)}
      className={cn(
        "rounded-xl border p-4 text-start transition-shadow hover:shadow-md",
        selected && "border-primary ring-2 ring-primary/20",
      )}
    >
      <p className="font-medium">{template.name}</p>
      <p className="mt-1 text-sm text-muted-foreground">{template.tagline}</p>
      <div className="mt-3 flex flex-wrap gap-1">
        {template.tags.slice(0, 3).map((tag) => (
          <Badge key={tag} variant="outline" className="text-2xs">
            {tag}
          </Badge>
        ))}
      </div>
    </button>
  );
}
