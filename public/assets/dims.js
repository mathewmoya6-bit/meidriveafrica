/* =========================================================
   MEI DRIVE AFRICA - DIMS KENYA
   Shared application engine
   Integrates with existing js/supabase.js
   ========================================================= */

(() => {
    "use strict";

    const CONFIG = {
        homeUrl: "../index.html",
        loginUrl: "../index.html",
        currency: "KES"
    };

    const LICENCE_CATEGORIES = [
        "A1", "A2", "A3", "B1", "B2", "B3",
        "C1", "C", "CE", "D1", "D2", "D3", "G"
    ];

    const TABLES = {
        students: {
            title: "Students",
            singular: "Student",
            table: "dims_students",
            description: "Register and manage driving school students.",
            fields: [
                ["admission_number", "Admission number", "text"],
                ["full_name", "Full name", "text", true],
                ["phone", "Phone number", "tel"],
                ["email", "Email address", "email"],
                ["national_id", "National ID", "text"],
                ["licence_category", "Licence category", "select", false, LICENCE_CATEGORIES],
                ["enrollment_date", "Enrollment date", "date"],
                ["status", "Status", "select", false,
                    ["active", "completed", "suspended", "withdrawn"]]
            ],
            columns: [
                "admission_number", "full_name", "phone",
                "licence_category", "status"
            ]
        },

        instructors: {
            title: "Instructors",
            singular: "Instructor",
            table: "dims_instructors",
            description: "Manage instructor details and licence expiry dates.",
            fields: [
                ["full_name", "Full name", "text", true],
                ["phone", "Phone number", "tel"],
                ["email", "Email address", "email"],
                ["instructor_licence_number", "Instructor licence number", "text"],
                ["licence_expiry", "Licence expiry date", "date"],
                ["specializations", "Specializations (comma separated)", "text"],
                ["status", "Status", "select", false,
                    ["active", "inactive", "suspended"]]
            ],
            columns: [
                "full_name", "phone", "instructor_licence_number",
                "licence_expiry", "status"
            ]
        },

        vehicles: {
            title: "Fleet",
            singular: "Vehicle",
            table: "dims_vehicles",
            description: "Manage training vehicles, insurance and inspection dates.",
            fields: [
                ["registration_number", "Registration number", "text", true],
                ["make", "Vehicle make", "text"],
                ["model", "Vehicle model", "text"],
                ["category", "Training category", "select", false, LICENCE_CATEGORIES],
                ["year", "Year of manufacture", "number"],
                ["insurance_expiry", "Insurance expiry", "date"],
                ["inspection_expiry", "Inspection expiry", "date"],
                ["status", "Status", "select", false,
                    ["available", "in_use", "maintenance", "inactive"]]
            ],
            columns: [
                "registration_number", "make", "model",
                "category", "insurance_expiry", "status"
            ]
        },

        courses: {
            title: "Courses",
            singular: "Course",
            table: "dims_courses",
            description: "Set up training courses, categories, hours and fees.",
            fields: [
                ["course_name", "Course name", "text", true],
                ["licence_category", "Licence category", "select", false, LICENCE_CATEGORIES],
                ["duration_hours", "Duration in hours", "number"],
                ["fee", "Course fee (KES)", "number", true],
                ["description", "Description", "textarea"],
                ["status", "Status", "select", false, ["active", "inactive"]]
            ],
            columns: [
                "course_name", "licence_category",
                "duration_hours", "fee", "status"
            ]
        },

        lessons: {
            title: "Lesson Scheduling",
            singular: "Lesson",
            table: "dims_lessons",
            description: "Schedule practical and theory lessons.",
            fields: [
                ["student_id", "Student", "relation", true, "dims_students", "full_name"],
                ["instructor_id", "Instructor", "relation", true, "dims_instructors", "full_name"],
                ["vehicle_id", "Vehicle", "relation", false, "dims_vehicles", "registration_number"],
                ["course_id", "Course", "relation", false, "dims_courses", "course_name"],
                ["lesson_date", "Lesson date and time", "datetime-local", true],
                ["duration_minutes", "Duration in minutes", "number", true],
                ["lesson_type", "Lesson type", "select", false,
                    ["practical", "theory", "assessment"]],
                ["status", "Status", "select", false,
                    ["scheduled", "in_progress", "completed", "cancelled", "missed"]],
                ["notes", "Lesson notes", "textarea"]
            ],
            columns: [
                "lesson_date", "student_id", "instructor_id",
                "vehicle_id", "lesson_type", "status"
            ]
        },

        payments: {
            title: "Finance",
            singular: "Payment",
            table: "dims_payments",
            description: "Record student fees and other school payments.",
            fields: [
                ["student_id", "Student", "relation", false, "dims_students", "full_name"],
                ["amount", "Amount (KES)", "number", true],
                ["payment_method", "Payment method", "select", true,
                    ["cash", "mpesa", "bank", "card", "other"]],
                ["reference", "Transaction reference", "text"],
                ["payment_date", "Payment date", "datetime-local"],
                ["status", "Status", "select", true,
                    ["recorded", "pending", "reversed", "failed"]],
                ["notes", "Notes", "textarea"]
            ],
            columns: [
                "payment_date", "student_id", "amount",
                "payment_method", "reference", "status"
            ]
        }
    };

    let db = null;
    let currentUser = null;
    let currentSchool = null;
    let currentPage = "dashboard";

    const $ = (selector, root = document) => root.querySelector(selector);

    /* =====================================================
       GENERAL HELPERS
       ===================================================== */

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function money(value) {
        return new Intl.NumberFormat("en-KE", {
            style: "currency",
            currency: CONFIG.currency,
            maximumFractionDigits: 0
        }).format(Number(value || 0));
    }

    function showMessage(message, type = "success") {
        const el = $("#dims-message");
        if (!el) return;

        el.className = `dims-message show ${type}`;
        el.textContent = message;

        el.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }

    function showPageError(message) {
        const holder = $("#dims-page-content");
        if (!holder) return;

        holder.innerHTML = `
            <div class="dims-panel">
                <div class="dims-panel-body">
                    <div class="dims-message show error">
                        ${escapeHTML(message)}
                    </div>
                </div>
            </div>
        `;
    }

    /* =====================================================
       SUPABASE CLIENT
       IMPORTANT:
       MEIDriveReady is a Promise, not the Supabase client.
       ===================================================== */

    async function getClient() {
        // Optional explicit DIMS client.
        if (
            window.DIMS_SUPABASE &&
            typeof window.DIMS_SUPABASE.from === "function"
        ) {
            return window.DIMS_SUPABASE;
        }

        // Optional legacy client aliases.
        const alternativeClients = [
            window.supabaseClient,
            window.MEI_SUPABASE
        ];

        for (const client of alternativeClients) {
            if (client && typeof client.from === "function") {
                return client;
            }
        }

        // Use the existing MEI Drive API wrapper.
        if (window.MEIDriveReady) {
            const api = await window.MEIDriveReady;

            const client =
                api?.getSupabaseClient?.() ||
                window.MEIDrive?.getSupabaseClient?.();

            if (client && typeof client.from === "function") {
                return client;
            }

            throw new Error(
                "MEI Drive API loaded, but its Supabase client is unavailable. Check getSupabaseClient() in js/supabase.js."
            );
        }

        // Support an already initialised MEIDrive API.
        if (
            window.MEIDrive &&
            typeof window.MEIDrive.getSupabaseClient === "function"
        ) {
            const client = window.MEIDrive.getSupabaseClient();

            if (client && typeof client.from === "function") {
                return client;
            }
        }

        throw new Error(
            "MEI Drive Supabase client was not found. Check that ../js/supabase.js loads before ../assets/dims.js."
        );
    }

    /* =====================================================
       APPLICATION INITIALISATION
       ===================================================== */

    async function initialise() {
        db = await getClient();

        const { data, error } = await db.auth.getSession();

        if (error) {
            throw new Error(`Unable to verify login session: ${error.message}`);
        }

        if (!data?.session?.user) {
            renderFatal(
                "Please sign in to your MEI Drive Africa account before accessing Driving School DIMS."
            );
            return;
        }

        currentUser = data.session.user;

        await loadSchool();

        buildShell();

        if (!currentSchool && currentPage !== "schools") {
            showOnboarding();
            return;
        }

        if (currentPage === "dashboard") {
            await renderDashboard();
        } else if (currentPage === "schools") {
            await renderSchools();
        } else if (TABLES[currentPage]) {
            await renderTablePage(currentPage);
        } else {
            renderNotFound();
        }
    }

    /* =====================================================
       SCHOOL / MEMBERSHIP
       ===================================================== */

    async function loadSchool() {
        const { data, error } = await db
            .from("dims_memberships")
            .select("school_id, role, dims_schools(id,name,county,status)")
            .eq("user_id", currentUser.id);

        if (error) {
            console.error("DIMS school lookup:", error);
            throw new Error(
                `Unable to load your school membership: ${error.message}`
            );
        }

        const memberships = data || [];
        const savedId = sessionStorage.getItem("dims_school_id");

        const chosen =
            memberships.find(item => item.school_id === savedId) ||
            memberships[0];

        if (chosen?.dims_schools) {
            currentSchool = {
                ...chosen.dims_schools,
                role: chosen.role
            };

            sessionStorage.setItem(
                "dims_school_id",
                currentSchool.id
            );
        } else {
            currentSchool = null;
        }
    }

    /* =====================================================
       MAIN APPLICATION SHELL
       ===================================================== */

    function buildShell() {
        const root = $("#dims-app");
        if (!root) return;

        const links = [
            ["dashboard", "▦", "Dashboard", "index.html"],
            ["students", "♙", "Students", "students.html"],
            ["instructors", "♟", "Instructors", "instructors.html"],
            ["vehicles", "▣", "Fleet", "fleet.html"],
            ["courses", "▤", "Courses", "courses.html"],
            ["lessons", "◷", "Schedule", "schedule.html"],
            ["payments", "KSh", "Finance", "finance.html"],
            ["schools", "⌂", "School profile", "schools.html"]
        ];

        root.innerHTML = `
            <div class="dims-layout">

                <aside class="dims-sidebar" id="dims-sidebar">

                    <div class="dims-brand">
                        <div class="dims-brand-mark">M</div>
                        <div>
                            <strong>MEI DRIVE AFRICA</strong>
                            <small>DRIVING SCHOOL DIMS</small>
                        </div>
                    </div>

                    <div class="dims-nav-label">Management</div>

                    <nav class="dims-nav">
                        ${links.map(([id, icon, label, href]) => `
                            <a href="${href}"
                               class="${currentPage === id ? "active" : ""}">
                                <span>${icon}</span>${label}
                            </a>
                        `).join("")}
                    </nav>

                    <div class="dims-sidebar-footer">
                        <strong>MEI Drive Africa</strong><br>
                        Drive Safe, Arrive Alive.<br>
                        Kenya Edition
                    </div>

                </aside>

                <main class="dims-main">

                    <header class="dims-topbar">

                        <div style="display:flex;align-items:center;gap:12px">

                            <button
                                class="dims-mobile-menu"
                                id="dims-menu"
                                aria-label="Open menu"
                                type="button">
                                ☰
                            </button>

                            <div>
                                <h1>${escapeHTML(pageTitle())}</h1>
                                <p>${escapeHTML(currentSchool?.name || "School management portal")}</p>
                            </div>

                        </div>

                        <div class="dims-user">
                            <div class="dims-avatar">
                                ${escapeHTML(
                                    (currentUser.email || "U")
                                        .charAt(0)
                                        .toUpperCase()
                                )}
                            </div>

                            <span>${escapeHTML(currentUser.email || "User")}</span>
                        </div>

                    </header>

                    <section class="dims-content" id="dims-content">
                        <div id="dims-message" class="dims-message"></div>
                        <div id="dims-page-content"></div>
                    </section>

                </main>

            </div>
        `;

        $("#dims-menu")?.addEventListener("click", event => {
            event.stopPropagation();
            $("#dims-sidebar")?.classList.toggle("open");
        });

        // Close the mobile menu when tapping outside it or choosing a link.
        document.addEventListener("click", event => {
            const sidebar = $("#dims-sidebar");
            if (!sidebar?.classList.contains("open")) return;
            if (!sidebar.contains(event.target) || event.target.closest("a")) {
                sidebar.classList.remove("open");
            }
        });
    }

    function pageTitle() {
        if (currentPage === "dashboard") return "Dashboard";
        if (currentPage === "schools") return "School Profile";

        return TABLES[currentPage]?.title || "DIMS";
    }

    function renderFatal(message) {
        const root = $("#dims-app");
        if (!root) return;

        root.innerHTML = `
            <div style="
                max-width:650px;
                margin:10vh auto;
                padding:25px;
                font-family:Inter,Arial,sans-serif;
            ">
                <h2 style="color:#0a192f">
                    MEI Drive Africa DIMS
                </h2>

                <p>${escapeHTML(message)}</p>

                <a href="${CONFIG.loginUrl}">
                    Return to MEI Drive Africa
                </a>
            </div>
        `;
    }

    function renderNotFound() {
        const holder = $("#dims-page-content");
        if (!holder) return;

        holder.innerHTML = `
            <div class="dims-panel">
                <div class="dims-empty">Page not found.</div>
            </div>
        `;
    }

    /* =====================================================
       SCHOOL ONBOARDING
       ===================================================== */

    function showOnboarding() {
        $("#dims-page-content").innerHTML = `
            <div class="dims-welcome">
                <div>
                    <h2>
                        Welcome to
                        <span class="accent">Driving School DIMS</span>
                    </h2>

                    <p>
                        Set up your driving school to begin managing
                        students, instructors, vehicles and lessons.
                    </p>
                </div>
            </div>

            <div class="dims-panel">

                <div class="dims-panel-header">
                    <h2>Register your driving school</h2>
                </div>

                <div class="dims-panel-body">

                    <form id="dims-school-form">

                        <div class="dims-form-grid">

                            <div class="dims-field">
                                <label>Driving school name *</label>
                                <input name="name" required>
                            </div>

                            <div class="dims-field">
                                <label>County</label>
                                <input name="county" placeholder="e.g. Siaya">
                            </div>

                            <div class="dims-field">
                                <label>Phone number</label>
                                <input name="phone" type="tel">
                            </div>

                            <div class="dims-field">
                                <label>Email address</label>
                                <input name="email" type="email">
                            </div>

                        </div>

                        <div class="dims-actions">
                            <button
                                class="dims-btn dims-btn-primary"
                                type="submit">
                                Register school
                            </button>
                        </div>

                    </form>

                </div>
            </div>
        `;

        $("#dims-school-form")?.addEventListener(
            "submit",
            createSchool
        );
    }

    async function createSchool(event) {
        event.preventDefault();

        const formElement = event.currentTarget;
        const form = new FormData(formElement);

        const name = String(form.get("name") || "").trim();

        if (!name) {
            showMessage("Enter the driving school name.", "error");
            return;
        }

        const submitButton = formElement.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Registering...";
        }

        try {
            const { data, error } = await db.rpc("dims_create_school", {
                p_name: name,
                p_county: form.get("county") || null,
                p_phone: form.get("phone") || null,
                p_email: form.get("email") || null
            });

            if (error) throw error;

            if (!data) {
                throw new Error(
                    "The school registration completed without returning a school ID. Check the dims_create_school RPC."
                );
            }

            sessionStorage.setItem("dims_school_id", data);

            location.href = "index.html";

        } catch (error) {
            console.error("DIMS school registration:", error);

            showMessage(
                error.message || "Unable to register school.",
                "error"
            );

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Register school";
            }
        }
    }

    /* =====================================================
       SCHOOL PROFILE, BRANCHES & COMPLIANCE MANAGEMENT
       ===================================================== */

    const DIMS_DOCUMENT_BUCKET = "dims-compliance";
    const DIMS_MAX_FILE_SIZE = 5 * 1024 * 1024;

    const REQUIRED_SCHOOL_DOCUMENTS = [
        {
            type: "ntsa_driving_school_licence",
            label: "NTSA Driving School Licence"
        },
        {
            type: "county_single_business_permit",
            label: "County Single Business Permit"
        },
        {
            type: "business_registration_certificate",
            label: "Business Registration Certificate"
        }
    ];

    const ALLOWED_DOCUMENT_TYPES = [
        "application/pdf",
        "image/jpeg",
        "image/png"
    ];

    function schoolRoleCanManage() {
        const role = String(currentSchool?.role || "").toLowerCase();

        return [
            "owner",
            "admin",
            "administrator",
            "manager"
        ].includes(role);
    }

    function safeFileName(name) {
        return String(name || "document")
            .normalize("NFKD")
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .replace(/_+/g, "_")
            .slice(-100);
    }

    function createId() {
        if (window.crypto?.randomUUID) {
            return window.crypto.randomUUID();
        }

        return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }

    function documentStatusBadge(status) {
        const value = String(status || "pending").toLowerCase();

        const css = {
            verified: "",
            pending: "warning",
            rejected: "danger",
            expired: "danger"
        }[value] ?? "warning";

        return `
            <span class="dims-status ${css}">
                ${escapeHTML(value)}
            </span>
        `;
    }

    function isExpired(date) {
        if (!date) return false;

        const expiry = new Date(`${date}T23:59:59`);

        return !Number.isNaN(expiry.getTime()) &&
            expiry.getTime() < Date.now();
    }

    function getDocumentStatus(document) {
        if (isExpired(document.expiry_date)) {
            return "expired";
        }

        return document.verification_status || "pending";
    }

    /* =====================================================
       MAIN SCHOOL PROFILE
       ===================================================== */

    async function renderSchools() {
        const holder = $("#dims-page-content");

        holder.innerHTML = `
            <div class="dims-panel">
                <div class="dims-panel-body">
                    Loading school administration...
                </div>
            </div>
        `;

        const { data, error } = await db
            .from("dims_memberships")
            .select(`
                school_id,
                role,
                created_at,
                dims_schools(
                    id,
                    name,
                    county,
                    phone,
                    email,
                    status
                )
            `)
            .eq("user_id", currentUser.id);

        if (error) {
            showMessage(error.message, "error");
            return;
        }

        const schools = data || [];

        if (!schools.length) {
            holder.innerHTML = `
                <div class="dims-panel">
                    <div class="dims-panel-header">
                        <h2>Register your driving school</h2>
                    </div>

                    <div class="dims-panel-body">
                        <form id="dims-school-form">
                            <div class="dims-form-grid">

                                <div class="dims-field">
                                    <label>School name *</label>
                                    <input name="name" required>
                                </div>

                                <div class="dims-field">
                                    <label>County</label>
                                    <input name="county">
                                </div>

                                <div class="dims-field">
                                    <label>Phone</label>
                                    <input name="phone" type="tel">
                                </div>

                                <div class="dims-field">
                                    <label>Email</label>
                                    <input name="email" type="email">
                                </div>

                            </div>

                            <div class="dims-actions">
                                <button class="dims-btn dims-btn-primary"
                                        type="submit">
                                    Register school
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            `;

            $("#dims-school-form")?.addEventListener("submit", createSchool);
            return;
        }

        const activeSchool = schools.find(
            item => item.school_id === currentSchool?.id
        ) || schools[0];

        currentSchool = {
            ...activeSchool.dims_schools,
            role: activeSchool.role
        };

        sessionStorage.setItem("dims_school_id", currentSchool.id);

        const canManage = schoolRoleCanManage();

        holder.innerHTML = `
            <div class="dims-welcome">
                <div>
                    <h2>School administration</h2>
                    <p>
                        Manage school branches, regulatory documents
                        and declared driving training categories.
                    </p>
                </div>
            </div>

            <div class="dims-panel">
                <div class="dims-panel-header">
                    <h2>Your schools</h2>
                </div>

                <div class="dims-table-wrap">
                    <table class="dims-table">
                        <thead>
                            <tr>
                                <th>School</th>
                                <th>County</th>
                                <th>Your role</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${schools.map(item => {
                                const school = item.dims_schools || {};

                                return `
                                    <tr>
                                        <td>${escapeHTML(school.name || "—")}</td>
                                        <td>${escapeHTML(school.county || "—")}</td>
                                        <td>${escapeHTML(item.role || "—")}</td>
                                        <td>${statusBadge(school.status || "unknown")}</td>
                                        <td>
                                            <button
                                                type="button"
                                                class="dims-btn dims-btn-light"
                                                data-school="${escapeHTML(item.school_id)}">
                                                Open
                                            </button>
                                        </td>
                                    </tr>
                                `;
                            }).join("")}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="dims-panel">
                <div class="dims-panel-header">
                    <h2>School branches</h2>
                </div>

                <div class="dims-panel-body">

                    <div id="dims-branches">
                        Loading branches...
                    </div>

                    ${canManage ? `
                        <h3 style="margin-top:24px">
                            Register a branch
                        </h3>

                        <form id="dims-branch-form">

                            <div class="dims-form-grid">

                                <div class="dims-field">
                                    <label>Branch name *</label>
                                    <input name="branch_name" required>
                                </div>

                                <div class="dims-field">
                                    <label>Branch code</label>
                                    <input name="branch_code">
                                </div>

                                <div class="dims-field">
                                    <label>County *</label>
                                    <input name="county" required>
                                </div>

                                <div class="dims-field">
                                    <label>Town</label>
                                    <input name="town">
                                </div>

                                <div class="dims-field">
                                    <label>Physical address</label>
                                    <input name="physical_address">
                                </div>

                                <div class="dims-field">
                                    <label>Phone</label>
                                    <input name="phone" type="tel">
                                </div>

                                <div class="dims-field">
                                    <label>Email</label>
                                    <input name="email" type="email">
                                </div>

                                <div class="dims-field">
                                    <label>Status</label>
                                    <select name="status">
                                        <option value="active">Active</option>
                                        <option value="pending">Pending</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>

                                <div class="dims-field">
                                    <label>
                                        <input
                                            type="checkbox"
                                            name="is_head_office"
                                            style="width:auto">
                                        Designate as head office
                                    </label>
                                </div>

                            </div>

                            <div class="dims-actions">
                                <button
                                    type="submit"
                                    class="dims-btn dims-btn-primary">
                                    Save branch
                                </button>
                            </div>

                        </form>
                    ` : `
                        <p>You have read-only access to branch information.</p>
                    `}

                </div>
            </div>

            <div class="dims-panel">
                <div class="dims-panel-header">
                    <h2>Regulatory compliance documents</h2>
                </div>

                <div class="dims-panel-body">

                    <p>
                        Upload the school's statutory and regulatory
                        documents for administrative verification.
                    </p>

                    <div id="dims-compliance-summary"></div>

                    <div id="dims-documents">
                        Loading documents...
                    </div>

                    ${canManage ? `
                        <h3 style="margin-top:25px">
                            Upload compliance document
                        </h3>

                        <form id="dims-document-form">

                            <div class="dims-form-grid">

                                <div class="dims-field">
                                    <label>Document type *</label>

                                    <select name="document_type" required>
                                        <option value="">Select document</option>

                                        ${REQUIRED_SCHOOL_DOCUMENTS.map(doc => `
                                            <option value="${doc.type}">
                                                ${doc.label}
                                            </option>
                                        `).join("")}

                                        <option value="other">
                                            Other supporting document
                                        </option>
                                    </select>
                                </div>

                                <div class="dims-field">
                                    <label>Branch</label>
                                    <select name="branch_id" id="dims-document-branch">
                                        <option value="">
                                            Head office / School-wide
                                        </option>
                                    </select>
                                </div>

                                <div class="dims-field">
                                    <label>Document number</label>
                                    <input name="document_number">
                                </div>

                                <div class="dims-field">
                                    <label>Issuing authority</label>
                                    <input
                                        name="issuing_authority"
                                        placeholder="e.g. NTSA">
                                </div>

                                <div class="dims-field">
                                    <label>Issue date</label>
                                    <input name="issue_date" type="date">
                                </div>

                                <div class="dims-field">
                                    <label>Expiry date</label>
                                    <input name="expiry_date" type="date">
                                </div>

                                <div class="dims-field full">
                                    <label>Attachment (PDF, JPG or PNG) *</label>
                                    <input
                                        name="document_file"
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        required>

                                    <small>
                                        Maximum file size: 5 MB.
                                    </small>
                                </div>

                            </div>

                            <div class="dims-actions">
                                <button
                                    type="submit"
                                    class="dims-btn dims-btn-primary">
                                    Upload document
                                </button>
                            </div>

                        </form>
                    ` : `
                        <p>You have read-only access to compliance documents.</p>
                    `}

                </div>
            </div>

            <div class="dims-panel">
                <div class="dims-panel-header">
                    <h2>Licensed driving training categories</h2>
                </div>

                <div class="dims-panel-body">

                    <p>
                        Declare the vehicle licence categories for which
                        this school holds training authorisation.
                        Declarations remain unverified until reviewed
                        by an authorised administrator.
                    </p>

                    <div id="dims-licence-categories">
                        Loading categories...
                    </div>

                    ${canManage ? `
                        <h3 style="margin-top:25px">
                            Add a licensed category
                        </h3>

                        <form id="dims-category-form">

                            <div class="dims-form-grid">

                                <div class="dims-field">
                                    <label>Driving category *</label>

                                    <select name="category" required>
                                        <option value="">Select category</option>

                                        ${LICENCE_CATEGORIES.map(category => `
                                            <option value="${category}">
                                                ${category}
                                            </option>
                                        `).join("")}
                                    </select>
                                </div>

                                <div class="dims-field">
                                    <label>Branch</label>

                                    <select
                                        name="branch_id"
                                        id="dims-category-branch">
                                        <option value="">
                                            Head office / School-wide
                                        </option>
                                    </select>
                                </div>

                                <div class="dims-field">
                                    <label>Licence reference</label>
                                    <input name="licence_reference">
                                </div>

                                <div class="dims-field">
                                    <label>Expiry date</label>
                                    <input name="expiry_date" type="date">
                                </div>

                            </div>

                            <div class="dims-actions">
                                <button
                                    type="submit"
                                    class="dims-btn dims-btn-primary">
                                    Add category
                                </button>
                            </div>

                        </form>
                    ` : `
                        <p>You have read-only access to licence categories.</p>
                    `}

                </div>
            </div>

            ${canManage ? `
                <div class="dims-panel">
                    <div class="dims-panel-header">
                        <h2>Register another school</h2>
                    </div>

                    <div class="dims-panel-body">
                        <form id="dims-school-form">

                            <div class="dims-form-grid">

                                <div class="dims-field">
                                    <label>School name *</label>
                                    <input name="name" required>
                                </div>

                                <div class="dims-field">
                                    <label>County</label>
                                    <input name="county">
                                </div>

                                <div class="dims-field">
                                    <label>Phone</label>
                                    <input name="phone" type="tel">
                                </div>

                                <div class="dims-field">
                                    <label>Email</label>
                                    <input name="email" type="email">
                                </div>

                            </div>

                            <div class="dims-actions">
                                <button
                                    type="submit"
                                    class="dims-btn dims-btn-primary">
                                    Register school
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            ` : ""}
        `;

        holder.querySelector("#dims-school-form")?.addEventListener(
            "submit",
            createSchool
        );

        holder.querySelectorAll("[data-school]").forEach(button => {
            button.addEventListener("click", () => {
                sessionStorage.setItem(
                    "dims_school_id",
                    button.dataset.school
                );

                location.href = "index.html";
            });
        });

        if (canManage) {
            $("#dims-branch-form")?.addEventListener(
                "submit",
                createBranch
            );

            $("#dims-document-form")?.addEventListener(
                "submit",
                uploadSchoolDocument
            );

            $("#dims-category-form")?.addEventListener(
                "submit",
                createLicenceCategory
            );
        }

        await Promise.all([
            loadBranches(),
            loadSchoolDocuments(),
            loadLicenceCategories()
        ]);
    }

    /* =====================================================
       BRANCH MANAGEMENT
       ===================================================== */

    async function loadBranches() {
        const holder = $("#dims-branches");

        if (!holder) return;

        const { data, error } = await db
            .from("dims_school_branches")
            .select("*")
            .eq("school_id", currentSchool.id)
            .order("created_at", { ascending: true });

        if (error) {
            holder.innerHTML = `
                <div class="dims-message show error">
                    ${escapeHTML(error.message)}
                </div>
            `;
            return;
        }

        const branches = data || [];

        const branchOptions = branches.map(branch => `
            <option value="${escapeHTML(branch.id)}">
                ${escapeHTML(branch.branch_name)}
            </option>
        `).join("");

        const documentBranch = $("#dims-document-branch");
        const categoryBranch = $("#dims-category-branch");

        if (documentBranch) {
            documentBranch.innerHTML = `
                <option value="">Head office / School-wide</option>
                ${branchOptions}
            `;
        }

        if (categoryBranch) {
            categoryBranch.innerHTML = `
                <option value="">Head office / School-wide</option>
                ${branchOptions}
            `;
        }

        if (!branches.length) {
            holder.innerHTML = `
                <div class="dims-empty">
                    No branches registered yet.
                </div>
            `;
            return;
        }

        holder.innerHTML = `
            <div class="dims-table-wrap">
                <table class="dims-table">
                    <thead>
                        <tr>
                            <th>Branch</th>
                            <th>Code</th>
                            <th>County</th>
                            <th>Town</th>
                            <th>Phone</th>
                            <th>Head office</th>
                            <th>Status</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${branches.map(branch => `
                            <tr>
                                <td>${escapeHTML(branch.branch_name)}</td>
                                <td>${escapeHTML(branch.branch_code || "—")}</td>
                                <td>${escapeHTML(branch.county || "—")}</td>
                                <td>${escapeHTML(branch.town || "—")}</td>
                                <td>${escapeHTML(branch.phone || "—")}</td>
                                <td>${branch.is_head_office ? "Yes" : "No"}</td>
                                <td>${statusBadge(branch.status)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

    async function createBranch(event) {
        event.preventDefault();

        const formElement = event.currentTarget;
        const form = new FormData(formElement);

        const branchName = String(form.get("branch_name") || "").trim();
        const county = String(form.get("county") || "").trim();

        if (!branchName || !county) {
            showMessage("Branch name and county are required.", "error");
            return;
        }

        const isHeadOffice = form.get("is_head_office") === "on";

        const button = formElement.querySelector('[type="submit"]');

        button.disabled = true;
        button.textContent = "Saving branch...";

        try {
            if (isHeadOffice) {
                const { data: existing, error: lookupError } = await db
                    .from("dims_school_branches")
                    .select("id")
                    .eq("school_id", currentSchool.id)
                    .eq("is_head_office", true);

                if (lookupError) throw lookupError;

                if (existing?.length) {
                    throw new Error(
                        "This school already has a head office. Remove its head-office designation before assigning another."
                    );
                }
            }

            const record = {
                school_id: currentSchool.id,
                branch_name: branchName,
                branch_code: String(form.get("branch_code") || "").trim() || null,
                county,
                town: String(form.get("town") || "").trim() || null,
                physical_address: String(form.get("physical_address") || "").trim() || null,
                phone: String(form.get("phone") || "").trim() || null,
                email: String(form.get("email") || "").trim() || null,
                status: form.get("status") || "active",
                is_head_office: isHeadOffice
            };

            const { error } = await db
                .from("dims_school_branches")
                .insert(record);

            if (error) throw error;

            formElement.reset();

            showMessage("School branch registered successfully.");

            await loadBranches();

        } catch (error) {
            console.error("DIMS branch registration:", error);
            showMessage(error.message || "Unable to register branch.", "error");
        } finally {
            button.disabled = false;
            button.textContent = "Save branch";
        }
    }

    /* =====================================================
       COMPLIANCE DOCUMENT UPLOAD
       ===================================================== */

    async function uploadSchoolDocument(event) {
        event.preventDefault();

        const formElement = event.currentTarget;
        const form = new FormData(formElement);

        const documentType = String(form.get("document_type") || "");
        const file = form.get("document_file");

        if (!documentType || !(file instanceof File) || !file.size) {
            showMessage("Select a document type and attachment.", "error");
            return;
        }

        if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
            showMessage("Only PDF, JPG and PNG documents are accepted.", "error");
            return;
        }

        if (file.size > DIMS_MAX_FILE_SIZE) {
            showMessage("The document must not exceed 5 MB.", "error");
            return;
        }

        const expiryDate = form.get("expiry_date") || null;
        const issueDate = form.get("issue_date") || null;

        if (issueDate && expiryDate && expiryDate < issueDate) {
            showMessage("Expiry date cannot be earlier than issue date.", "error");
            return;
        }

        const branchId = String(form.get("branch_id") || "").trim() || null;

        const button = formElement.querySelector('[type="submit"]');

        button.disabled = true;
        button.textContent = "Uploading document...";

        let uploadedPath = null;

        try {
            const filename = `${createId()}_${safeFileName(file.name)}`;

            const folder = branchId || "head-office";

            uploadedPath = `${currentSchool.id}/${folder}/${filename}`;

            const { error: uploadError } = await db.storage
                .from(DIMS_DOCUMENT_BUCKET)
                .upload(uploadedPath, file, {
                    cacheControl: "3600",
                    contentType: file.type,
                    upsert: false
                });

            if (uploadError) throw uploadError;

            const record = {
                school_id: currentSchool.id,
                branch_id: branchId,
                document_type: documentType,
                document_number: String(form.get("document_number") || "").trim() || null,
                issuing_authority: String(form.get("issuing_authority") || "").trim() || null,
                issue_date: issueDate,
                expiry_date: expiryDate,
                file_name: file.name,
                storage_path: uploadedPath,
                mime_type: file.type,
                file_size: file.size,
                verification_status: "pending",
                uploaded_by: currentUser.id
            };

            const { error: insertError } = await db
                .from("dims_school_documents")
                .insert(record);

            if (insertError) {
                // Attempt to remove the uploaded object if metadata insertion fails.
                await db.storage
                    .from(DIMS_DOCUMENT_BUCKET)
                    .remove([uploadedPath]);

                uploadedPath = null;

                throw insertError;
            }

            formElement.reset();

            showMessage(
                "Document uploaded successfully. It is awaiting verification."
            );

            await loadSchoolDocuments();

        } catch (error) {
            console.error("DIMS document upload:", error);

            showMessage(
                error.message || "Unable to upload compliance document.",
                "error"
            );
        } finally {
            button.disabled = false;
            button.textContent = "Upload document";
        }
    }

    /* =====================================================
       LOAD AND DISPLAY COMPLIANCE DOCUMENTS
       ===================================================== */

    async function loadSchoolDocuments() {
        const holder = $("#dims-documents");
        const summary = $("#dims-compliance-summary");

        if (!holder) return;

        const { data, error } = await db
            .from("dims_school_documents")
            .select(`
                id,
                branch_id,
                document_type,
                document_number,
                issuing_authority,
                issue_date,
                expiry_date,
                file_name,
                storage_path,
                verification_status,
                created_at
            `)
            .eq("school_id", currentSchool.id)
            .order("created_at", { ascending: false });

        if (error) {
            holder.innerHTML = `
                <div class="dims-message show error">
                    ${escapeHTML(error.message)}
                </div>
            `;
            return;
        }

        const documents = data || [];

        const verifiedTypes = new Set(
            documents
                .filter(doc => getDocumentStatus(doc) === "verified")
                .map(doc => doc.document_type)
        );

        const missing = REQUIRED_SCHOOL_DOCUMENTS.filter(
            doc => !verifiedTypes.has(doc.type)
        );

        if (summary) {
            summary.innerHTML = `
                <div class="dims-stat" style="margin:15px 0">
                    <div class="dims-stat-label">
                        Mandatory documents verified
                    </div>

                    <div class="dims-stat-value">
                        ${REQUIRED_SCHOOL_DOCUMENTS.length - missing.length}
                        / ${REQUIRED_SCHOOL_DOCUMENTS.length}
                    </div>

                    <div class="dims-stat-note">
                        ${missing.length
                            ? `${missing.length} mandatory document(s) still require verification`
                            : "All mandatory document types have verified, unexpired records"}
                    </div>
                </div>

                ${missing.length ? `
                    <div class="dims-message show warning">
                        Outstanding: ${missing.map(item => escapeHTML(item.label)).join(", ")}.
                    </div>
                ` : ""}
            `;
        }

        if (!documents.length) {
            holder.innerHTML = `
                <div class="dims-empty">
                    No compliance documents have been uploaded.
                </div>
            `;
            return;
        }

        const branchIds = [
            ...new Set(documents.map(doc => doc.branch_id).filter(Boolean))
        ];

        let branchMap = {};

        if (branchIds.length) {
            const { data: branches } = await db
                .from("dims_school_branches")
                .select("id,branch_name")
                .eq("school_id", currentSchool.id)
                .in("id", branchIds);

            branchMap = Object.fromEntries(
                (branches || []).map(branch => [
                    branch.id,
                    branch.branch_name
                ])
            );
        }

        holder.innerHTML = `
            <div class="dims-table-wrap">
                <table class="dims-table">
                    <thead>
                        <tr>
                            <th>Document</th>
                            <th>Document number</th>
                            <th>Authority</th>
                            <th>Branch</th>
                            <th>Expiry</th>
                            <th>Verification</th>
                            <th>Attachment</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${documents.map(doc => `
                            <tr>
                                <td>
                                    ${escapeHTML(
                                        REQUIRED_SCHOOL_DOCUMENTS.find(
                                            item => item.type === doc.document_type
                                        )?.label || labelFor(doc.document_type)
                                    )}
                                </td>

                                <td>${escapeHTML(doc.document_number || "—")}</td>

                                <td>${escapeHTML(doc.issuing_authority || "—")}</td>

                                <td>
                                    ${escapeHTML(
                                        branchMap[doc.branch_id] || "Head office / School-wide"
                                    )}
                                </td>

                                <td>${escapeHTML(doc.expiry_date || "—")}</td>

                                <td>
                                    ${documentStatusBadge(getDocumentStatus(doc))}
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        class="dims-btn dims-btn-light"
                                        data-document="${escapeHTML(doc.id)}">
                                        View document
                                    </button>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

        holder.querySelectorAll("[data-document]").forEach(button => {
            button.addEventListener("click", () => {
                openSchoolDocument(button.dataset.document);
            });
        });
    }

    /* =====================================================
       OPEN PRIVATE DOCUMENT
       ===================================================== */

    async function openSchoolDocument(documentId) {
        try {
            const { data, error } = await db
                .from("dims_school_documents")
                .select("id,storage_path,file_name")
                .eq("id", documentId)
                .eq("school_id", currentSchool.id)
                .single();

            if (error) throw error;

            const { data: signed, error: signedError } = await db.storage
                .from(DIMS_DOCUMENT_BUCKET)
                .createSignedUrl(data.storage_path, 60);

            if (signedError) throw signedError;

            if (!signed?.signedUrl) {
                throw new Error("Unable to generate document viewing link.");
            }

            window.open(
                signed.signedUrl,
                "_blank",
                "noopener,noreferrer"
            );

        } catch (error) {
            console.error("DIMS document access:", error);

            showMessage(
                error.message || "Unable to open document.",
                "error"
            );
        }
    }

    /* =====================================================
       DECLARED LICENCE CATEGORIES
       ===================================================== */

    async function loadLicenceCategories() {
        const holder = $("#dims-licence-categories");

        if (!holder) return;

        const { data, error } = await db
            .from("dims_school_licence_categories")
            .select("*")
            .eq("school_id", currentSchool.id)
            .order("category");

        if (error) {
            holder.innerHTML = `
                <div class="dims-message show error">
                    ${escapeHTML(error.message)}
                </div>
            `;
            return;
        }

        const categories = data || [];

        if (!categories.length) {
            holder.innerHTML = `
                <div class="dims-empty">
                    No driving categories have been declared.
                </div>
            `;
            return;
        }

        const branchIds = [
            ...new Set(categories.map(item => item.branch_id).filter(Boolean))
        ];

        let branchMap = {};

        if (branchIds.length) {
            const { data: branches } = await db
                .from("dims_school_branches")
                .select("id,branch_name")
                .eq("school_id", currentSchool.id)
                .in("id", branchIds);

            branchMap = Object.fromEntries(
                (branches || []).map(branch => [
                    branch.id,
                    branch.branch_name
                ])
            );
        }

        holder.innerHTML = `
            <div class="dims-table-wrap">
                <table class="dims-table">
                    <thead>
                        <tr>
                            <th>Category</th>
                            <th>Branch</th>
                            <th>Licence reference</th>
                            <th>Expiry</th>
                            <th>Verification</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${categories.map(item => `
                            <tr>
                                <td><strong>${escapeHTML(item.category)}</strong></td>

                                <td>
                                    ${escapeHTML(
                                        branchMap[item.branch_id] || "Head office / School-wide"
                                    )}
                                </td>

                                <td>${escapeHTML(item.licence_reference || "—")}</td>

                                <td>${escapeHTML(item.expiry_date || "—")}</td>

                                <td>
                                    ${documentStatusBadge(
                                        isExpired(item.expiry_date)
                                            ? "expired"
                                            : item.verification_status
                                    )}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

    async function createLicenceCategory(event) {
        event.preventDefault();

        const formElement = event.currentTarget;
        const form = new FormData(formElement);

        const category = String(form.get("category") || "").trim();

        if (!LICENCE_CATEGORIES.includes(category)) {
            showMessage("Select a valid driving category.", "error");
            return;
        }

        const branchId = String(form.get("branch_id") || "").trim() || null;

        const expiryDate = form.get("expiry_date") || null;

        if (expiryDate && isExpired(expiryDate)) {
            showMessage("The category licence expiry date is in the past.", "error");
            return;
        }

        const button = formElement.querySelector('[type="submit"]');

        button.disabled = true;
        button.textContent = "Saving...";

        try {
            let lookup = db
                .from("dims_school_licence_categories")
                .select("id")
                .eq("school_id", currentSchool.id)
                .eq("category", category);

            if (branchId) {
                lookup = lookup.eq("branch_id", branchId);
            } else {
                lookup = lookup.is("branch_id", null);
            }

            const { data: existing, error: lookupError } = await lookup;

            if (lookupError) throw lookupError;

            if (existing?.length) {
                throw new Error(
                    "This category has already been declared for this school or branch."
                );
            }

            const record = {
                school_id: currentSchool.id,
                branch_id: branchId,
                category,
                licence_reference:
                    String(form.get("licence_reference") || "").trim() || null,
                expiry_date: expiryDate,
                verification_status: "pending"
            };

            const { error } = await db
                .from("dims_school_licence_categories")
                .insert(record);

            if (error) throw error;

            formElement.reset();

            showMessage(
                "Driving category added. It is awaiting verification."
            );

            await loadLicenceCategories();

        } catch (error) {
            console.error("DIMS licence category:", error);

            showMessage(
                error.message || "Unable to save category.",
                "error"
            );
        } finally {
            button.disabled = false;
            button.textContent = "Add category";
        }
    }

    /* =====================================================
       DASHBOARD
       ===================================================== */

    async function renderDashboard() {
        const content = $("#dims-page-content");

        content.innerHTML = `
            <div class="dims-welcome">

                <div>
                    <h2>
                        Welcome to
                        <span class="accent">DIMS Kenya</span>
                    </h2>

                    <p>
                        Manage your driving school operations
                        from one central platform.
                    </p>
                </div>

                <a class="dims-btn dims-btn-primary" href="students.html">
                    + Register student
                </a>

            </div>

            <div class="dims-grid" id="dims-stats">
                ${[
                    "Students",
                    "Instructors",
                    "Vehicles",
                    "Scheduled lessons"
                ].map(label => `
                    <div class="dims-stat">
                        <div class="dims-stat-label">${label}</div>
                        <div class="dims-stat-value">—</div>
                        <div class="dims-stat-note">Loading records</div>
                    </div>
                `).join("")}
            </div>

            <div class="dims-panel">

                <div class="dims-panel-header">
                    <h2>Upcoming lessons</h2>
                    <a href="schedule.html">View schedule</a>
                </div>

                <div id="dims-upcoming" class="dims-panel-body">
                    Loading lessons…
                </div>

            </div>
        `;

        const tables = [
            "dims_students",
            "dims_instructors",
            "dims_vehicles",
            "dims_lessons"
        ];

        const labels = [
            "Students",
            "Instructors",
            "Vehicles",
            "Scheduled lessons"
        ];

        const counts = await Promise.all(
            tables.map(table =>
                db
                    .from(table)
                    .select("id", { count: "exact", head: true })
                    .eq("school_id", currentSchool.id)
            )
        );

        $("#dims-stats").innerHTML = counts.map((result, index) => `
            <div class="dims-stat">
                <div class="dims-stat-label">
                    ${labels[index]}
                </div>

                <div class="dims-stat-value">
                    ${result.error ? "—" : result.count ?? 0}
                </div>

                <div class="dims-stat-note">
                    ${result.error ? "Unable to load" : "School records"}
                </div>
            </div>
        `).join("");

        const { data, error } = await db
            .from("dims_lessons")
            .select(`
                id,
                lesson_date,
                lesson_type,
                status,
                dims_students(full_name),
                dims_instructors(full_name)
            `)
            .eq("school_id", currentSchool.id)
            .gte("lesson_date", new Date().toISOString())
            .order("lesson_date", { ascending: true })
            .limit(8);

        const upcoming = $("#dims-upcoming");

        if (error) {
            upcoming.innerHTML = `
                <div class="dims-message show error">
                    ${escapeHTML(error.message)}
                </div>
            `;
            return;
        }

        if (!data?.length) {
            upcoming.innerHTML = `
                <div class="dims-empty">
                    No upcoming lessons have been scheduled.
                </div>
            `;
            return;
        }

        upcoming.innerHTML = `
            <div class="dims-table-wrap">

                <table class="dims-table">

                    <thead>
                        <tr>
                            <th>Date and time</th>
                            <th>Student</th>
                            <th>Instructor</th>
                            <th>Type</th>
                            <th>Status</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${data.map(row => `
                            <tr>
                                <td>
                                    ${escapeHTML(
                                        new Date(row.lesson_date)
                                            .toLocaleString("en-KE")
                                    )}
                                </td>

                                <td>
                                    ${escapeHTML(
                                        row.dims_students?.full_name || "—"
                                    )}
                                </td>

                                <td>
                                    ${escapeHTML(
                                        row.dims_instructors?.full_name || "—"
                                    )}
                                </td>

                                <td>${escapeHTML(row.lesson_type || "—")}</td>

                                <td>${statusBadge(row.status)}</td>
                            </tr>
                        `).join("")}
                    </tbody>

                </table>

            </div>
        `;
    }

    /* =====================================================
       TABLE MANAGEMENT PAGES
       ===================================================== */

    async function renderTablePage(page) {
        const config = TABLES[page];

        $("#dims-page-content").innerHTML = `
            <div class="dims-welcome">
                <div>
                    <h2>${escapeHTML(config.title)} management</h2>
                    <p>${escapeHTML(config.description)}</p>
                </div>
            </div>

            <div class="dims-panel">

                <div class="dims-panel-header">
                    <h2>Add ${escapeHTML(config.singular)}</h2>
                </div>

                <div class="dims-panel-body">

                    <form id="dims-record-form">

                        <div
                            class="dims-form-grid"
                            id="dims-form-fields">
                        </div>

                        <div class="dims-actions">

                            <button
                                type="submit"
                                class="dims-btn dims-btn-primary">
                                Save record
                            </button>

                            <button
                                type="reset"
                                class="dims-btn dims-btn-light">
                                Clear form
                            </button>

                        </div>

                    </form>

                </div>
            </div>

            <div class="dims-panel">

                <div class="dims-panel-header">
                    <h2>${escapeHTML(config.title)} records</h2>
                </div>

                <div class="dims-panel-body">

                    <div class="dims-toolbar">

                        <input
                            id="dims-search"
                            class="dims-search"
                            placeholder="Search records..."
                            type="search">

                        <button
                            id="dims-refresh"
                            class="dims-btn dims-btn-light"
                            type="button">
                            Refresh
                        </button>

                    </div>

                    <div id="dims-record-list">
                        Loading records…
                    </div>

                </div>
            </div>
        `;

        await renderFields(config);

        $("#dims-record-form")?.addEventListener(
            "submit",
            event => saveRecord(event, page)
        );

        $("#dims-record-form")?.addEventListener("reset", () => {
            setTimeout(() => renderFields(config), 0);
        });

        $("#dims-refresh")?.addEventListener(
            "click",
            () => loadRecords(page)
        );

        $("#dims-search")?.addEventListener("input", event => {
            const term = event.target.value.toLowerCase();

            document
                .querySelectorAll("#dims-record-list tbody tr")
                .forEach(row => {
                    row.style.display =
                        row.textContent.toLowerCase().includes(term)
                            ? ""
                            : "none";
                });
        });

        await loadRecords(page);
    }

    /* =====================================================
       DYNAMIC FORM FIELDS
       ===================================================== */

    async function renderFields(config) {
        const holder = $("#dims-form-fields");
        if (!holder) return;

        const html = [];

        for (const field of config.fields) {
            const [
                name,
                label,
                type,
                required,
                optionsOrTable,
                displayColumn
            ] = field;

            if (type === "relation") {
                const { data, error } = await db
                    .from(optionsOrTable)
                    .select(`id,${displayColumn}`)
                    .eq("school_id", currentSchool.id)
                    .order(displayColumn);

                if (error) {
                    console.error(
                        `Unable to load ${optionsOrTable}:`,
                        error
                    );

                    html.push(`
                        <div class="dims-field">
                            <label>${escapeHTML(label)}</label>
                            <select name="${escapeHTML(name)}"
                                ${required ? "required" : ""}
                                disabled>
                                <option value="">
                                    Unable to load options
                                </option>
                            </select>
                            <small>${escapeHTML(error.message)}</small>
                        </div>
                    `);

                    continue;
                }

                html.push(`
                    <div class="dims-field">

                        <label>
                            ${escapeHTML(label)}${required ? " *" : ""}
                        </label>

                        <select
                            name="${escapeHTML(name)}"
                            ${required ? "required" : ""}>

                            <option value="">
                                Select ${escapeHTML(label.toLowerCase())}
                            </option>

                            ${(data || []).map(item => `
                                <option value="${escapeHTML(item.id)}">
                                    ${escapeHTML(item[displayColumn])}
                                </option>
                            `).join("")}

                        </select>

                    </div>
                `);

                continue;
            }

            if (type === "select") {
                html.push(`
                    <div class="dims-field">

                        <label>
                            ${escapeHTML(label)}${required ? " *" : ""}
                        </label>

                        <select
                            name="${escapeHTML(name)}"
                            ${required ? "required" : ""}>

                            <option value="">Select</option>

                            ${(optionsOrTable || []).map(option => `
                                <option value="${escapeHTML(option)}">
                                    ${escapeHTML(option.replaceAll("_", " "))}
                                </option>
                            `).join("")}

                        </select>

                    </div>
                `);

                continue;
            }

            if (type === "textarea") {
                html.push(`
                    <div class="dims-field full">

                        <label>
                            ${escapeHTML(label)}${required ? " *" : ""}
                        </label>

                        <textarea
                            name="${escapeHTML(name)}"
                            ${required ? "required" : ""}>
                        </textarea>

                    </div>
                `);

                continue;
            }

            html.push(`
                <div class="dims-field">

                    <label>
                        ${escapeHTML(label)}${required ? " *" : ""}
                    </label>

                    <input
                        name="${escapeHTML(name)}"
                        type="${escapeHTML(type)}"
                        ${required ? "required" : ""}
                        ${type === "number" ? 'step="any" min="0"' : ""}>

                </div>
            `);
        }

        holder.innerHTML = html.join("");
    }

    /* =====================================================
       SAVE RECORDS
       ===================================================== */

    async function saveRecord(event, page) {
        event.preventDefault();

        // Capture the form before awaiting; currentTarget is not
        // reliable after an asynchronous event handler resumes.
        const formElement = event.currentTarget;

        const config = TABLES[page];
        const form = new FormData(formElement);
        const record = {
            school_id: currentSchool.id
        };

        for (const field of config.fields) {
            const [name, , type] = field;

            let value = form.get(name);

            if (value === "") {
                value = null;
            }

            if (type === "number" && value !== null) {
                value = Number(value);

                if (!Number.isFinite(value)) {
                    showMessage(
                        `Enter a valid number for ${labelFor(name)}.`,
                        "error"
                    );
                    return;
                }
            }

            if (type === "datetime-local" && value) {
                const date = new Date(value);

                if (Number.isNaN(date.getTime())) {
                    showMessage(
                        `Enter a valid date for ${labelFor(name)}.`,
                        "error"
                    );
                    return;
                }

                value = date.toISOString();
            }

            if (name === "specializations") {
                value = value
                    ? value.split(",")
                        .map(item => item.trim())
                        .filter(Boolean)
                    : [];
            }

            record[name] = value;
        }

        const submitButton = formElement.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Saving...";
        }

        try {
            const { error } = await db
                .from(config.table)
                .insert(record);

            if (error) throw error;

            showMessage(
                `${config.singular} record saved successfully.`
            );

            formElement.reset();

            await renderFields(config);
            await loadRecords(page);

        } catch (error) {
            console.error("DIMS save record:", error);

            showMessage(
                error.message || "Unable to save record.",
                "error"
            );

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Save record";
            }
        }
    }

    /* =====================================================
       LOAD RECORDS
       ===================================================== */

    async function loadRecords(page) {
        const config = TABLES[page];
        const holder = $("#dims-record-list");

        if (!holder) return;

        holder.textContent = "Loading records…";

        const { data, error } = await db
            .from(config.table)
            .select("*")
            .eq("school_id", currentSchool.id)
            .order("created_at", { ascending: false })
            .limit(200);

        if (error) {
            holder.innerHTML = `
                <div class="dims-message show error">
                    ${escapeHTML(error.message)}
                </div>
            `;
            return;
        }

        if (!data?.length) {
            holder.innerHTML = `
                <div class="dims-empty">
                    No records found. Add your first record
                    using the form above.
                </div>
            `;
            return;
        }

        let rows = data;

        if (page === "lessons") {
            rows = await enrichLessons(data);
        }

        if (page === "payments") {
            rows = await enrichPayments(data);
        }

        holder.innerHTML = `
            <div class="dims-table-wrap">

                <table class="dims-table">

                    <thead>
                        <tr>
                            ${config.columns.map(col => `
                                <th>${escapeHTML(labelFor(col))}</th>
                            `).join("")}
                        </tr>
                    </thead>

                    <tbody>
                        ${rows.map(row => `
                            <tr>
                                ${config.columns.map(col => `
                                    <td>${formatCell(col, row[col])}</td>
                                `).join("")}
                            </tr>
                        `).join("")}
                    </tbody>

                </table>

            </div>
        `;
    }

    /* =====================================================
       RELATION ENRICHMENT
       ===================================================== */

    async function enrichLessons(rows) {
        const ids = {
            students: [
                ...new Set(rows.map(row => row.student_id).filter(Boolean))
            ],
            instructors: [
                ...new Set(rows.map(row => row.instructor_id).filter(Boolean))
            ],
            vehicles: [
                ...new Set(rows.map(row => row.vehicle_id).filter(Boolean))
            ]
        };

        const [students, instructors, vehicles] = await Promise.all([
            ids.students.length
                ? db.from("dims_students")
                    .select("id,full_name")
                    .eq("school_id", currentSchool.id)
                    .in("id", ids.students)
                : { data: [] },

            ids.instructors.length
                ? db.from("dims_instructors")
                    .select("id,full_name")
                    .eq("school_id", currentSchool.id)
                    .in("id", ids.instructors)
                : { data: [] },

            ids.vehicles.length
                ? db.from("dims_vehicles")
                    .select("id,registration_number")
                    .eq("school_id", currentSchool.id)
                    .in("id", ids.vehicles)
                : { data: [] }
        ]);

        const studentMap = Object.fromEntries(
            (students.data || []).map(item => [
                item.id,
                item.full_name
            ])
        );

        const instructorMap = Object.fromEntries(
            (instructors.data || []).map(item => [
                item.id,
                item.full_name
            ])
        );

        const vehicleMap = Object.fromEntries(
            (vehicles.data || []).map(item => [
                item.id,
                item.registration_number
            ])
        );

        return rows.map(row => ({
            ...row,
            student_id: studentMap[row.student_id] || "—",
            instructor_id: instructorMap[row.instructor_id] || "—",
            vehicle_id: vehicleMap[row.vehicle_id] || "—"
        }));
    }

    async function enrichPayments(rows) {
        const ids = [
            ...new Set(rows.map(row => row.student_id).filter(Boolean))
        ];

        const { data, error } = ids.length
            ? await db
                .from("dims_students")
                .select("id,full_name")
                .eq("school_id", currentSchool.id)
                .in("id", ids)
            : { data: [], error: null };

        if (error) {
            console.error("DIMS payment student lookup:", error);
        }

        const map = Object.fromEntries(
            (data || []).map(item => [
                item.id,
                item.full_name
            ])
        );

        return rows.map(row => ({
            ...row,
            student_id: map[row.student_id] || "—"
        }));
    }

    /* =====================================================
       DISPLAY HELPERS
       ===================================================== */

    function labelFor(value) {
        return String(value)
            .replaceAll("_", " ")
            .replace(/\b\w/g, char => char.toUpperCase());
    }

    function formatCell(key, value) {
        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return "—";
        }

        if (key === "amount" || key === "fee") {
            return escapeHTML(money(value));
        }

        if ([
            "lesson_date",
            "payment_date",
            "enrollment_date",
            "licence_expiry",
            "insurance_expiry",
            "inspection_expiry"
        ].includes(key)) {
            const date = new Date(value);

            return Number.isNaN(date.getTime())
                ? "—"
                : escapeHTML(date.toLocaleString("en-KE"));
        }

        if (key === "status") {
            return statusBadge(value);
        }

        if (Array.isArray(value)) {
            return escapeHTML(value.join(", "));
        }

        return escapeHTML(value);
    }

    function statusBadge(value) {
        const status = String(value || "unknown");

        const bad = [
            "suspended",
            "inactive",
            "cancelled",
            "missed",
            "failed",
            "reversed",
            "withdrawn"
        ];

        const warning = [
            "pending",
            "maintenance",
            "in_progress"
        ];

        const css = bad.includes(status)
            ? "danger"
            : warning.includes(status)
                ? "warning"
                : "";

        return `
            <span class="dims-status ${css}">
                ${escapeHTML(status.replaceAll("_", " "))}
            </span>
        `;
    }

    /* =====================================================
       START APPLICATION
       ===================================================== */

    function startDims() {
        const root = $("#dims-app");

        if (!root) return;

        currentPage = root.dataset.page || "dashboard";

        initialise().catch(error => {
            console.error("DIMS initialisation error:", error);

            renderFatal(
                error.message || "Unable to initialise DIMS."
            );
        });
    }

    // Works whether this script loads before or after DOMContentLoaded.
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startDims);
    } else {
        startDims();
    }

})();
