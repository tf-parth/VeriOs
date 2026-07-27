"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Search, Loader2, Code2, ClipboardCopy, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";

export function PromptLibrary() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Organization fetch
  const orgs = useQuery(api.organizations.list);
  const currentOrg = orgs && orgs.length > 0 ? orgs[0] : null;

  // Projects fetch
  const projects = useQuery(
    api.projects.listByOrg,
    currentOrg ? { organizationId: currentOrg._id } : "skip" as any
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const selectedProject = projects?.find((p) => p._id === selectedProjectId);

  // Dialog state
  const [open, setOpen] = useState(false);
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);
  
  // Form fields
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [version, setVersion] = useState("1");
  const [loading, setLoading] = useState(false);

  // Mutations
  const createPrompt = useMutation(api.prompts.create);
  const updatePrompt = useMutation(api.prompts.update);
  const deletePrompt = useMutation(api.prompts.remove);

  // Set default project ID when loaded
  useEffect(() => {
    if (projects && projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projects[0]._id);
    }
  }, [projects, selectedProjectId]);

  // Fetch prompts for selected project
  const prompts = useQuery(
    api.prompts.listByProject,
    selectedProjectId ? { projectId: selectedProjectId as any } : "skip" as any
  );

  const handleOpenCreate = () => {
    setEditingPromptId(null);
    setTitle("");
    setContent("");
    setVersion("1");
    setOpen(true);
  };

  const handleOpenEdit = (prompt: any) => {
    setEditingPromptId(prompt._id);
    setTitle(prompt.title);
    setContent(prompt.content);
    setVersion(String(prompt.version));
    setOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a prompt title.");
      return;
    }
    if (!content.trim()) {
      toast.error("Please enter prompt content.");
      return;
    }
    const versionNum = parseInt(version, 10);
    if (isNaN(versionNum) || versionNum < 1) {
      toast.error("Version must be a positive integer.");
      return;
    }
    if (!selectedProjectId) {
      toast.error("No project selected.");
      return;
    }

    setLoading(true);
    try {
      if (editingPromptId) {
        // Edit mode
        await updatePrompt({
          id: editingPromptId as any,
          title: title.trim(),
          content: content.trim(),
          version: versionNum,
        });
        toast.success("Prompt template updated successfully!");
      } else {
        // Create mode
        await createPrompt({
          title: title.trim(),
          content: content.trim(),
          version: versionNum,
          projectId: selectedProjectId as any,
        });
        toast.success("Prompt template created successfully!");
      }
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save prompt template.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this prompt template?")) return;

    try {
      await deletePrompt({ id: id as any });
      toast.success("Prompt template deleted.");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete prompt template.");
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Prompt copied to clipboard!");
  };

  // Filter prompts by search
  const filteredPrompts = prompts?.filter((p) => {
    const query = searchQuery.toLowerCase();
    return (
      p.title.toLowerCase().includes(query) ||
      p.content.toLowerCase().includes(query)
    );
  });

  if (!mounted) return null;

  return (
    <section className="space-y-6">
      {/* Header and project switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <BookOpen className="size-4 text-primary" /> Prompt Library
          </h3>
          <p className="text-xs text-muted-foreground">Manage and test context templates across projects</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {selectedProject && (selectedProject.trustScore !== undefined || selectedProject.riskScore !== undefined) && (
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-success/5 border-success/20 text-success text-[10px] h-7 rounded-lg">
                Trust: {selectedProject.trustScore ?? 100}%
              </Badge>
              <Badge variant="outline" className="bg-destructive/5 border-destructive/20 text-destructive text-[10px] h-7 rounded-lg">
                Risk: {selectedProject.riskScore ?? 0}%
              </Badge>
            </div>
          )}

          {projects && projects.length > 0 && (
            <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
              <SelectTrigger className="w-[180px] bg-background border-border text-xs h-8 rounded-lg">
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                {projects.map((proj) => (
                  <SelectItem key={proj._id} value={proj._id} className="text-xs">
                    {proj.name} {proj.trustScore !== undefined ? `(Trust: ${proj.trustScore}%)` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Dialog Trigger */}
          <Dialog open={open} onOpenChange={setOpen}>
            <Button size="sm" onClick={handleOpenCreate} className="h-8 gap-1.5 text-xs font-semibold px-3 rounded-lg">
              <Plus className="size-3.5" /> New Prompt
            </Button>
            <DialogContent className="max-w-md border-border bg-card text-foreground">
              <DialogHeader>
                <DialogTitle className="text-sm font-bold flex items-center gap-2">
                  <Code2 className="size-4 text-primary" /> 
                  {editingPromptId ? "Edit Prompt Template" : "Create Prompt Template"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleFormSubmit} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prompt-title" className="text-[10px] uppercase font-bold text-muted-foreground">
                    Prompt Title
                  </Label>
                  <Input
                    id="prompt-title"
                    placeholder="e.g. Supplier onboarding risk check"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    className="bg-background border-border text-xs h-9"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                      Target Project
                    </Label>
                    <Select value={selectedProjectId} onValueChange={setSelectedProjectId} disabled={!!editingPromptId}>
                      <SelectTrigger className="bg-background border-border text-xs h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        {projects?.map((proj) => (
                          <SelectItem key={proj._id} value={proj._id} className="text-xs">
                            {proj.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prompt-version" className="text-[10px] uppercase font-bold text-muted-foreground">
                      Version
                    </Label>
                    <Input
                      id="prompt-version"
                      type="number"
                      min={1}
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      required
                      className="bg-background border-border text-xs h-9"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prompt-content" className="text-[10px] uppercase font-bold text-muted-foreground">
                    Template Content
                  </Label>
                  <Textarea
                    id="prompt-content"
                    placeholder="Describe the instructions, variables, and default payload context..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    required
                    rows={5}
                    className="bg-background border-border text-xs leading-relaxed"
                  />
                </div>

                <DialogFooter className="pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)} className="text-xs h-9">
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={loading} className="text-xs h-9">
                    {loading && <Loader2 className="size-3.5 mr-1.5 animate-spin" />} Save Template
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search inputs */}
      <div className="relative flex items-center max-w-sm">
        <Search className="absolute left-2.5 size-3.5 text-muted-foreground pointer-events-none" />
        <Input
          type="search"
          placeholder="Search prompts..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-8 bg-card border-border h-8 text-xs max-w-sm rounded-lg"
        />
      </div>

      {/* Prompts list grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredPrompts ? (
          filteredPrompts.length > 0 ? (
            filteredPrompts.map((prompt) => (
              <motion.div
                key={prompt._id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="border-border bg-card/60 hover:bg-card hover:border-border/80 transition-all">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-semibold text-foreground leading-normal">{prompt.title}</h4>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground font-mono">
                          <span>ID: {prompt._id.substring(0, 8)}</span>
                          <span>·</span>
                          <span>v{prompt.version}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleCopy(prompt.content)}
                          className="size-7 text-muted-foreground hover:text-foreground hover:bg-accent/40"
                          title="Copy template content"
                        >
                          <ClipboardCopy className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(prompt)}
                          className="size-7 text-muted-foreground hover:text-foreground hover:bg-accent/40"
                          title="Edit template"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(prompt._id)}
                          className="size-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Delete template"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-md bg-background/50 border border-border/40 font-mono text-[10px] text-muted-foreground leading-relaxed whitespace-pre-wrap max-h-36 overflow-y-auto">
                      {prompt.content}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full border border-dashed border-border rounded-xl p-8 text-center text-xs text-muted-foreground">
              No prompt templates match the query.
            </div>
          )
        ) : (
          <div className="col-span-full py-8 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
            <Loader2 className="size-4 animate-spin text-primary" /> Loading prompts...
          </div>
        )}
      </div>
    </section>
  );
}
