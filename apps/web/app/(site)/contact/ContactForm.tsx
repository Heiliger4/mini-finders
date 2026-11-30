"use client";

import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { CustomSelect } from "@/components/ui/custom-select";
import { MessageCircle, Mail, Clock, CheckCircle2, Send, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

const DEFAULT_TOPICS = [
  "General question",
  "A listing or deadline",
  "Billing or plans",
  "Manager or publisher access",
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
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-border/40 py-24 md:py-32">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-full -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent opacity-50 blur-3xl" />

        <div className="page-shell text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-primary shadow-sm backdrop-blur-md">
            <MessageCircle className="size-3.5" /> Contact
          </p>
          <h1 className="mx-auto mt-6 max-w-4xl font-display text-4xl font-extrabold tracking-tight text-foreground md:text-6xl md:leading-[1.1]">
            Talk to Finders
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Listings, manager access, billing, or a bug. Write a short note. We read every message and aim to reply within one to two working days.
          </p>
        </div>
      </section>

      {/* FORM SECTION */}
      <section className="page-shell py-24">
        <div className="compare-rail grid gap-12 lg:grid-cols-[minmax(0,1fr)_360px]">
          
          {/* Main Form Area */}
          <div className="relative group rounded-[3rem] border border-primary/10 bg-card p-1.5 shadow-xl transition-all duration-500 hover:border-primary/30 hover:shadow-primary/5">
            <div className="absolute inset-0 -z-10 rounded-[3rem] bg-gradient-to-br from-primary/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            
            {submitted ? (
              <div className="flex flex-col items-center justify-center space-y-6 rounded-[2.6rem] bg-card p-12 text-center my-auto min-h-[450px]">
                <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary shadow-inner">
                  <CheckCircle2 className="size-8" />
                </div>
                <h3 className="font-display text-2xl font-bold text-foreground">Message Sent!</h3>
                <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
                  Thank you for reaching out. Your inquiry has been dispatched directly to our support team. We will review your note and respond to your email shortly.
                </p>
                <Button onClick={() => setSubmitted(false)} variant="outline" className="rounded-full px-8 font-bold">
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-8 rounded-[2.6rem] bg-card p-8 md:p-12">
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="ml-1 font-bold">Name *</Label>
                    <Input id="name" name="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="h-12 rounded-2xl border-transparent bg-muted/60 px-5 transition-all focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="from" className="ml-1 font-bold">Email *</Label>
                    <Input id="from" name="from" type="email" required value={from} onChange={(e) => setFrom(e.target.value)} placeholder="you@email.com" className="h-12 rounded-2xl border-transparent bg-muted/60 px-5 transition-all focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="topic" className="ml-1 font-bold">Topic</Label>
                  <div className="relative z-20">
                    <CustomSelect 
                      value={topic} 
                      onChange={setTopic} 
                      options={topicOptions} 
                      fullWidth
                      className="h-12 w-full justify-between rounded-2xl border border-transparent bg-muted/60 px-5 text-sm font-medium text-foreground transition-all focus-within:border-primary/50 focus-within:bg-background focus-within:ring-4 focus-within:ring-primary/10 hover:bg-muted/80"
                    />
                  </div>
                </div>
                
                <div className="space-y-2 relative z-10">
                  <Label htmlFor="subject" className="ml-1 font-bold">Subject</Label>
                  <Input id="subject" name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="What is this about?" className="h-12 rounded-2xl border-transparent bg-muted/60 px-5 transition-all focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" />
                </div>
                
                <div className="space-y-2 relative z-10">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <Label htmlFor="body" className="ml-1 font-bold">Message *</Label>
                    <span className="text-xs font-medium text-muted-foreground mr-1">Include a listing title or URL if relevant.</span>
                  </div>
                  <Textarea id="body" name="body" required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write a short note..." className="min-h-40 resize-y rounded-2xl border-transparent bg-muted/60 p-5 transition-all focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" />
                </div>
                
                <div className="pt-4">
                  <Button type="submit" disabled={isSubmitting} size="lg" className="h-14 w-full gap-2 rounded-full px-10 text-base font-bold shadow-md shadow-primary/20 transition-transform active:scale-95 sm:w-auto">
                    {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                    {isSubmitting ? "Sending..." : "Send Message"}
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            <NewsletterSignup />

            <div className="rounded-[2rem] border border-border/50 bg-muted/20 p-8 shadow-sm transition-colors hover:border-primary/20">
              <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Mail className="size-6" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-foreground">Email Support</h2>
                  <a href={`mailto:${email}`} className="text-sm font-semibold text-primary hover:underline">
                    {email}
                  </a>
                </div>
              </div>
              <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Form submissions reach our support team directly. You can also email us directly at any time.</p>
            </div>

            <div className="rounded-[2rem] border border-border/50 bg-muted/20 p-8 shadow-sm transition-colors hover:border-primary/20">
              <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Clock className="size-6" />
                </span>
                <h2 className="font-display text-lg font-bold text-foreground">Response time</h2>
              </div>
              <p className="mt-5 text-sm leading-relaxed text-muted-foreground">We aim to reply within <strong className="font-semibold text-foreground">24 to 48 hours</strong> on working days. Weekend inquiries are handled on Monday.</p>
            </div>

            <div className="rounded-[2rem] border border-border/50 bg-muted/20 p-8 shadow-sm transition-colors hover:border-primary/20">
              <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <CheckCircle2 className="size-6" />
                </span>
                <h2 className="font-display text-lg font-bold text-foreground">What to include</h2>
              </div>
              <ul className="mt-6 space-y-3">
                {[
                  "The page or listing URL, if relevant",
                  "Your account email, if this is about billing",
                  "What you expected vs what happened"
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
          
        </div>
      </section>
    </div>
  );
}
