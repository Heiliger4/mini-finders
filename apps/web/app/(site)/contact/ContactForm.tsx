"use client";

import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { CustomSelect } from "@/components/ui/custom-select";
import { CheckCircle2, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { api } from "@/lib/api";

const DEFAULT_TOPICS = [
  "General question",
  "A listing or deadline",
  "Billing or plans",
  "Post as a community or counsellor",
  "A bug on the site",
];

export function ContactForm({ email }: { email: string }) {
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [topic, setTopic] = useState("General question");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const topicsQuery = useQuery({
    queryKey: ["system-settings", "contact_topics"],
    queryFn: async () => {
      try {
        const res = await api<Record<string, string[]>>("/system-settings");
        return res?.contact_topics ?? DEFAULT_TOPICS;
      } catch {
        return DEFAULT_TOPICS;
      }
    },
  });

  const topicOptions = (topicsQuery.data && topicsQuery.data.length > 0 ? topicsQuery.data : DEFAULT_TOPICS).map(
    (t) => ({ label: t, value: t })
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !name.trim()) {
      toast.error("Please enter your name.");
      return;
    }
    if (!from || !from.trim() || !from.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (!message.trim()) {
      toast.error("Please enter your message.");
      return;
    }

    setIsSubmitting(true);
    try {
      let ok = false;
      try {
        const res = await api<{ ok: boolean; message?: string }>("/newsletter/contact", {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            email: from.trim(),
            topic,
            subject,
            message,
          }),
        });
        if (res.ok) ok = true;
      } catch (err) {
        console.warn("Backend contact API failed, attempting direct dispatch...", err);
      }

      if (!ok) {
        const formspreeEndpoint = process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT || "https://formspree.io/f/meebkbvv";
        const fsRes = await fetch(formspreeEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            name: name.trim() || "Anonymous User",
            email: from.trim(),
            topic,
            subject: subject || topic,
            message,
            submitted_at: new Date().toISOString(),
          }),
        });
        if (fsRes.ok) ok = true;
      }

      if (ok) {
        setSubmitted(true);
        toast.success("Thank you! Your message has been sent to Finders support.");
        setName("");
        setFrom("");
        setSubject("");
        setMessage("");
      } else {
        toast.error("Failed to send message. Please try again.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error sending message");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Contact us"
        description="Ask about a listing, posting as a community, or billing, or report a problem. We read every message and aim to reply within two working days."
      />

      <div className="page-shell grid gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
        {submitted ? (
          <div role="status" className="flex flex-col items-start rounded-xl border border-border bg-canvas p-8 md:p-12">
            <CheckCircle2 className="size-9 text-emerald" />
            <h2 className="heading-section mt-5">Message sent</h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Thank you. We will reply to the email address you gave, usually within two working days.
            </p>
            <Button onClick={() => setSubmitted(false)} variant="outline" className="mt-7">
              Send another message
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="h-12" />
              </div>
              <div>
                <Label htmlFor="from">Email</Label>
                <Input id="from" name="from" type="email" required autoComplete="email" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="you@email.com" className="h-12" />
              </div>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <Label>Topic</Label>
                <CustomSelect
                  value={topic}
                  onChange={setTopic}
                  options={topicOptions}
                  fullWidth
                  className="h-12 w-full border border-input bg-card px-3.5 hover:border-foreground/30"
                />
              </div>
              <div>
                <Label htmlFor="subject">
                  Subject <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input id="subject" name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="h-12" />
              </div>
            </div>
            <div>
              <Label htmlFor="body">Message</Label>
              <Textarea id="body" name="body" required value={message} onChange={(e) => setMessage(e.target.value)} className="min-h-44 resize-y py-3 leading-relaxed" />
              <p className="mt-2 text-[13px] text-muted-foreground">
                If this is about a listing, include its title or link. For billing, use your account email.
              </p>
            </div>
            <Button type="submit" disabled={isSubmitting} size="lg" className="w-full sm:w-auto">
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? "Sending…" : "Send message"}
            </Button>
          </form>
        )}

        <aside className="space-y-8">
          <div className="border-t border-border pt-5">
            <h2 className="text-base font-semibold">Email</h2>
            <a href={`mailto:${email}`} className="mt-1.5 inline-block break-all text-[15px] font-medium text-primary underline-offset-4 hover:underline">
              {email}
            </a>
          </div>
          <div className="border-t border-border pt-5">
            <h2 className="text-base font-semibold">Response time</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
              One to two working days. Messages sent at the weekend are answered from Monday.
            </p>
          </div>
          <NewsletterSignup />
        </aside>
      </div>
    </div>
  );
}
