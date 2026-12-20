"use client";

import { useState } from "react";
import { Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTemplates } from "@/lib/templates";

export function ExtractionTemplates({
  schema,
  onSchemaChange,
}: {
  schema: string;
  onSchemaChange: (value: string) => void;
}) {
  const templates = useTemplates((state) => state.templates);
  const saveTemplate = useTemplates((state) => state.saveTemplate);
  const removeTemplate = useTemplates((state) => state.removeTemplate);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);

  function apply(templateId: string) {
    const template = templates.find((item) => item.id === templateId);
    if (!template) return;
    onSchemaChange(template.fields.join(", "));
  }

  function save() {
    const fields = schema
      .split(",")
      .map((field) => field.trim())
      .filter(Boolean);
    if (!name.trim() || fields.length === 0) return;
    saveTemplate(name, fields);
    setName("");
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="mt-4 space-y-3 rounded-lg border bg-muted/30 p-4">
      <div>
        <Label htmlFor="template-select">Saved templates</Label>
        <Select onValueChange={apply}>
          <SelectTrigger id="template-select" className="mt-1">
            <SelectValue placeholder="Choose a template" />
          </SelectTrigger>
          <SelectContent>
            {templates.map((template) => (
              <SelectItem key={template.id} value={template.id}>
                {template.name} ({template.fields.length} fields)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="template-name">Save current fields as</Label>
        <div className="mt-1 flex gap-2">
          <Input
            id="template-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Purchase order"
          />
          <Button type="button" variant="secondary" onClick={save} disabled={!name.trim()}>
            <Save className="mr-1 h-4 w-4" /> {saved ? "Saved" : "Save"}
          </Button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Templates are stored in this browser only and are never uploaded.
        </p>
      </div>

      {templates.length > 0 ? (
        <ul className="space-y-1">
          {templates.map((template) => (
            <li key={template.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate text-muted-foreground">{template.name}</span>
              <button
                type="button"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => removeTemplate(template.id)}
                aria-label={`Delete ${template.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
