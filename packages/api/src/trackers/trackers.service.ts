import { safeFetch } from "../common/safe-fetch";
import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from "@nestjs/common";
import { prisma } from "../prisma/prisma";

@Injectable()
export class TrackersService {
  async getDefinitions() {
    // 1. Delete Day tracker and legacy auto-created form field trackers if present
    await prisma.customTrackerSection.deleteMany({
      where: {
        OR: [
          { tracker_slug: { contains: "day", mode: "insensitive" } },
          { tracker_slug: "opportunities" },
          { tracker_slug: "blogs" },
        ],
      },
    });
    await prisma.customTrackerDefinition.deleteMany({
      where: {
        OR: [
          { slug: { contains: "day", mode: "insensitive" } },
          { title: { contains: "day", mode: "insensitive" } },
          { slug: "opportunities" },
          { slug: "blogs" },
        ],
      },
    });

    // Ensure default tracker definitions exist in DB so they can be customized
    const existingAppDef = await prisma.customTrackerDefinition.findUnique({ where: { slug: "applications" } });
    if (!existingAppDef) {
      await prisma.customTrackerDefinition.create({
        data: {
          slug: "applications",
          title: "Application Tracker",
          description: "Follow every scholarship from interest to outcome.",
          icon: "briefcase",
          pipeline_stages: [
            { id: "interested", name: "Interested" },
            { id: "preparing", name: "Preparing" },
            { id: "applied", name: "Applied" },
            { id: "interview", name: "Interview" },
            { id: "accepted", name: "Accepted" },
            { id: "rejected", name: "Rejected" },
          ],
        },
      });
    }

    const existingProfDef = await prisma.customTrackerDefinition.findUnique({ where: { slug: "professors" } });
    if (!existingProfDef) {
      await prisma.customTrackerDefinition.create({
        data: {
          slug: "professors",
          title: "Professor Tracker",
          description: "Labs, emails, and outreach status in one CRM.",
          icon: "graduation-cap",
          pipeline_stages: [
            { id: "to_contact", name: "To Contact" },
            { id: "contacted", name: "Contacted" },
            { id: "waiting", name: "Waiting" },
            { id: "collaborating", name: "Collaborating" },
          ],
        },
      });
    }

    let definitions = await prisma.customTrackerDefinition.findMany({
      orderBy: { created_at: "asc" },
    });

    const defaultAppSections = [
      { sub_section: "Basic & Funding", name: "Scholarship / College Program", description: "Target university, college, or fellowship title.", field_type: "Text", placeholder: "e.g. Stanford Knight-Hennessy Fellowship or Oxford Rhodes", required: true, is_group_by: false, order: 0 },
      { sub_section: "Basic & Funding", name: "Application Status", description: "Current stage in application pipeline.", field_type: "Select / Dropdown", options: ["Interested", "Preparing", "Applied", "Interview", "Accepted", "Rejected"], required: true, is_group_by: true, order: 1 },
      { sub_section: "Basic & Funding", name: "Priority Level", description: "Application importance level.", field_type: "Select / Dropdown", options: ["low", "medium", "high", "urgent"], required: true, is_group_by: false, order: 2 },
      { sub_section: "Basic & Funding", name: "Target Term / Intake", description: "Target academic term.", field_type: "Select / Dropdown", options: ["Fall 2026", "Spring 2027", "Fall 2027", "Winter 2027", "Summer 2026"], required: false, is_group_by: false, order: 3 },
      { sub_section: "Basic & Funding", name: "Grant / Award Amount ($)", description: "Scholarship funding or stipend amount.", field_type: "Number", placeholder: "e.g. 50000 or $50,000", required: false, is_group_by: false, order: 4 },
      { sub_section: "Basic & Funding", name: "Application Fee ($)", description: "Fee amount.", field_type: "Number", placeholder: "e.g. 75", required: false, is_group_by: false, order: 5 },
      { sub_section: "Basic & Funding", name: "Fee Waived?", description: "Check if application fee is waived.", field_type: "Checkbox", placeholder: "Fee Waived?", required: false, is_group_by: false, order: 6 },

      { sub_section: "Timeline & Dates", name: "Application Deadline", description: "Final submission deadline date.", field_type: "Date & Time", required: true, is_group_by: false, order: 7 },
      { sub_section: "Timeline & Dates", name: "Applied Date", description: "Submission date.", field_type: "Date & Time", required: false, is_group_by: false, order: 8 },
      { sub_section: "Timeline & Dates", name: "Interview Date", description: "Scheduled interview date.", field_type: "Date & Time", required: false, is_group_by: false, order: 9 },
      { sub_section: "Timeline & Dates", name: "Decision / Result Date", description: "Expected result announcement date.", field_type: "Date & Time", required: false, is_group_by: false, order: 10 },

      { sub_section: "Essay & Google Doc", name: "Essay Status", description: "Drafting progress.", field_type: "Select / Dropdown", options: ["not_started", "drafting", "under_review", "finalized"], required: false, is_group_by: false, order: 11 },
      { sub_section: "Essay & Google Doc", name: "Google Doc Essay Draft Link", description: "Link to shared writing document or draft.", field_type: "Link", placeholder: "https://docs.google.com/document/d/your-essay-id/edit", required: false, is_group_by: false, order: 12 },
      { sub_section: "Essay & Google Doc", name: "Essay Topic / Prompt & Target Word Count", description: "Motivation letter and essay drafting workspace with AI assistant.", field_type: "Essay with AI Assistant", placeholder: "e.g. Personal statement (650 words): Describe your academic journey...", required: false, is_group_by: false, order: 13 },

      { sub_section: "Checklist & Links", name: "Application Requirements Checklist", description: "Transcripts, recommendation letters, CV/Resume, test scores.", field_type: "Checklist", options: ["Official Transcript", "CV / Resume", "Test Scores (GRE/TOEFL/IELTS)", "Recommendation Letters"], required: false, is_group_by: false, order: 14 },
      { sub_section: "Checklist & Links", name: "Official Application Portal Link", description: "Online portal or scholarship website URL.", field_type: "Link", placeholder: "https://portal.university.edu", required: false, is_group_by: false, order: 15 },
    ];

    const defaultProfSections = [
      { sub_section: "Basic Profile", name: "Professor Name", description: "Full name and academic title.", field_type: "Text", placeholder: "e.g. Dr. Jane Doe", required: true, is_group_by: false, order: 0 },
      { sub_section: "Basic Profile", name: "University / Institution", description: "University or research institution.", field_type: "Text", placeholder: "e.g. MIT / Harvard", required: false, is_group_by: false, order: 1 },
      { sub_section: "Basic Profile", name: "Department / Field", description: "Academic department or faculty field.", field_type: "Text", placeholder: "e.g. Computer Science", required: false, is_group_by: false, order: 2 },
      { sub_section: "Basic Profile", name: "Outreach & Contact Status", description: "Contact stage (To Contact, Contacted, Waiting, Collaborating).", field_type: "Select / Dropdown", options: ["To Contact", "Contacted", "Waiting", "Collaborating"], required: true, is_group_by: true, order: 3 },
      { sub_section: "Basic Profile", name: "Email Address", description: "Official academic email address.", field_type: "Text", placeholder: "professor@university.edu", required: false, is_group_by: false, order: 4 },

      { sub_section: "Outreach & Research", name: "Research Area & Specialization", description: "Specific research topics, lab focus, and personal alignment notes.", field_type: "Text with Counter", placeholder: "Notes on research alignment, lab focus...", required: false, is_group_by: false, order: 5 },
      { sub_section: "Outreach & Research", name: "First Outreach Date", description: "Initial contact or email date.", field_type: "Date & Time", required: false, is_group_by: false, order: 6 },
      { sub_section: "Outreach & Research", name: "Follow-up Date", description: "Scheduled follow-up date.", field_type: "Date & Time", required: false, is_group_by: false, order: 7 },
      { sub_section: "Outreach & Research", name: "Email Draft / Outreach Notes", description: "Draft cold email or meeting notes with AI assistant.", field_type: "Essay with AI Assistant", placeholder: "Draft cold email or meeting notes...", required: false, is_group_by: false, order: 8 },

      { sub_section: "Links & References", name: "Faculty / Lab Web Page", description: "Lab website or faculty profile link.", field_type: "Link", placeholder: "https://lab.university.edu", required: false, is_group_by: false, order: 9 },
      { sub_section: "Links & References", name: "Publications & Materials", description: "Checklist of reviewed papers and sent materials.", field_type: "Checklist", options: ["Recent Papers Reviewed", "CV/Resume Sent", "Research Statement Sent", "Meeting Scheduled"], required: false, is_group_by: false, order: 10 },
    ];

    const defaultOppSections = [
      { sub_section: "Basic Information", name: "Opportunity Title", description: "Title of scholarship, fellowship, or grant.", field_type: "Text", placeholder: "e.g. Chevening Masters Scholarship 2027", required: true, is_group_by: false, order: 0 },
      { sub_section: "Basic Information", name: "Provider / Institution", description: "Sponsoring university or organization.", field_type: "Text", placeholder: "e.g. UK Foreign & Commonwealth Office", required: true, is_group_by: false, order: 1 },
      { sub_section: "Basic Information", name: "Category", description: "Scholarship funding category.", field_type: "Select / Dropdown", options: ["Merit-based", "Need-based", "Research", "Fellowship", "STEM", "Undergraduate", "Graduate"], required: true, is_group_by: false, order: 2 },
      { sub_section: "Basic Information", name: "Country", description: "Destination country for study.", field_type: "Select / Dropdown", options: ["United States", "United Kingdom", "Canada", "Germany", "Australia", "Japan"], required: true, is_group_by: false, order: 3 },
      { sub_section: "Funding & Details", name: "Funding Amount ($)", description: "Award value or annual stipend amount.", field_type: "Number", placeholder: "e.g. 45000", required: false, is_group_by: false, order: 4 },
      { sub_section: "Funding & Details", name: "Degree Level", description: "Target academic level.", field_type: "Select / Dropdown", options: ["Undergraduate", "Masters", "PhD", "Postdoc", "Any"], required: false, is_group_by: false, order: 5 },
      { sub_section: "Funding & Details", name: "Application Fee ($)", description: "Submission fee amount.", field_type: "Number", placeholder: "0", required: false, is_group_by: false, order: 6 },
      { sub_section: "Funding & Details", name: "Fee Waived?", description: "Check if application fee is waived.", field_type: "Checkbox", required: false, is_group_by: false, order: 7 },
      { sub_section: "Links & Content", name: "Official Application Link", description: "Direct application web page URL.", field_type: "Link", placeholder: "https://chevening.org/apply", required: true, is_group_by: false, order: 8 },
      { sub_section: "Links & Content", name: "Short Tagline / Summary", description: "Brief overview for listing cards.", field_type: "Text with Counter", placeholder: "Full tuition, living stipend, and travel allowance...", required: false, is_group_by: false, order: 9 },
      { sub_section: "Links & Content", name: "Full Description & Details", description: "Complete eligibility guidelines with AI assistant.", field_type: "Essay with AI Assistant", placeholder: "Detail eligibility requirements, document checklist...", required: false, is_group_by: false, order: 10 },
    ];

    const defaultBlogSections = [
      { sub_section: "Article Meta", name: "Article Title", description: "Main headline for the guide or blog.", field_type: "Text", placeholder: "e.g. 10 Tips to Win the Chevening Scholarship", required: true, is_group_by: false, order: 0 },
      { sub_section: "Article Meta", name: "Category", description: "Article topic category.", field_type: "Select / Dropdown", options: ["Guide", "Tips", "Scholarships", "Interviews", "Essays", "News", "University-Reviews"], required: true, is_group_by: false, order: 1 },
      { sub_section: "Article Meta", name: "Short Tagline / Excerpt", description: "High-level single sentence preview.", field_type: "Text with Counter", placeholder: "High-level single sentence preview...", required: false, is_group_by: false, order: 2 },
      { sub_section: "Cover & Publishing", name: "Cover Image Asset", description: "High resolution banner image URL.", field_type: "Link", placeholder: "https://images.unsplash.com/photo-...", required: false, is_group_by: false, order: 3 },
      { sub_section: "Cover & Publishing", name: "Publish Immediately on save", description: "Check to publish immediately instead of draft.", field_type: "Checkbox", required: false, is_group_by: false, order: 4 },
      { sub_section: "Content & Draft", name: "Article Content & Guide Draft", description: "Rich text guide draft with AI assistant.", field_type: "Essay with AI Assistant", placeholder: "Write or dump thoughts, then click Polish by AI...", required: true, is_group_by: false, order: 5 },
    ];

    // Seed default configuration for applications if empty or missing group by
    const appSections = await prisma.customTrackerSection.findMany({ where: { tracker_slug: "applications" } });
    if (appSections.length === 0 || !appSections.some((s) => s.is_group_by)) {
      await prisma.customTrackerSection.deleteMany({ where: { tracker_slug: "applications" } });
      await prisma.customTrackerSection.createMany({
        data: defaultAppSections.map((sec) => ({ ...sec, tracker_slug: "applications" })),
      });
    }

    // Seed default configuration for professors if empty or missing group by
    const profSections = await prisma.customTrackerSection.findMany({ where: { tracker_slug: "professors" } });
    if (profSections.length === 0 || !profSections.some((s) => s.is_group_by)) {
      await prisma.customTrackerSection.deleteMany({ where: { tracker_slug: "professors" } });
      await prisma.customTrackerSection.createMany({
        data: defaultProfSections.map((sec) => ({ ...sec, tracker_slug: "professors" })),
      });
    }

    const oppSections = await prisma.customTrackerSection.findMany({ where: { tracker_slug: "opportunities" } });
    if (oppSections.length === 0) {
      await prisma.customTrackerSection.createMany({
        data: defaultOppSections.map((sec) => ({ ...sec, tracker_slug: "opportunities" })),
      });
    }

    const blogSections = await prisma.customTrackerSection.findMany({ where: { tracker_slug: "blogs" } });
    if (blogSections.length === 0) {
      await prisma.customTrackerSection.createMany({
        data: defaultBlogSections.map((sec) => ({ ...sec, tracker_slug: "blogs" })),
      });
    }

    const sections = await prisma.customTrackerSection.findMany({
      orderBy: { order: "asc" },
    });

    return { definitions, sections };
  }

  async createDefinition(data: {
    slug: string;
    title: string;
    description?: string;
    icon?: string;
    pipeline_stages?: any;
  }) {
    const slug = data.slug.toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-");
    return prisma.customTrackerDefinition.upsert({
      where: { slug },
      create: {
        slug,
        title: data.title,
        description: data.description,
        icon: data.icon || "layout-list",
        pipeline_stages: data.pipeline_stages || [
          { id: "lead", name: "Lead & Appointment" },
          { id: "payment", name: "Payment & Processing" },
          { id: "visa", name: "Visa Application Pack" },
        ],
      },
      update: {
        title: data.title,
        description: data.description,
        icon: data.icon,
        pipeline_stages: data.pipeline_stages,
      },
    });
  }

  async createSection(data: {
    tracker_slug: string;
    stage_id?: string;
    sub_section?: string;
    name: string;
    description?: string;
    field_type: string;
    options?: any;
    placeholder?: string;
    required?: boolean;
    is_group_by?: boolean;
    order?: number;
  }) {
    return prisma.customTrackerSection.create({
      data: {
        tracker_slug: data.tracker_slug,
        stage_id: data.stage_id || "general",
        sub_section: data.sub_section || "General",
        name: data.name,
        description: data.description,
        field_type: data.field_type,
        options: data.options || null,
        placeholder: data.placeholder || null,
        required: data.required ?? false,
        is_group_by: data.is_group_by ?? false,
        order: data.order ?? 0,
      },
    });
  }

  async updateSection(
    id: string,
    data: {
      sub_section?: string;
      name?: string;
      description?: string;
      field_type?: string;
      options?: any;
      placeholder?: string;
      required?: boolean;
      is_group_by?: boolean;
      order?: number;
    },
  ) {
    return prisma.customTrackerSection.update({
      where: { id },
      data: {
        ...(data.sub_section !== undefined && { sub_section: data.sub_section }),
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.field_type !== undefined && { field_type: data.field_type }),
        ...(data.options !== undefined && { options: data.options }),
        ...(data.placeholder !== undefined && { placeholder: data.placeholder }),
        ...(data.required !== undefined && { required: data.required }),
        ...(data.is_group_by !== undefined && { is_group_by: data.is_group_by }),
        ...(data.order !== undefined && { order: data.order }),
      },
    });
  }

  async reorderSections(items: Array<{ id: string; order: number }>) {
    return prisma.$transaction(
      items.map((item) =>
        prisma.customTrackerSection.update({
          where: { id: item.id },
          data: { order: item.order },
        }),
      ),
    );
  }

  async deleteSection(id: string) {
    return prisma.customTrackerSection.delete({
      where: { id },
    });
  }

  async deleteDefinition(slug: string) {
    await prisma.customTrackerSection.deleteMany({ where: { tracker_slug: slug } });
    await prisma.customTrackerData.deleteMany({ where: { tracker_slug: slug } });
    return prisma.customTrackerDefinition.delete({ where: { slug } });
  }

  async getUserEntries(trackerSlug: string, userId: string) {
    return prisma.customTrackerData.findMany({
      where: {
        user_id: userId,
        tracker_slug: trackerSlug,
      },
      orderBy: { created_at: "desc" },
    });
  }

  async createUserEntry(
    trackerSlug: string,
    userId: string,
    data: {
      title: string;
      stage_id?: string;
      custom_fields_data?: any;
      links_json?: any;
      files_json?: any;
      essay_side_rules?: string;
    },
  ) {
    return prisma.customTrackerData.create({
      data: {
        user_id: userId,
        tracker_slug: trackerSlug,
        stage_id: data.stage_id || "lead",
        title: data.title,
        custom_fields_data: data.custom_fields_data || {},
        links_json: data.links_json || [],
        files_json: data.files_json || [],
        essay_side_rules: data.essay_side_rules || "",
      },
    });
  }

  async updateUserEntry(
    id: string,
    userId: string,
    data: {
      title?: string;
      stage_id?: string;
      status?: string;
      custom_fields_data?: any;
      links_json?: any;
      files_json?: any;
      essay_side_rules?: string;
    },
  ) {
    const existing = await prisma.customTrackerData.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Entry not found");
    if (existing.user_id !== userId) throw new ForbiddenException();

    return prisma.customTrackerData.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title : existing.title,
        stage_id: data.stage_id !== undefined ? data.stage_id : existing.stage_id,
        status: data.status !== undefined ? data.status : existing.status,
        custom_fields_data: data.custom_fields_data !== undefined ? data.custom_fields_data : existing.custom_fields_data,
        links_json: data.links_json !== undefined ? data.links_json : existing.links_json,
        files_json: data.files_json !== undefined ? data.files_json : existing.files_json,
        essay_side_rules: data.essay_side_rules !== undefined ? data.essay_side_rules : existing.essay_side_rules,
      },
    });
  }

  async deleteUserEntry(id: string, userId: string) {
    const existing = await prisma.customTrackerData.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Entry not found");
    if (existing.user_id !== userId) throw new ForbiddenException();

    return prisma.customTrackerData.delete({ where: { id } });
  }

  async getLinkPreview(urlStr: string) {
    try {
      let targetUrl = urlStr.trim();
      if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
        targetUrl = `https://${targetUrl}`;
      }
      const parsed = new URL(targetUrl);
      const host = parsed.hostname.replace(/^www\./, "");
      // safeFetch refuses internal addresses; a refused or failed fetch just means no preview text.
      const res = await safeFetch(targetUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
        signal: AbortSignal.timeout(3000),
      }).catch(() => null);

      let title = host;
      let description = parsed.pathname !== "/" ? parsed.pathname : "";
      if (res && res.ok) {
        const html = await res.text();
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        if (titleMatch && titleMatch[1]) {
          title = titleMatch[1].trim();
        }
        const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
        if (descMatch && descMatch[1]) {
          description = descMatch[1].trim();
        }
      }
      const favicon = `https://www.google.com/s2/favicons?domain=${host}&sz=64`;
      return {
        url: targetUrl,
        domain: host,
        title,
        description,
        favicon,
      };
    } catch {
      return {
        url: urlStr,
        domain: urlStr,
        title: urlStr,
        description: "",
        favicon: null,
      };
    }
  }
}
