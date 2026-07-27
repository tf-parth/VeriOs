"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ShieldCheck, AlertOctagon, Plus, Loader2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function PoliciesList() {
  const orgs = useQuery(api.organizations.list);
  const orgId = orgs && orgs.length > 0 ? orgs[0]._id : null;

  const policies = useQuery(api.policies.list, orgId ? { organizationId: orgId } : "skip" as any);
  const toggleActive = useMutation(api.policies.toggleActive);
  const createPolicy = useMutation(api.policies.create);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [metric, setMetric] = useState("bias");
  const [maxVal, setMaxVal] = useState("40");

  const handleToggle = async (policyId: string, currentStatus: boolean) => {
    try {
      await toggleActive({ id: policyId as any, active: !currentStatus });
      toast.success("Policy status updated!");
    } catch (err) {
      toast.error("Failed to toggle status.");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !desc || !maxVal || !orgId) return;

    setLoading(true);
    try {
      await createPolicy({
        name,
        description: desc,
        organizationId: orgId,
        rules: [{ metric, maxAllowed: Number(maxVal) }],
      });
      toast.success("Policy created successfully!");
      setOpen(false);
      setName("");
      setDesc("");
      setMetric("bias");
      setMaxVal("40");
    } catch (err) {
      toast.error("Creation failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-1.5"><ShieldCheck className="size-4 text-primary" />Compliance policies</h3>
          <p className="text-xs text-muted-foreground">Active guardrails running on your prompt estate</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs"><Plus className="size-3.5" />New rule</Button>
          </DialogTrigger>
          <DialogContent className="border-border bg-card text-foreground">
            <form onSubmit={handleCreate}>
              <DialogHeader>
                <DialogTitle className="text-sm font-semibold flex items-center gap-1.5"><ShieldCheck className="size-4 text-primary" />Create Compliance Policy</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 mt-4">
                <div className="space-y-1">
                  <Label htmlFor="name" className="text-xs">Policy name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Affordability Bias Check" className="text-xs bg-background border-border" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="desc" className="text-xs">Description</Label>
                  <Input id="desc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Limit demographic-based bias scores" className="text-xs bg-background border-border" required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Assessed Metric</Label>
                    <Select value={metric} onValueChange={setMetric}>
                      <SelectTrigger className="text-xs bg-background border-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="bias" className="text-xs">Bias</SelectItem>
                        <SelectItem value="risk" className="text-xs">Overall Risk</SelectItem>
                        <SelectItem value="privacy" className="text-xs">Privacy</SelectItem>
                        <SelectItem value="security" className="text-xs">Security</SelectItem>
                        <SelectItem value="hallucination" className="text-xs">Hallucination</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="maxVal" className="text-xs">Max Ceiling (%)</Label>
                    <Input id="maxVal" type="number" min="0" max="100" value={maxVal} onChange={(e) => setMaxVal(e.target.value)} className="text-xs bg-background border-border" required />
                  </div>
                </div>
              </div>
              <DialogFooter className="mt-5">
                <Button type="submit" disabled={loading} size="sm" className="text-xs gap-1.5">
                  {loading && <Loader2 className="size-3 animate-spin" />} Create guardrail
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3">
        {policies?.map((policy) => (
          <Card key={policy._id} className="border-border bg-background/40">
            <CardHeader className="p-4 pb-2 flex flex-row items-start justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <AlertOctagon className={cn("size-3.5", policy.active ? "text-primary" : "text-muted-foreground")} />
                  {policy.name}
                </CardTitle>
                <CardDescription className="text-[11px] text-muted-foreground leading-normal">{policy.description}</CardDescription>
              </div>
              <Switch checked={policy.active} onCheckedChange={() => handleToggle(policy._id, policy.active)} />
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="mt-2 flex flex-wrap gap-1.5">
                {policy.rules.map((rule: any, i: number) => (
                  <span key={i} className="inline-flex items-center rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 text-[10px] font-medium text-primary">
                    Max {rule.metric}: {rule.maxAllowed}%
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
