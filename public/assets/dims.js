
/* =========================================================
   MEI DRIVE AFRICA - DIMS KENYA
   Shared application engine
   ========================================================= */

(() => {
    "use strict";

    const CONFIG = {
        homeUrl: "../index.html",
        loginUrl: "../index.html",
        currency: "KES"
    };

    const TABLES = {
        students: {
            title: "Students",
            table: "dims_students",
            description: "Register and manage driving school students.",
            fields: [
                ["admission_number", "Admission number", "text"],
                ["full_name", "Full name", "text", true],
                ["phone", "Phone number", "tel"],
                ["email", "Email address", "email"],
                ["national_id", "National ID", "text"],
                ["licence_category", "Licence category", "select", false,
                    ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C", "CE", "D1", "D2", "D3", "G"]],
                ["enrollment_date", "Enrollment date", "date"],
                ["status", "Status", "select", false,
                    ["active", "completed", "suspended", "withdrawn"]]
            ],
            columns: ["admission_number", "full_name", "phone", "licence_category", "status"]
        },

        instructors: {
            title: "Instructors",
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
            columns: ["full_name", "phone", "instructor_licence_number", "licence_expiry", "status"]
        },

        vehicles: {
            title: "Fleet",
            table: "dims_vehicles",
            description: "Manage training vehicles, insurance and inspection dates.",
            fields: [
                ["registration_number", "Registration number", "text", true],
                ["make", "Vehicle make", "text"],
                ["model", "Vehicle model", "text"],
                ["category", "Training category", "select", false,
                    ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C", "CE", "D1", "D2", "D3", "G"]],
                ["year", "Year of manufacture", "number"],
                ["insurance_expiry", "Insurance expiry", "date"],
                ["inspection_expiry", "Inspection expiry", "date"],
                ["status", "Status", "select", false,
                    ["available", "in_use", "maintenance", "inactive"]]
            ],
            columns: ["registration_number", "make", "model", "category", "insurance_expiry", "status"]
        },

        courses: {
            title: "Courses",
            table: "dims_courses",
            description: "Set up training courses, categories, hours and fees.",
            fields: [
                ["course_name", "Course name", "text", true],
                ["licence_category", "Licence category", "select", false,
                    ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C", "CE", "D1", "D2", "D3", "G"]],
                ["duration_hours", "Duration in hours", "number"],
                ["fee", "Course fee (KES)", "number", true],
                ["description", "Description", "textarea"],
                ["status", "Status", "select", false, ["active", "inactive"]]
            ],
            columns: ["course_name", "licence_category", "duration_hours", "fee", "status"]
        },

        lessons: {
            title: "Lesson Scheduling",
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
            columns: ["lesson_date", "student_id", "instructor_id", "vehicle_id", "lesson_type", "status"]
        },

        payments: {
            title: "Finance",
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
            columns: ["payment_date", "student_id", "amount", "payment_method", "reference", "status"]
        }
    };

    let db = null;
    let currentUser = null;
    let currentSchool = null;
    let currentPage = "dashboard";

    const $ = (selector, root = document) => root.querySelector(selector);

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
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function getClient() {
        return window.DIMS_SUPABASE ||
            window.supabaseClient ||
            window.MEI_SUPABASE ||
            window.MEIDriveReady?.supabase ||
            null;
    }

    async function initialise() {
        db = getClient();

        if (!db) {
            renderFatal(
                "Supabase client not found. Configure window.DIMS_SUPABASE in the DIMS page after loading your existing Supabase client."
            );
            return;
        }

        const { data, error } = await db.auth.getSession();

        if (error || !data?.session?.user) {
            renderFatal("Please sign in to access Driving School DIMS.");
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

    async function loadSchool() {
        const { data, error } = await db
            .from("dims_memberships")
            .select("school_id, role, dims_schools(id,name,county,status)")
            .eq("user_id", currentUser.id);

        if (error) {
            console.error("School lookup:", error);
            return;
        }

        const memberships = data || [];
        const savedId = sessionStorage.getItem("dims_school_id");

        const chosen = memberships.find(x => x.school_id === savedId) ||
            memberships[0];

        if (chosen?.dims_schools) {
            currentSchool = {
                ...chosen.dims_schools,
                role: chosen.role
            };
            sessionStorage.setItem("dims_school_id", currentSchool.id);
        }
    }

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
                            <a href="${href}" class="${currentPage === id ? "active" : ""}">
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
                            <button class="dims-mobile-menu" id="dims-menu" aria-label="Open menu">☰</button>
                            <div>
                                <h1>${escapeHTML(pageTitle())}</h1>
                                <p>${escapeHTML(currentSchool?.name || "School management portal")}</p>
                            </div>
                        </div>
                        <div class="dims-user">
                            <div class="dims-avatar">${escapeHTML((currentUser.email || "U").charAt(0).toUpperCase())}</div>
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

        $("#dims-menu")?.addEventListener("click", () => {
            $("#dims-sidebar")?.classList.toggle("open");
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
            <div style="max-width:650px;margin:10vh auto;padding:25px;font-family:Inter,Arial">
                <h2 style="color:#0a192f">MEI Drive Africa DIMS</h2>
                <p>${escapeHTML(message)}</p>
                <a href="${CONFIG.loginUrl}">Return to MEI Drive Africa</a>
            </div>
        `;
    }

    function renderNotFound() {
        $("#dims-page-content").innerHTML =
            `<div class="dims-panel"><div class="dims-empty">Page not found.</div></div>`;
    }

    function showOnboarding() {
        $("#dims-page-content").innerHTML = `
            <div class="dims-welcome">
                <div>
                    <h2>Welcome to <span class="accent">Driving School DIMS</span></h2>
                    <p>Set up your driving school to begin managing students, instructors, vehicles and lessons.</p>
                </div>
            </div>

            <div class="dims-panel">
                <div class="dims-panel-header"><h2>Register your driving school</h2></div>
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
                            <button class="dims-btn dims-btn-primary" type="submit">Register school</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        $("#dims-school-form").addEventListener("submit", createSchool);
    }

    async function createSchool(event) {
        event.preventDefault();

        const form = new FormData(event.currentTarget);
        const { data, error } = await db.rpc("dims_create_school", {
            p_name: form.get("name"),
            p_county: form.get("county") || null,
            p_phone: form.get("phone") || null,
            p_email: form.get("email") || null
        });

        if (error) {
            showMessage(error.message, "error");
            return;
        }

        sessionStorage.setItem("dims_school_id", data);
        location.href = "index.html";
    }

    async function renderSchools() {
        const { data, error } = await db
            .from("dims_memberships")
            .select("school_id, role, created_at, dims_schools(id,name,county,phone,email,status)")
            .eq("user_id", currentUser.id);

        if (error) {
            showMessage(error.message, "error");
            return;
        }

        const schools = data || [];

        $("#dims-page-content").innerHTML = `
            <div class="dims-welcome">
                <div>
                    <h2>School administration</h2>
                    <p>Manage the school account connected to your login.</p>
                </div>
            </div>

            <div class="dims-panel">
                <div class="dims-panel-header"><h2>Your schools</h2></div>
                <div class="dims-table-wrap">
                    <table class="dims-table">
                        <thead><tr><th>School</th><th>County</th><th>Your role</th><th>Status</th><th>Action</th></tr></thead>
                        <tbody>
                            ${schools.map(item => {
                                const school = item.dims_schools || {};
                                return `<tr>
                                    <td>${escapeHTML(school.name)}</td>
                                    <td>${escapeHTML(school.county || "—")}</td>
                                    <td>${escapeHTML(item.role)}</td>
                                    <td>${escapeHTML(school.status || "—")}</td>
                                    <td><button class="dims-btn dims-btn-light" data-school="${escapeHTML(item.school_id)}">Open</button></td>
                                </tr>`;
                            }).join("") || `<tr><td colspan="5" class="dims-empty">No school registered.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="dims-panel">
                <div class="dims-panel-header"><h2>Register another school</h2></div>
                <div class="dims-panel-body">
                    <form id="dims-school-form">
                        <div class="dims-form-grid">
                            <div class="dims-field"><label>School name *</label><input name="name" required></div>
                            <div class="dims-field"><label>County</label><input name="county"></div>
                            <div class="dims-field"><label>Phone</label><input name="phone" type="tel"></div>
                            <div class="dims-field"><label>Email</label><input name="email" type="email"></div>
                        </div>
                        <div class="dims-actions"><button class="dims-btn dims-btn-primary">Register school</button></div>
                    </form>
                </div>
            </div>
        `;

        $("#dims-school-form").addEventListener("submit", createSchool);

        document.querySelectorAll("[data-school]").forEach(button => {
            button.addEventListener("click", () => {
                sessionStorage.setItem("dims_school_id", button.dataset.school);
                location.href = "index.html";
            });
        });
    }

    async function renderDashboard() {
        const content = $("#dims-page-content");

        content.innerHTML = `
            <div class="dims-welcome">
                <div>
                    <h2>Welcome to <span class="accent">DIMS Kenya</span></h2>
                    <p>Manage your driving school operations from one central platform.</p>
                </div>
                <a class="dims-btn dims-btn-primary" href="students.html">+ Register student</a>
            </div>
            <div class="dims-grid" id="dims-stats">
                ${["Students","Instructors","Vehicles","Scheduled lessons"].map(label => `
                    <div class="dims-stat">
                        <div class="dims-stat-label">${label}</div>
                        <div class="dims-stat-value">—</div>
                        <div class="dims-stat-note">Loading records</div>
                    </div>
                `).join("")}
            </div>
            <div class="dims-panel">
                <div class="dims-panel-header"><h2>Upcoming lessons</h2><a href="schedule.html">View schedule</a></div>
                <div id="dims-upcoming" class="dims-panel-body">Loading lessons…</div>
            </div>
        `;

        const tables = ["dims_students", "dims_instructors", "dims_vehicles", "dims_lessons"];

        const counts = await Promise.all(tables.map(table =>
            db.from(table).select("id", { count: "exact", head: true })
                .eq("school_id", currentSchool.id)
        ));

        const stats = $("#dims-stats");
        const labels = ["Students", "Instructors", "Vehicles", "Scheduled lessons"];

        stats.innerHTML = counts.map((result, index) => `
            <div class="dims-stat">
                <div class="dims-stat-label">${labels[index]}</div>
                <div class="dims-stat-value">${result.error ? "—" : result.count ?? 0}</div>
                <div class="dims-stat-note">${result.error ? "Unable to load" : "School records"}</div>
            </div>
        `).join("");

        const { data, error } = await db
            .from("dims_lessons")
            .select("id,lesson_date,lesson_type,status,dims_students(full_name),dims_instructors(full_name)")
            .eq("school_id", currentSchool.id)
            .gte("lesson_date", new Date().toISOString())
            .order("lesson_date", { ascending: true })
            .limit(8);

        const upcoming = $("#dims-upcoming");

        if (error) {
            upcoming.textContent = error.message;
            return;
        }

        if (!data?.length) {
            upcoming.innerHTML = `<div class="dims-empty">No upcoming lessons have been scheduled.</div>`;
            return;
        }

        upcoming.innerHTML = `
            <div class="dims-table-wrap">
                <table class="dims-table">
                    <thead><tr><th>Date and time</th><th>Student</th><th>Instructor</th><th>Type</th><th>Status</th></tr></thead>
                    <tbody>
                        ${data.map(row => `
                            <tr>
                                <td>${escapeHTML(new Date(row.lesson_date).toLocaleString("en-KE"))}</td>
                                <td>${escapeHTML(row.dims_students?.full_name || "—")}</td>
                                <td>${escapeHTML(row.dims_instructors?.full_name || "—")}</td>
                                <td>${escapeHTML(row.lesson_type)}</td>
                                <td>${statusBadge(row.status)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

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
                <div class="dims-panel-header"><h2>Add ${escapeHTML(config.title.slice(0, -1) || config.title)}</h2></div>
                <div class="dims-panel-body">
                    <form id="dims-record-form">
                        <div class="dims-form-grid" id="dims-form-fields"></div>
                        <div class="dims-actions">
                            <button type="submit" class="dims-btn dims-btn-primary">Save record</button>
                            <button type="reset" class="dims-btn dims-btn-light">Clear form</button>
                        </div>
                    </form>
                </div>
            </div>

            <div class="dims-panel">
                <div class="dims-panel-header"><h2>${escapeHTML(config.title)} records</h2></div>
                <div class="dims-panel-body">
                    <div class="dims-toolbar">
                        <input id="dims-search" class="dims-search" placeholder="Search records...">
                        <button id="dims-refresh" class="dims-btn dims-btn-light" type="button">Refresh</button>
                    </div>
                    <div id="dims-record-list">Loading records…</div>
                </div>
            </div>
        `;

        await renderFields(config);

        $("#dims-record-form").addEventListener("submit", event => saveRecord(event, page));
        $("#dims-record-form").addEventListener("reset", () => {
            setTimeout(() => renderFields(config), 0);
        });

        $("#dims-refresh").addEventListener("click", () => loadRecords(page));

        $("#dims-search").addEventListener("input", event => {
            const term = event.target.value.toLowerCase();
            document.querySelectorAll("#dims-record-list tbody tr").forEach(row => {
                row.style.display = row.textContent.toLowerCase().includes(term) ? "" : "none";
            });
        });

        await loadRecords(page);
    }

    async function renderFields(config) {
        const holder = $("#dims-form-fields");
        if (!holder) return;

        const html = [];

        for (const field of config.fields) {
            const [name, label, type, required, optionsOrTable, displayColumn] = field;

            if (type === "relation") {
                const { data } = await db
                    .from(optionsOrTable)
                    .select(`id,${displayColumn}`)
                    .eq("school_id", currentSchool.id)
                    .order(displayColumn);

                html.push(`
                    <div class="dims-field">
                        <label>${escapeHTML(label)}${required ? " *" : ""}</label>
                        <select name="${name}" ${required ? "required" : ""}>
                            <option value="">Select ${escapeHTML(label.toLowerCase())}</option>
                            ${(data || []).map(item => `
                                <option value="${escapeHTML(item.id)}">${escapeHTML(item[displayColumn])}</option>
                            `).join("")}
                        </select>
                    </div>
                `);
                continue;
            }

            if (type === "select") {
                html.push(`
                    <div class="dims-field">
                        <label>${escapeHTML(label)}${required ? " *" : ""}</label>
                        <select name="${name}" ${required ? "required" : ""}>
                            <option value="">Select</option>
                            ${(optionsOrTable || []).map(option => `
                                <option value="${escapeHTML(option)}">${escapeHTML(option.replaceAll("_", " "))}</option>
                            `).join("")}
                        </select>
                    </div>
                `);
                continue;
            }

            if (type === "textarea") {
                html.push(`
                    <div class="dims-field full">
                        <label>${escapeHTML(label)}</label>
                        <textarea name="${name}"></textarea>
                    </div>
                `);
                continue;
            }

            html.push(`
                <div class="dims-field">
                    <label>${escapeHTML(label)}${required ? " *" : ""}</label>
                    <input
                        name="${name}"
                        type="${type}"
                        ${required ? "required" : ""}
                        ${type === "number" ? 'step="any" min="0"' : ""}
                    >
                </div>
            `);
        }

        holder.innerHTML = html.join("");
    }

    async function saveRecord(event, page) {
        event.preventDefault();

        const config = TABLES[page];
        const form = new FormData(event.currentTarget);
        const record = { school_id: currentSchool.id };

        for (const field of config.fields) {
            const [name, , type] = field;
            let value = form.get(name);

            if (value === "") value = null;

            if (type === "number" && value !== null) {
                value = Number(value);
            }

            if (type === "datetime-local" && value) {
                value = new Date(value).toISOString();
            }

            if (name === "specializations" && value) {
                value = value.split(",").map(x => x.trim()).filter(Boolean);
            }

            record[name] = value;
        }

        const { error } = await db
            .from(config.table)
            .insert(record);

        if (error) {
            showMessage(error.message, "error");
            return;
        }

        showMessage(`${config.title} record saved successfully.`);
        event.currentTarget.reset();

        await renderFields(config);
        await loadRecords(page);
    }

    async function loadRecords(page) {
        const config = TABLES[page];
        const holder = $("#dims-record-list");

        holder.textContent = "Loading records…";

        const { data, error } = await db
            .from(config.table)
            .select("*")
            .eq("school_id", currentSchool.id)
            .order("created_at", { ascending: false })
            .limit(200);

        if (error) {
            holder.innerHTML = `<div class="dims-message show error">${escapeHTML(error.message)}</div>`;
            return;
        }

        if (!data?.length) {
            holder.innerHTML = `<div class="dims-empty">No records found. Add your first record using the form above.</div>`;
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
                        <tr>${config.columns.map(col => `<th>${escapeHTML(labelFor(col))}</th>`).join("")}</tr>
                    </thead>
                    <tbody>
                        ${rows.map(row => `
                            <tr>
                                ${config.columns.map(col => `<td>${formatCell(col, row[col])}</td>`).join("")}
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

    async function enrichLessons(rows) {
        const ids = {
            students: [...new Set(rows.map(x => x.student_id).filter(Boolean))],
            instructors: [...new Set(rows.map(x => x.instructor_id).filter(Boolean))],
            vehicles: [...new Set(rows.map(x => x.vehicle_id).filter(Boolean))]
        };

        const [students, instructors, vehicles] = await Promise.all([
            ids.students.length ? db.from("dims_students").select("id,full_name").in("id", ids.students) : { data: [] },
            ids.instructors.length ? db.from("dims_instructors").select("id,full_name").in("id", ids.instructors) : { data: [] },
            ids.vehicles.length ? db.from("dims_vehicles").select("id,registration_number").in("id", ids.vehicles) : { data: [] }
        ]);

        const studentMap = Object.fromEntries((students.data || []).map(x => [x.id, x.full_name]));
        const instructorMap = Object.fromEntries((instructors.data || []).map(x => [x.id, x.full_name]));
        const vehicleMap = Object.fromEntries((vehicles.data || []).map(x => [x.id, x.registration_number]));

        return rows.map(row => ({
            ...row,
            student_id: studentMap[row.student_id] || "—",
            instructor_id: instructorMap[row.instructor_id] || "—",
            vehicle_id: vehicleMap[row.vehicle_id] || "—"
        }));
    }

    async function enrichPayments(rows) {
        const ids = [...new Set(rows.map(x => x.student_id).filter(Boolean))];

        const { data } = ids.length
            ? await db.from("dims_students").select("id,full_name").in("id", ids)
            : { data: [] };

        const map = Object.fromEntries((data || []).map(x => [x.id, x.full_name]));

        return rows.map(row => ({
            ...row,
            student_id: map[row.student_id] || "—"
        }));
    }

    function labelFor(value) {
        return value.replaceAll("_", " ").replace(/\b\w/g, char => char.toUpperCase());
    }

    function formatCell(key, value) {
        if (value === null || value === undefined || value === "") return "—";

        if (key === "amount" || key === "fee") return escapeHTML(money(value));

        if (["lesson_date", "payment_date", "enrollment_date", "licence_expiry", "insurance_expiry", "inspection_expiry"].includes(key)) {
            const date = new Date(value);
            return Number.isNaN(date.getTime()) ? "—" : escapeHTML(date.toLocaleString("en-KE"));
        }

        if (key === "status") return statusBadge(value);

        if (Array.isArray(value)) return escapeHTML(value.join(", "));

        return escapeHTML(value);
    }

    function statusBadge(value) {
        const status = String(value || "unknown");
        const bad = ["suspended", "inactive", "cancelled", "missed", "failed", "reversed", "withdrawn"];
        const warning = ["pending", "maintenance", "in_progress"];

        const css = bad.includes(status) ? "danger" : warning.includes(status) ? "warning" : "";

        return `<span class="dims-status ${css}">${escapeHTML(status.replaceAll("_", " "))}</span>`;
    }

    document.addEventListener("DOMContentLoaded", () => {
        const root = $("#dims-app");
        if (!root) return;

        currentPage = root.dataset.page || "dashboard";
        initialise().catch(error => {
            console.error("DIMS initialisation error:", error);
            renderFatal(error.message || "Unable to initialise DIMS.");
        });
    });

})();
