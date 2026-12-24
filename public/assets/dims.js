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
                ["branch_id", "Branch", "relation", false, "dims_school_branches", "branch_name"],
                ["licence_category", "Licence category", "select", false, LICENCE_CATEGORIES],
                ["pdl_number", "Provisional driving licence number", "text"],
                ["pdl_issue_date", "PDL issue date", "date"],
                ["pdl_expiry_date", "PDL expiry date", "date"],
                ["medical_certificate_reference", "Medical certificate reference", "text"],
                ["medical_certificate_expiry", "Medical certificate expiry", "date"],
                ["training_completed_at", "Approved training programme completion date", "date"],
                ["performance_report_score_percent", "Performance report score (%)", "number"],
                ["ntsa_test_booking_reference", "NTSA test booking reference", "text"],
                ["enrollment_date", "Enrollment date", "date"],
                ["status", "Status", "select", true,
                    ["active", "completed", "suspended", "withdrawn"]]
            ],
            columns: [
                "admission_number", "full_name", "phone",
                "licence_category", "pdl_expiry_date", "status"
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
                ["branch_id", "Branch", "relation", false, "dims_school_branches", "branch_name"],
                ["is_head_instructor", "Head instructor", "checkbox"],
                ["instructor_licence_number", "NTSA instructor licence number", "text"],
                ["licence_expiry", "Instructor licence expiry", "date"],
                ["driving_licence_number", "Underlying driving licence number", "text"],
                ["driving_licence_issue_date", "Driving licence issue date", "date"],
                ["driving_licence_categories", "Driving licence categories (comma separated)", "text"],
                ["instructor_test_passed", "Instructor test passed", "checkbox"],
                ["kcse_grade", "KCSE grade", "text"],
                ["computer_studies_certificate", "Computer studies certificate", "checkbox"],
                ["medical_certificate_expiry", "Medical certificate expiry", "date"],
                ["last_refresher_training_date", "Last refresher training date", "date"],
                ["specializations", "Teaching categories (comma separated)", "text"],
                ["status", "Status", "select", true,
                    ["active", "inactive", "suspended"]]
            ],
            columns: [
                "full_name", "branch_id", "instructor_licence_number",
                "licence_expiry", "is_head_instructor", "status"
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
                ["branch_id", "Branch", "relation", false, "dims_school_branches", "branch_name"],
                ["category", "Training category", "select", false, LICENCE_CATEGORIES],
                ["training_categories", "Approved training categories (comma separated)", "text"],
                ["transmission_type", "Transmission type", "select", true, ["manual", "automatic", "motorcycle", "other"]],
                ["dual_control_brakes", "Dual-control brakes fitted", "checkbox"],
                ["dual_control_clutch", "Dual-control clutch fitted (manual vehicles)", "checkbox"],
                ["training_vehicle_signage", "Driving-school signage displayed", "checkbox"],
                ["roadworthy_verified", "Roadworthiness verified", "checkbox"],
                ["vehicle_category_approved", "Vehicle category covered by school licence", "checkbox"],
                ["year", "Year of manufacture", "number"],
                ["registered_owner", "Registered owner", "text"],
                ["school_ownership_verified", "Ownership evidence verified", "checkbox"],
                ["logbook_reference", "Logbook reference", "text"],
                ["insurance_policy_number", "Insurance policy number", "text"],
                ["comprehensive_insurance", "Comprehensive insurance", "checkbox"],
                ["driving_school_endorsement", "Driving-school endorsement", "checkbox"],
                ["insurance_expiry", "Insurance expiry", "date"],
                ["inspection_certificate_number", "Inspection certificate number", "text"],
                ["inspection_date", "Inspection date", "date"],
                ["inspection_expiry", "Inspection expiry", "date"],
                ["last_maintenance_date", "Last maintenance date", "date"],
                ["next_maintenance_due", "Next maintenance due", "date"],
                ["status", "Status", "select", true,
                    ["available", "in_use", "maintenance", "inactive"]]
            ],
            columns: [
                "registration_number", "make", "model",
                "category", "insurance_expiry", "inspection_expiry", "status"
            ]
        },

        lessons: {
            title: "Lessons",
            singular: "Lesson",
            table: "dims_lessons",
            description: "Schedule and track practical and theory lessons.",
            fields: [
                ["student_id", "Student", "relation", true, "dims_students", "full_name"],
                ["instructor_id", "Instructor", "relation", true, "dims_instructors", "full_name"],
                ["vehicle_id", "Vehicle", "relation", false, "dims_vehicles", "registration_number"],
                ["branch_id", "Branch", "relation", false, "dims_school_branches", "branch_name"],
                ["lesson_date", "Lesson date and time", "datetime-local", true],
                ["duration_minutes", "Planned duration in minutes", "number", true],
                ["actual_duration_minutes", "Actual duration in minutes", "number"],
                ["lesson_type", "Lesson type", "select", true,
                    ["practical", "theory", "assessment"]],
                ["curriculum_module_code", "Curriculum module / unit code", "text"],
                ["training_environment", "Training environment", "select", false,
                    ["classroom", "online_theory", "training_yard", "public_road"]],
                ["attendance_status", "Attendance status", "select", true,
                    ["scheduled", "present", "absent", "excused"]],
                ["status", "Lesson status", "select", true,
                    ["scheduled", "in_progress", "completed", "cancelled", "missed"]],
                ["notes", "Lesson notes", "textarea"]
            ],
            columns: [
                "lesson_date", "student_id", "instructor_id",
                "vehicle_id", "lesson_type", "training_environment", "status"
            ]
        },

        courses: {
            title: "Curriculum",
            singular: "Course / module",
            table: "dims_courses",
            description: "Maintain the school's approved curriculum modules and time allocations.",
            fields: [
                ["course_name", "Module / course name", "text", true],
                ["licence_category", "Licence category", "select", false, LICENCE_CATEGORIES],
                ["branch_id", "Branch", "relation", false, "dims_school_branches", "branch_name"],
                ["curriculum_code", "Curriculum code", "text"],
                ["curriculum_version", "Curriculum version", "text"],
                ["module_order", "Module order", "number"],
                ["duration_hours", "Total allocated hours", "number"],
                ["theory_hours", "Theory hours", "number"],
                ["practical_hours", "Practical hours", "number"],
                ["minimum_theory_attendance_percent", "Minimum theory attendance %", "number"],
                ["minimum_practical_attendance_percent", "Minimum practical attendance %", "number"],
                ["fee", "Course fee (KES)", "number"],
                ["status", "Status", "select", true, ["active", "inactive"]],
                ["description", "Description", "textarea"]
            ],
            columns: ["course_name", "licence_category", "curriculum_code", "curriculum_version", "duration_hours", "status"]
        },

        attendance: {
            title: "Attendance register",
            singular: "Attendance record",
            table: "dims_attendance",
            description: "Record individual theory and practical learner attendance.",
            fields: [
                ["student_id", "Student", "relation", true, "dims_students", "full_name"],
                ["branch_id", "Branch", "relation", false, "dims_school_branches", "branch_name"],
                ["lesson_id", "Lesson", "relation", true, "dims_lessons", "lesson_date"],
                ["attendance_date", "Attendance date", "date", true],
                ["lesson_type", "Lesson type", "select", true, ["theory", "practical"]],
                ["training_environment", "Training environment", "select", false, ["classroom", "online_theory", "training_yard", "public_road"]],
                ["attendance_status", "Attendance status", "select", true, ["present", "absent", "excused"]],
                ["duration_minutes", "Attended duration (minutes)", "number", true],
                ["notes", "Notes", "textarea"]
            ],
            columns: ["attendance_date", "student_id", "lesson_type", "training_environment", "attendance_status", "duration_minutes"]
        },

        assessments: {
            title: "Internal assessments",
            singular: "Assessment",
            table: "dims_assessments",
            description: "Record continuous theory tests, module tests, yard tests and road tests.",
            fields: [
                ["student_id", "Student", "relation", true, "dims_students", "full_name"],
                ["branch_id", "Branch", "relation", false, "dims_school_branches", "branch_name"],
                ["course_id", "Curriculum module", "relation", false, "dims_courses", "course_name"],
                ["instructor_id", "Instructor / assessor", "relation", false, "dims_instructors", "full_name"],
                ["assessment_type", "Assessment type", "select", true, ["continuous_theory", "module_final_theory", "yard_practical", "road_practical", "internal_final"]],
                ["curriculum_module_code", "Curriculum module code", "text"],
                ["training_hours_completed", "Training hours completed", "number"],
                ["questions_count", "Questions count", "number"],
                ["correct_answers", "Correct answers", "number"],
                ["score_percent", "Score (%)", "number"],
                ["pass_threshold_percent", "Pass threshold (%)", "number"],
                ["passed", "Assessment passed", "checkbox"],
                ["test_route", "Defined test route", "text"],
                ["assessment_checklist", "Assessment checklist (JSON)", "textarea"],
                ["assessed_at", "Assessment date and time", "datetime-local", true],
                ["examiner_notes", "Assessor notes", "textarea"]
            ],
            columns: ["assessed_at", "student_id", "assessment_type", "score_percent", "passed", "test_route"]
        },

        maintenance: {
            title: "Vehicle maintenance",
            singular: "Maintenance record",
            table: "dims_vehicle_maintenance",
            description: "Keep service, maintenance and supporting-document history for each training vehicle.",
            fields: [
                ["vehicle_id", "Training vehicle", "relation", true, "dims_vehicles", "registration_number"],
                ["service_date", "Service date", "date", true],
                ["maintenance_type", "Maintenance / inspection type", "text", true],
                ["odometer_km", "Odometer (km)", "number"],
                ["service_provider", "Service provider", "text"],
                ["next_service_due", "Next service due", "date"],
                ["document_path", "Evidence document path", "text"],
                ["cost_kes", "Cost (KES)", "number"],
                ["notes", "Notes", "textarea"]
            ],
            columns: ["service_date", "vehicle_id", "maintenance_type", "odometer_km", "next_service_due", "cost_kes"]
        },

        annual_returns: {
            title: "Annual returns",
            singular: "Annual return",
            table: "dims_annual_returns",
            description: "Prepare and track the annual school activity return and NTSA acknowledgement.",
            fields: [
                ["reporting_year", "Reporting year", "number", true],
                ["due_date", "Submission due date", "date", true],
                ["status", "Return status", "select", true, ["draft", "ready", "submitted", "acknowledged", "overdue"]],
                ["report_path", "Report document path", "text"],
                ["learner_count", "Learner count", "number"],
                ["instructor_count", "Instructor count", "number"],
                ["vehicle_count", "Vehicle count", "number"],
                ["internal_examination_count", "Internal examination count", "number"],
                ["submitted_at", "Submitted at", "datetime-local"],
                ["ntsa_reference", "NTSA acknowledgement reference", "text"],
                ["notes", "Notes", "textarea"]
            ],
            columns: ["reporting_year", "due_date", "status", "submitted_at", "ntsa_reference"]
        },

        incidents: {
            title: "Incident register",
            singular: "Incident report",
            table: "dims_incident_reports",
            description: "Record school vehicle incidents and track urgent NTSA notifications.",
            fields: [
                ["branch_id", "Branch", "relation", false, "dims_school_branches", "branch_name"],
                ["vehicle_id", "Vehicle", "relation", false, "dims_vehicles", "registration_number"],
                ["incident_at", "Incident date and time", "datetime-local", true],
                ["incident_type", "Incident type", "select", true, ["fatal", "injury", "damage", "near_miss", "other"]],
                ["description", "Incident description", "textarea", true],
                ["fatalities", "Fatalities", "number"],
                ["injuries", "Injuries", "number"],
                ["reported_to_ntsa_at", "Reported to NTSA at", "datetime-local"],
                ["ntsa_reference", "NTSA report reference", "text"],
                ["report_document_path", "Report document path", "text"],
                ["status", "Status", "select", true, ["open", "reported", "under_review", "closed"]]
            ],
            columns: ["incident_at", "incident_type", "fatalities", "injuries", "reported_to_ntsa_at", "status"]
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
        } else if (currentPage === "compliance") {
            await renderComplianceDashboard();
        } else if (currentPage === "progression") {
            await renderProgression();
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
            ["progression", "✓", "Learner progression", "progression.html"],
            ["students", "♙", "Students", "students.html"],
            ["instructors", "♟", "Instructors", "instructors.html"],
            ["vehicles", "▣", "Fleet", "fleet.html"],
            ["lessons", "◷", "Lessons", "lessons.html"],
            ["courses", "▤", "Curriculum", "courses.html"],
            ["attendance", "✓", "Attendance", "attendance.html"],
            ["assessments", "✎", "Assessments", "assessments.html"],
            ["maintenance", "⚙", "Maintenance", "maintenance.html"],
            ["annual_returns", "▣", "Annual returns", "annual-returns.html"],
            ["incidents", "!", "Incidents", "incidents.html"],
            ["payments", "KSh", "Finance", "finance.html"],
            ["schools", "⌂", "School profile", "schools.html"],
            ["compliance", "✓", "NTSA compliance", "compliance.html"]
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
        if (currentPage === "progression") return "Learner Progression";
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

    const ADDITIONAL_COMPLIANCE_DOCUMENTS = [
        { type: "kra_pin_certificate", label: "KRA PIN Certificate" },
        { type: "director_ceo_identity_evidence", label: "Director / CEO Identity Evidence" },
        { type: "premises_lease_title", label: "Premises Title / Lease / Rental Agreement" },
        { type: "ntsa_branch_driving_school_licence", label: "NTSA Branch Driving School Licence" },
        { type: "instructor_licence", label: "NTSA Instructor Licence" },
        { type: "instructor_underlying_driving_licence", label: "Instructor Driving Licence" },
        { type: "instructor_medical_certificate", label: "Instructor Medical Certificate" },
        { type: "vehicle_logbook", label: "Training Vehicle Logbook" },
        { type: "vehicle_comprehensive_insurance_endorsed", label: "Comprehensive Insurance with Driving-School Endorsement" },
        { type: "vehicle_inspection_certificate", label: "Training Vehicle Inspection Certificate" },
        { type: "learner_medical_certificate", label: "Learner Medical Certificate" },
        { type: "learner_pdl", label: "Learner Provisional Driving Licence" },
        { type: "annual_activity_report", label: "Annual School Activity Report" },
        { type: "fatal_incident_notification", label: "Fatal Vehicle Incident Notification Evidence" }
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

wireAdminActions();
await renderReviewQueue();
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
        data-school="${escapeHTML(item.school_id)}"
        ${item.school_id === currentSchool.id ? "disabled" : ""}>
        ${item.school_id === currentSchool.id ? "Current" : "Open"}
    </button>
    <button
        type="button"
        class="dims-btn dims-btn-light"
        data-dashboard="${escapeHTML(item.school_id)}">
        Dashboard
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

                                        ${[...REQUIRED_SCHOOL_DOCUMENTS, ...ADDITIONAL_COMPLIANCE_DOCUMENTS].map(doc => `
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
        sessionStorage.setItem("dims_school_id", button.dataset.school);
        location.reload();
    });
});

holder.querySelectorAll("[data-dashboard]").forEach(button => {
    button.addEventListener("click", () => {
        sessionStorage.setItem("dims_school_id", button.dataset.dashboard);
        location.href = "index.html";
    });
});

wireAdminActions();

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

await renderReviewQueue();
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
${schoolRoleCanManage() ? "<th>Actions</th>" : ""}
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
${schoolRoleCanManage() ? `
    <td>
        <button type="button" class="dims-btn dims-btn-light"
                data-action="edit-branch" data-id="${escapeHTML(branch.id)}">Edit</button>
        <button type="button" class="dims-btn dims-btn-light"
                data-action="delete-branch" data-id="${escapeHTML(branch.id)}">Delete</button>
    </td>` : ""}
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
                original_filename: file.name,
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
review_notes,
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
${schoolRoleCanManage() ? "<th>Actions</th>" : ""}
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
${doc.review_notes && getDocumentStatus(doc) === "rejected"
    ? `<div style="font-size:12px;margin-top:4px">${escapeHTML(doc.review_notes)}</div>`
    : ""}
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        class="dims-btn dims-btn-light"
                                        data-document="${escapeHTML(doc.id)}">
                                        View document
</button>
</td>
${schoolRoleCanManage() ? `
    <td>
        <button type="button" class="dims-btn dims-btn-light"
                data-action="edit-doc" data-id="${escapeHTML(doc.id)}">Edit</button>
        ${doc.verification_status !== "verified" ? `
        <button type="button" class="dims-btn dims-btn-light"
                data-action="delete-doc" data-id="${escapeHTML(doc.id)}">Delete</button>` : ""}
    </td>` : ""}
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
${schoolRoleCanManage() ? "<th>Actions</th>" : ""}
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
${item.review_notes && item.verification_status === "rejected"
    ? `<div style="font-size:12px;margin-top:4px">${escapeHTML(item.review_notes)}</div>`
    : ""}
</td>
${schoolRoleCanManage() ? `
    <td>
        <button type="button" class="dims-btn dims-btn-light"
                data-action="edit-cat" data-id="${escapeHTML(item.id)}">Edit</button>
        ${item.verification_status !== "verified" ? `
        <button type="button" class="dims-btn dims-btn-light"
                data-action="delete-cat" data-id="${escapeHTML(item.id)}">Remove</button>` : ""}
    </td>` : ""}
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
       SCHOOL ADMIN: EDIT, DELETE AND REVIEW
       ===================================================== */

    const MIGRATION_HINT =
        "If this keeps happening, run dims_schools_admin.sql in the Supabase SQL editor.";

    function humanise(value) {
        const text = String(value ?? "").replace(/_/g, " ").trim();
        return text.charAt(0).toUpperCase() + text.slice(1);
    }

    function dateValue(value) {
        return value ? String(value).slice(0, 10) : "";
    }

    function friendlyError(error) {
        const code = error?.code;

        if (code === "23503") {
            return "This record is still linked to other records (for example documents or categories). Remove or reassign those first.";
        }

        if (code === "42501") {
            return `You do not have permission to do that. ${MIGRATION_HINT}`;
        }

        return error?.message || "Something went wrong.";
    }

    // RLS makes a blocked update/delete return no error and no rows.
    function assertChanged(result, verb) {
        if (result.error) throw result.error;

        if (!result.data || !result.data.length) {
            throw new Error(
                `Nothing was ${verb}. You may not have permission, or the record no longer exists. ${MIGRATION_HINT}`
            );
        }
    }

    async function fetchOne(table, id) {
        let query = db.from(table).select("*").eq("id", id);

        if (currentSchool?.id) {
            query = query.eq("school_id", currentSchool.id);
        }

        const { data, error } = await query.single();

        if (error) throw error;

        return data;
    }

    async function refreshSchoolSections() {
        if (!currentSchool) return;

        await Promise.all([
            loadBranches(),
            loadSchoolDocuments(),
            loadLicenceCategories()
        ]);
    }

    /* ---------- generic modal editor ---------- */

    function editorKeyHandler(event) {
        if (event.key === "Escape") closeEditor();
    }

    function closeEditor() {
        $("#dims-editor-overlay")?.remove();
        document.removeEventListener("keydown", editorKeyHandler);
    }

    // fields: [name, label, type, required, options]
    function openEditor({
        title,
        intro = "",
        fields,
        values = {},
        submitLabel = "Save changes",
        onSave
    }) {
        closeEditor();

        const overlay = document.createElement("div");
        overlay.id = "dims-editor-overlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.style.cssText =
            "position:fixed;inset:0;background:rgba(10,25,47,.55);" +
            "z-index:9999;display:flex;align-items:center;" +
            "justify-content:center;padding:16px;overflow:auto;";

        const controls = fields.map(([name, label, type, required, options]) => {
            const raw = values[name];
            const req = required ? "required" : "";

            if (type === "checkbox") {
                return `
                    <div class="dims-field">
                        <label>
                            <input type="checkbox" name="${name}"
                                   style="width:auto" ${raw ? "checked" : ""}>
                            ${escapeHTML(label)}
                        </label>
                    </div>`;
            }

            let control;

            if (type === "select") {
                control = `
                    <select name="${name}" ${req}>
                        ${(options || []).map(option => `
                            <option value="${escapeHTML(option)}"
                                ${String(raw ?? "") === String(option) ? "selected" : ""}>
                                ${escapeHTML(humanise(option))}
                            </option>`).join("")}
                    </select>`;
            } else if (type === "textarea") {
                control = `<textarea name="${name}" rows="4" ${req}>${escapeHTML(raw ?? "")}</textarea>`;
            } else {
                const value = type === "date" ? dateValue(raw) : (raw ?? "");

                control = `<input name="${name}" type="${type}"
                                  value="${escapeHTML(value)}" ${req}>`;
            }

            return `
                <div class="dims-field ${type === "textarea" ? "full" : ""}">
                    <label>${escapeHTML(label)}${required ? " *" : ""}</label>
                    ${control}
                </div>`;
        }).join("");

        overlay.innerHTML = `
            <div style="background:#fff;color:#0a192f;border-radius:12px;
                        width:100%;max-width:640px;padding:22px;
                        box-shadow:0 20px 60px rgba(0,0,0,.35);">
                <h2 style="margin:0 0 6px">${escapeHTML(title)}</h2>
                ${intro ? `<p style="margin:0 0 14px">${escapeHTML(intro)}</p>` : ""}
                <div id="dims-editor-error" class="dims-message error"
                     style="display:none;margin-bottom:12px"></div>
                <form id="dims-editor-form">
                    <div class="dims-form-grid">${controls}</div>
                    <div class="dims-actions">
                        <button type="button" class="dims-btn dims-btn-light"
                                id="dims-editor-cancel">Cancel</button>
                        <button type="submit" class="dims-btn dims-btn-primary">
                            ${escapeHTML(submitLabel)}
                        </button>
                    </div>
                </form>
            </div>`;

        document.body.appendChild(overlay);
        document.addEventListener("keydown", editorKeyHandler);

        overlay.addEventListener("mousedown", event => {
            if (event.target === overlay) closeEditor();
        });

        $("#dims-editor-cancel", overlay).addEventListener("click", closeEditor);

        $("#dims-editor-form", overlay).addEventListener("submit", async event => {
            event.preventDefault();

            const form = new FormData(event.currentTarget);
            const errorBox = $("#dims-editor-error", overlay);
            const button = event.currentTarget.querySelector('[type="submit"]');
            const data = {};

            fields.forEach(([name, , type]) => {
                if (type === "checkbox") {
                    data[name] = form.get(name) === "on";
                } else {
                    data[name] = String(form.get(name) ?? "").trim() || null;
                }
            });

            errorBox.style.display = "none";
            button.disabled = true;

            try {
                await onSave(data);
                closeEditor();
            } catch (error) {
                console.error("DIMS editor:", error);
                errorBox.textContent = friendlyError(error);
                errorBox.style.display = "block";
                button.disabled = false;
            }
        });

        overlay.querySelector("input:not([type=checkbox]),select,textarea")?.focus();
    }

    /* ---------- branches ---------- */

    async function editBranch(id) {
        try {
            const branch = await fetchOne("dims_school_branches", id);

            openEditor({
                title: "Edit branch",
                values: branch,
                fields: [
                    ["branch_name", "Branch name", "text", true],
                    ["branch_code", "Branch code", "text"],
                    ["county", "County", "text", true],
                    ["town", "Town", "text"],
                    ["physical_address", "Physical address", "text"],
                    ["phone", "Phone", "tel"],
                    ["email", "Email", "email"],
                    ["ntsa_branch_licence_number", "NTSA branch licence number", "text"],
                    ["ntsa_licence_issue_date", "Branch licence issue date", "date"],
                    ["ntsa_licence_expiry_date", "Branch licence expiry date", "date"],
                    ["premises_agreement_expiry", "Premises agreement expiry", "date"],
                    ["classroom_capacity", "Classroom capacity", "number"],
                    ["classroom_area_sqm", "Classroom area (m²)", "number"],
                    ["theory_classrooms_count", "Number of theory classrooms", "number"],
                    ["model_town_boards_count", "Number of model town boards", "number"],
                    ["training_yard_area_acres", "Training yard area (acres)", "number"],
                    ["training_yard_location", "Training / manoeuvring yard location", "text"],
                    ["reception_waiting_area", "Reception / waiting area", "checkbox"],
                    ["administration_office", "Administration office", "checkbox"],
                    ["theory_classroom", "Theory classroom", "checkbox"],
                    ["separate_sanitary_facilities", "Separate sanitary facilities", "checkbox"],
                    ["male_toilets_available", "Men's toilets available", "checkbox"],
                    ["female_toilets_available", "Women's toilets available", "checkbox"],
                    ["model_town_board", "Model town board", "checkbox"],
                    ["approved_model_town_design_confirmed", "Model town board design approved", "checkbox"],
                    ["road_sign_posters_available", "Road-sign posters available", "checkbox"],
                    ["approved_road_sign_design_confirmed", "Road-sign poster design approved", "checkbox"],
                    ["approved_road_sign_materials", "Approved road-sign teaching materials", "checkbox"],
                    ["ict_teaching_equipment", "ICT teaching equipment", "checkbox"],
                    ["training_yard_available", "Training / manoeuvring yard", "checkbox"],
                    ["status", "Status", "select", false,
                        ["active", "pending", "inactive"]],
                    ["is_head_office", "Designate as head office", "checkbox"]
                ],
                onSave: async data => {
                    if (data.is_head_office && !branch.is_head_office) {
                        const { data: others, error } = await db
                            .from("dims_school_branches")
                            .select("id")
                            .eq("school_id", currentSchool.id)
                            .eq("is_head_office", true)
                            .neq("id", id);

                        if (error) throw error;

                        if (others?.length) {
                            throw new Error(
                                "This school already has a head office. Remove its head-office designation first."
                            );
                        }
                    }

                    const result = await db
                        .from("dims_school_branches")
                        .update(data)
                        .eq("id", id)
                        .eq("school_id", currentSchool.id)
                        .select("id");

                    assertChanged(result, "updated");

                    showMessage("Branch updated.");
                    await refreshSchoolSections();
                }
            });
        } catch (error) {
            showMessage(friendlyError(error), "error");
        }
    }

    async function deleteBranch(id) {
        if (!window.confirm("Delete this branch? This cannot be undone.")) return;

        try {
            const result = await db
                .from("dims_school_branches")
                .delete()
                .eq("id", id)
                .eq("school_id", currentSchool.id)
                .select("id");

            assertChanged(result, "deleted");

            showMessage("Branch deleted.");
            await refreshSchoolSections();
        } catch (error) {
            showMessage(friendlyError(error), "error");
        }
    }

    /* ---------- documents ---------- */

    async function editDocument(id) {
        try {
            const doc = await fetchOne("dims_school_documents", id);

            openEditor({
                title: "Edit document details",
                intro: doc.verification_status === "verified"
                    ? "Changing the details of a verified document sends it back for re-verification."
                    : "",
                values: doc,
                fields: [
                    ["document_number", "Document number", "text"],
                    ["issuing_authority", "Issuing authority", "text"],
                    ["issue_date", "Issue date", "date"],
                    ["expiry_date", "Expiry date", "date"]
                ],
                onSave: async data => {
                    if (
                        data.issue_date &&
                        data.expiry_date &&
                        data.expiry_date < data.issue_date
                    ) {
                        throw new Error("Expiry date cannot be earlier than issue date.");
                    }

                    const result = await db
                        .from("dims_school_documents")
                        .update(data)
                        .eq("id", id)
                        .eq("school_id", currentSchool.id)
                        .select("id");

                    assertChanged(result, "updated");

                    showMessage("Document details updated.");
                    await loadSchoolDocuments();
                }
            });
        } catch (error) {
            showMessage(friendlyError(error), "error");
        }
    }

    async function deleteDocument(id) {
        try {
            const doc = await fetchOne("dims_school_documents", id);

            if (doc.verification_status === "verified") {
                showMessage(
                    "Verified documents can only be removed by a reviewer.",
                    "error"
                );
                return;
            }

            if (!window.confirm(`Delete "${doc.file_name}"? This cannot be undone.`)) {
                return;
            }

            const result = await db
                .from("dims_school_documents")
                .delete()
                .eq("id", id)
                .eq("school_id", currentSchool.id)
                .select("id");

            assertChanged(result, "deleted");

            const { error: storageError } = await db.storage
                .from(DIMS_DOCUMENT_BUCKET)
                .remove([doc.storage_path]);

            if (storageError) {
                console.warn("DIMS: file left in storage:", storageError);
            }

            showMessage("Document deleted.");
            await loadSchoolDocuments();
        } catch (error) {
            showMessage(friendlyError(error), "error");
        }
    }

    /* ---------- licence categories ---------- */

    async function editCategory(id) {
        try {
            const item = await fetchOne("dims_school_licence_categories", id);

            openEditor({
                title: `Edit category ${item.category}`,
                intro: item.verification_status === "verified"
                    ? "Changing a verified category sends it back for re-verification."
                    : "To change the category itself, delete it and add it again.",
                values: item,
                fields: [
                    ["licence_reference", "Licence reference", "text"],
                    ["expiry_date", "Expiry date", "date"]
                ],
                onSave: async data => {
                    if (data.expiry_date && isExpired(data.expiry_date)) {
                        throw new Error("The category licence expiry date is in the past.");
                    }

                    const result = await db
                        .from("dims_school_licence_categories")
                        .update(data)
                        .eq("id", id)
                        .eq("school_id", currentSchool.id)
                        .select("id");

                    assertChanged(result, "updated");

                    showMessage("Category updated.");
                    await loadLicenceCategories();
                }
            });
        } catch (error) {
            showMessage(friendlyError(error), "error");
        }
    }

    async function deleteCategory(id) {
        try {
            const item = await fetchOne("dims_school_licence_categories", id);

            if (item.verification_status === "verified") {
                showMessage(
                    "Verified categories can only be removed by a reviewer.",
                    "error"
                );
                return;
            }

            if (!window.confirm(`Remove category ${item.category}?`)) return;

            const result = await db
                .from("dims_school_licence_categories")
                .delete()
                .eq("id", id)
                .eq("school_id", currentSchool.id)
                .select("id");

            assertChanged(result, "deleted");

            showMessage("Category removed.");
            await loadLicenceCategories();
        } catch (error) {
            showMessage(friendlyError(error), "error");
        }
    }

    /* ---------- reviewer verification queue ---------- */

    let reviewerState = null;

    async function isReviewer() {
        if (reviewerState !== null) return reviewerState;

        try {
            const { data, error } = await db.rpc("dims_is_reviewer");

            if (error) {
                console.warn("DIMS reviewer check unavailable:", error.message);
            }

            reviewerState = !error && data === true;
        } catch (error) {
            reviewerState = false;
        }

        return reviewerState;
    }

    async function openStoragePath(path) {
        try {
            const { data, error } = await db.storage
                .from(DIMS_DOCUMENT_BUCKET)
                .createSignedUrl(path, 60);

            if (error) throw error;

            if (!data?.signedUrl) {
                throw new Error("Unable to generate document viewing link.");
            }

            window.open(data.signedUrl, "_blank", "noopener,noreferrer");
        } catch (error) {
            showMessage(friendlyError(error), "error");
        }
    }

    async function renderReviewQueue() {
        if (!(await isReviewer())) return;

        const holder = $("#dims-page-content");
        if (!holder) return;

        let panel = $("#dims-review-panel");

        if (!panel) {
            panel = document.createElement("div");
            panel.id = "dims-review-panel";
            panel.className = "dims-panel";
            holder.prepend(panel);
        }

        panel.innerHTML = `
            <div class="dims-panel-header">
                <h2>Verification queue</h2>
            </div>
            <div class="dims-panel-body" id="dims-review-body">
                Loading pending records...
            </div>`;

        const body = $("#dims-review-body", panel);

        const [docsRes, catsRes] = await Promise.all([
            db.from("dims_school_documents")
                .select("id,school_id,document_type,document_number,issuing_authority,expiry_date,file_name,storage_path,created_at")
                .eq("verification_status", "pending")
                .order("created_at", { ascending: true }),
            db.from("dims_school_licence_categories")
                .select("id,school_id,category,licence_reference,expiry_date,created_at")
                .eq("verification_status", "pending")
                .order("created_at", { ascending: true })
        ]);

        const failure = docsRes.error || catsRes.error;

        if (failure) {
            body.innerHTML = `
                <div class="dims-message show error">
                    ${escapeHTML(friendlyError(failure))}
                </div>`;
            return;
        }

        const docs = docsRes.data || [];
        const cats = catsRes.data || [];

        const schoolIds = [
            ...new Set([...docs, ...cats].map(item => item.school_id))
        ];

        let schoolMap = {};

        if (schoolIds.length) {
            const { data: schools } = await db
                .from("dims_schools")
                .select("id,name,county")
                .in("id", schoolIds);

            schoolMap = Object.fromEntries(
                (schools || []).map(school => [school.id, school])
            );
        }

        const schoolCell = id => {
            const school = schoolMap[id];

            return escapeHTML(
                school
                    ? `${school.name}${school.county ? ` (${school.county})` : ""}`
                    : "Unknown school"
            );
        };

        const actions = (kind, item) => `
            <button type="button" class="dims-btn dims-btn-primary"
                    data-action="review-approve"
                    data-kind="${kind}" data-id="${escapeHTML(item.id)}"
                    ${isExpired(item.expiry_date) ? "disabled title=\"Expired record\"" : ""}>
                Approve
            </button>
            <button type="button" class="dims-btn dims-btn-light"
                    data-action="review-reject"
                    data-kind="${kind}" data-id="${escapeHTML(item.id)}">
                Reject
            </button>`;

        const docsTable = docs.length ? `
            <h3>Documents awaiting verification (${docs.length})</h3>
            <div class="dims-table-wrap">
                <table class="dims-table">
                    <thead><tr>
                        <th>School</th><th>Document</th><th>Number</th>
                        <th>Authority</th><th>Expiry</th><th>File</th><th>Decision</th>
                    </tr></thead>
                    <tbody>
                        ${docs.map(doc => `
                            <tr>
                                <td>${schoolCell(doc.school_id)}</td>
                                <td>${escapeHTML(
                                    REQUIRED_SCHOOL_DOCUMENTS.find(
                                        item => item.type === doc.document_type
                                    )?.label || labelFor(doc.document_type)
                                )}</td>
                                <td>${escapeHTML(doc.document_number || "—")}</td>
                                <td>${escapeHTML(doc.issuing_authority || "—")}</td>
                                <td>${escapeHTML(doc.expiry_date || "—")}${
                                    isExpired(doc.expiry_date) ? " (expired)" : ""}</td>
                                <td>
                                    <button type="button" class="dims-btn dims-btn-light"
                                            data-action="review-view"
                                            data-path="${escapeHTML(doc.storage_path)}">
                                        View
                                    </button>
                                </td>
                                <td>${actions("document", doc)}</td>
                            </tr>`).join("")}
                    </tbody>
                </table>
            </div>` : "";

        const catsTable = cats.length ? `
            <h3 style="margin-top:20px">
                Licence categories awaiting verification (${cats.length})
            </h3>
            <div class="dims-table-wrap">
                <table class="dims-table">
                    <thead><tr>
                        <th>School</th><th>Category</th><th>Licence reference</th>
                        <th>Expiry</th><th>Decision</th>
                    </tr></thead>
                    <tbody>
                        ${cats.map(item => `
                            <tr>
                                <td>${schoolCell(item.school_id)}</td>
                                <td><strong>${escapeHTML(item.category)}</strong></td>
                                <td>${escapeHTML(item.licence_reference || "—")}</td>
                                <td>${escapeHTML(item.expiry_date || "—")}${
                                    isExpired(item.expiry_date) ? " (expired)" : ""}</td>
                                <td>${actions("category", item)}</td>
                            </tr>`).join("")}
                    </tbody>
                </table>
            </div>` : "";

        body.innerHTML = (docsTable || catsTable)
            ? docsTable + catsTable
            : `<div class="dims-empty">Nothing is waiting for verification.</div>`;
    }

    async function reviewItem(kind, id, status, notes = null) {
        try {
            const { error } = await db.rpc("dims_review_item", {
                p_kind: kind,
                p_id: id,
                p_status: status,
                p_notes: notes
            });

            if (error) throw error;

            showMessage(
                status === "verified" ? "Record verified." : "Record rejected."
            );

            await renderReviewQueue();
            await refreshSchoolSections();
        } catch (error) {
            showMessage(friendlyError(error), "error");
        }
    }

    function rejectItem(kind, id) {
        openEditor({
            title: "Reject record",
            intro: "The school will see this reason and can correct and resubmit.",
            submitLabel: "Reject",
            fields: [["notes", "Reason for rejection", "textarea", true]],
            onSave: async data => {
                const { error } = await db.rpc("dims_review_item", {
                    p_kind: kind,
                    p_id: id,
                    p_status: "rejected",
                    p_notes: data.notes
                });

                if (error) throw error;

                showMessage("Record rejected.");
                await renderReviewQueue();
                await refreshSchoolSections();
            }
        });
    }

    /* ---------- click routing for all admin buttons ---------- */

    let adminActionsWired = false;

    function wireAdminActions() {
        if (adminActionsWired) return;

        const holder = $("#dims-page-content");
        if (!holder) return;

        holder.addEventListener("click", event => {
            const button = event.target.closest("[data-action]");
            if (!button || button.disabled) return;

            const { action, id, kind, path } = button.dataset;

            switch (action) {
                case "edit-branch": return editBranch(id);
                case "delete-branch": return deleteBranch(id);
                case "edit-doc": return editDocument(id);
                case "delete-doc": return deleteDocument(id);
                case "edit-cat": return editCategory(id);
                case "delete-cat": return deleteCategory(id);
                case "review-view": return openStoragePath(path);
                case "review-approve": return reviewItem(kind, id, "verified");
                case "review-reject": return rejectItem(kind, id);
            }
        });

        adminActionsWired = true;
    }

    /* =====================================================
       NTSA COMPLIANCE DASHBOARD
       ===================================================== */

    async function renderComplianceDashboard() {
        const holder = $("#dims-page-content");
        if (!holder || !currentSchool) return;

        holder.innerHTML = '<div class="dims-panel"><div class="dims-panel-body">Checking school compliance records…</div></div>';

        const schoolId = currentSchool.id;
        const results = await Promise.all([
            db.from("dims_schools").select("*").eq("id", schoolId).maybeSingle(),
            db.from("dims_school_branches").select("*").eq("school_id", schoolId).order("branch_name"),
            db.from("dims_instructors").select("id,branch_id,is_head_instructor,instructor_licence_number,licence_expiry,driving_licence_number,driving_licence_categories,instructor_test_passed,kcse_grade,computer_studies_certificate,medical_certificate_expiry,status").eq("school_id", schoolId),
            db.from("dims_vehicles").select("id,branch_id,registration_number,insurance_expiry,inspection_expiry,comprehensive_insurance,driving_school_endorsement,school_ownership_verified,transmission_type,dual_control_brakes,dual_control_clutch,training_vehicle_signage,roadworthy_verified,vehicle_category_approved,status").eq("school_id", schoolId),
            db.from("dims_students").select("id,status,pdl_number,pdl_expiry_date,medical_certificate_reference,medical_certificate_expiry").eq("school_id", schoolId),
            db.from("dims_attendance").select("id,lesson_type,attendance_status,duration_minutes").eq("school_id", schoolId),
            db.from("dims_assessments").select("id,assessment_type,passed,score_percent").eq("school_id", schoolId),
            db.from("dims_annual_returns").select("id,reporting_year,status,due_date,submitted_at,ntsa_reference").eq("school_id", schoolId).order("reporting_year", { ascending: false }).limit(3),
            db.from("dims_incident_reports").select("id,incident_at,fatalities,reported_to_ntsa_at,status").eq("school_id", schoolId),
            db.from("dims_school_documents").select("id,branch_id,document_type,verification_status,expiry_date").eq("school_id", schoolId).in("document_type", ["ntsa_driving_school_licence", "ntsa_branch_driving_school_licence"]),
            db.from("dims_compliance_alerts").select("alert_type,record_id,title,detail,due_at,alert_status,action_path,source_table").eq("school_id", schoolId).order("due_at", { ascending: true })
        ]);

        const failure = results.find(function (r) { return r.error; });
        if (failure) {
            holder.innerHTML = '<div class="dims-message show error">' + escapeHTML(failure.error.message || "Unable to load compliance records.") + '</div>';
            return;
        }

        const school = results[0].data || {};
        const branches = results[1].data || [];
        const instructors = results[2].data || [];
        const vehicles = results[3].data || [];
        const students = results[4].data || [];
        const attendance = results[5].data || [];
        const assessments = results[6].data || [];
        const returns = results[7].data || [];
        const incidents = results[8].data || [];
        const licenceDocs = results[9].data || [];
        const complianceAlerts = results[10].data || [];
        const today = new Date().toISOString().slice(0, 10);

        function isCurrent(date) {
            return !!date && String(date).slice(0, 10) >= today;
        }
        function card(label, value, note, state) {
            const cls = state === "danger" ? "danger" : state === "warning" ? "warning" : "";
            return '<div class="dims-stat"><div class="dims-stat-label">' + escapeHTML(label) +
                '</div><div class="dims-stat-value">' + escapeHTML(value) +
                '</div><div class="dims-stat-note ' + cls + '">' + escapeHTML(note) + '</div></div>';
        }
        function statusLine(label, ok, note) {
            return '<div class="dims-compliance-row"><span>' + escapeHTML(label) +
                '</span><strong class="' + (ok ? "dims-compliance-ok" : "dims-compliance-missing") + '">' +
                (ok ? "Recorded" : "Action required") + '</strong><small>' + escapeHTML(note) + '</small></div>';
        }

        const schoolLicenceDocVerified = licenceDocs.some(function (doc) {
            return !doc.branch_id && doc.document_type === "ntsa_driving_school_licence" &&
                doc.verification_status === "verified" && (!doc.expiry_date || isCurrent(doc.expiry_date));
        });
        const schoolLicenceOk = !!school.ntsa_school_licence_number &&
            isCurrent(school.ntsa_licence_expiry_date) && schoolLicenceDocVerified;
        const branchLicensed = branches.filter(function (b) {
            return !!b.ntsa_branch_licence_number && isCurrent(b.ntsa_licence_expiry_date) &&
                licenceDocs.some(function (doc) {
                    return doc.branch_id === b.id && doc.document_type === "ntsa_branch_driving_school_licence" &&
                        doc.verification_status === "verified" && (!doc.expiry_date || isCurrent(doc.expiry_date));
                });
        }).length;
        const activeInstructors = instructors.filter(function (i) { return i.status === "active"; });
        const licensedInstructors = activeInstructors.filter(function (i) {
            return !!i.instructor_licence_number && isCurrent(i.licence_expiry);
        }).length;
        const headInstructor = activeInstructors.find(function (i) { return i.is_head_instructor; });
        const gradeOrder = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "E"];
        const headGradeIndex = headInstructor ? gradeOrder.indexOf(String(headInstructor.kcse_grade || "").trim().toUpperCase()) : -1;
        const headInstructorQualified = !!headInstructor && !!headInstructor.instructor_licence_number &&
            isCurrent(headInstructor.licence_expiry) && headGradeIndex >= 0 && headGradeIndex <= 10 &&
            !!headInstructor.computer_studies_certificate;
        const additionalInstructorQualified = activeInstructors.some(function (i) {
            return !i.is_head_instructor && !!i.instructor_licence_number && isCurrent(i.licence_expiry);
        });
        const validVehicles = vehicles.filter(function (v) {
            const dualControlsOk = v.transmission_type === "motorcycle" ||
                (["manual", "automatic"].includes(v.transmission_type) &&
                 v.dual_control_brakes && (v.transmission_type !== "manual" || v.dual_control_clutch));
            return v.status !== "inactive" && v.comprehensive_insurance &&
                v.driving_school_endorsement && isCurrent(v.insurance_expiry) &&
                isCurrent(v.inspection_expiry) && v.vehicle_category_approved &&
                v.training_vehicle_signage && v.roadworthy_verified && dualControlsOk;
        }).length;
        const ownershipEvidence = vehicles.filter(function (v) { return v.school_ownership_verified; }).length;
        const activeStudents = students.filter(function (s) { return s.status === "active"; });
        const learnersWithPdl = activeStudents.filter(function (s) {
            return !!s.pdl_number && isCurrent(s.pdl_expiry_date);
        }).length;
        const learnersWithMedical = activeStudents.filter(function (s) {
            return !!s.medical_certificate_reference && isCurrent(s.medical_certificate_expiry);
        }).length;
        const overdueFatal = incidents.filter(function (i) {
            return Number(i.fatalities || 0) > 0 && !i.reported_to_ntsa_at &&
                (Date.now() - new Date(i.incident_at).getTime()) > 24 * 60 * 60 * 1000;
        }).length;
        const latestReturn = returns[0];
        const lastYear = new Date().getFullYear();
        const returnRecord = returns.find(function (r) { return Number(r.reporting_year) === lastYear; });
        const returnDueDate = returnRecord ? returnRecord.due_date : (lastYear + 1) + "-01-31";
        const returnReady = !!returnRecord && ["submitted", "acknowledged"].includes(returnRecord.status);

        const branchRows = branches.length ? branches.map(function (b) {
            const branchStaff = activeInstructors.filter(function (i) {
                return i.branch_id === b.id && !!i.instructor_licence_number && isCurrent(i.licence_expiry);
            });
            const branchVehicles = vehicles.filter(function (v) { return v.branch_id === b.id && v.status !== "inactive"; });
            const licenceOk = !!b.ntsa_branch_licence_number && isCurrent(b.ntsa_licence_expiry_date) &&
                licenceDocs.some(function (doc) {
                    return doc.branch_id === b.id && doc.document_type === "ntsa_branch_driving_school_licence" &&
                        doc.verification_status === "verified" && (!doc.expiry_date || isCurrent(doc.expiry_date));
                });
            return '<tr><td>' + escapeHTML(b.branch_name) + '</td><td>' +
                (licenceOk ? '<span class="dims-status">Valid licence recorded</span>' : '<span class="dims-status warning">Licence evidence missing/expired</span>') +
                '</td><td>' + branchStaff.length + (branchStaff.length < 2 ? ' <span class="dims-status warning">Below reported 2</span>' : '') +
                '</td><td>' + branchVehicles.length + (branchVehicles.length < 2 ? ' <span class="dims-status warning">Below reported 2</span>' : '') + '</td></tr>';
        }).join("") : '<tr><td colspan="4">No branches registered yet.</td></tr>';

        const alertPriority = { overdue: 0, due_soon: 1, reported_late: 2, review_due: 3, open: 4, completed: 5 };
        const alertRows = complianceAlerts.slice().sort(function (a, b) {
            return (alertPriority[a.alert_status] ?? 9) - (alertPriority[b.alert_status] ?? 9);
        }).map(function (alert) {
            const stateLabel = { overdue: "Overdue", due_soon: "Due soon", reported_late: "Reported late", review_due: "Retention review", open: "Open", completed: "Completed" }[alert.alert_status] || alert.alert_status;
            const stateClass = ["overdue", "reported_late"].includes(alert.alert_status) ? "warning" : "";
            const dueText = alert.due_at ? new Date(alert.due_at).toLocaleString("en-KE", {
                dateStyle: "medium", ...(alert.alert_type === "fatal_incident" ? {timeStyle:"short"} : {}),
                timeZone: "Africa/Nairobi"
            }) : "—";
            return '<tr><td><strong>' + escapeHTML(alert.title) + '</strong><br><small>' +
                escapeHTML(alert.detail) + '</small></td><td>' + escapeHTML(dueText) +
                '</td><td><span class="dims-status ' + stateClass + '">' + escapeHTML(stateLabel) +
                '</span></td><td><a class="dims-btn dims-btn-light" href="' + escapeHTML(alert.action_path) +
                '">Open record</a></td></tr>';
        }).join("");
        const alertPanel = '<div class="dims-panel"><div class="dims-panel-header"><h2>Statutory deadlines and record-retention alerts</h2></div>' +
            '<div class="dims-message show warning">Fatal incidents must be notified to NTSA within 24 hours. The two-year period is a minimum retention period: DIMS flags records for review and never deletes them automatically.</div>' +
            '<div class="dims-table-wrap"><table class="dims-table"><thead><tr><th>Action</th><th>Deadline / retention date</th><th>Status</th><th></th></tr></thead><tbody>' +
            (alertRows || '<tr><td colspan="4">No open statutory deadlines or retention reviews.</td></tr>') +
            '</tbody></table></div></div>';

        holder.innerHTML =
            '<div class="dims-welcome"><div><h2>NTSA compliance overview</h2><p>Track licences, premises, instructors, vehicles, learner eligibility and statutory records for ' +
            escapeHTML(school.name || currentSchool.name) + '.</p></div><a class="dims-btn dims-btn-light" href="schools.html">Update school profile</a></div>' +
            '<div class="dims-message show warning">This is a DIMS readiness dashboard, not an NTSA certification or live NTSA status check. The 2020 Rules and late-2026 portal enforcement are subject to ongoing court proceedings; a reported 18 December 2026 order directed portal restoration pending a further hearing. Confirm current court orders and NTSA circulars before treating disputed new conditions as final.</div>' +
            '<div class="dims-grid">' +
            card("School licence", schoolLicenceOk ? "Recorded / current" : "Missing or expired", school.ntsa_licence_expiry_date ? "Expiry: " + school.ntsa_licence_expiry_date : "Add the NTSA licence number and expiry date.", schoolLicenceOk ? "" : "danger") +
            card("Branch licences", branchLicensed + " / " + branches.length, "Each operating branch should have its own licence evidence.", branchLicensed === branches.length && branches.length ? "" : "warning") +
            card("Licensed instructors", licensedInstructors + " / " + activeInstructors.length, "Active instructors with recorded, current NTSA instructor licences.", licensedInstructors === activeInstructors.length && activeInstructors.length ? "" : "warning") +
            card("Compliant training vehicles", validVehicles + " / " + vehicles.length, "Comprehensive insurance, driving-school endorsement and current inspection.", validVehicles === vehicles.length && vehicles.length ? "" : "warning") +
            card("Learners with valid PDL", learnersWithPdl + " / " + activeStudents.length, "Check before practical public-road instruction.", learnersWithPdl === activeStudents.length && activeStudents.length ? "" : "warning") +
            card("Learner medical evidence on file", learnersWithMedical + " / " + activeStudents.length, "Medical certificate is required with the driving-test application; not an enrolment gate by itself.", "") +
            card("Attendance records", attendance.length, "Theory and practical registers recorded.", attendance.length ? "" : "warning") +
            card("Internal assessments", assessments.length, "Theory, yard, road and internal final assessment records.", assessments.length ? "" : "warning") +
            '</div>' +
            alertPanel +
            '<div class="dims-panel"><div class="dims-panel-header"><h2>School and premises evidence</h2></div><div class="dims-panel-body">' +
            statusLine("Registered legal entity", !!school.legal_entity_type && !!school.registration_number, "Record legal entity type and registration number.") +
            statusLine("Limited-company status (late-2026 NTSA check)", school.legal_entity_type === "limited_company", "Recent NTSA enforcement reporting describes limited-company registration; confirm the applicable notice and transition arrangements.") +
            statusLine("KRA PIN", !!school.kra_pin, "Record the driving school's KRA PIN.") +
            statusLine("School NTSA licence", schoolLicenceOk, "Licence number and unexpired date are required for readiness.") +
            statusLine("Premises and facility checklist", branches.length > 0 && branches.every(function (b) {
                return b.reception_waiting_area && b.administration_office && b.theory_classroom &&
                    Number(b.classroom_capacity) >= 4 && Number(b.classroom_area_sqm) >= 4 &&
                    b.male_toilets_available && b.female_toilets_available &&
                    Number(b.theory_classrooms_count) >= 1 &&
                    Number(b.model_town_boards_count) >= Number(b.theory_classrooms_count) &&
                    b.road_sign_posters_available && b.approved_model_town_design_confirmed &&
                    b.approved_road_sign_design_confirmed && b.ict_teaching_equipment &&
                    b.training_yard_available && !!b.training_yard_location;
            }), "Rule 7 checklist: reception, administration office, at least four classroom seats with one square metre per student, separate men's/women's toilets, one approved model town board per classroom, approved road-sign posters, ICT resources and a training yard.") +
            '</div></div>' +
            '<div class="dims-panel"><div class="dims-panel-header"><h2>Branch readiness</h2></div><div class="dims-table-wrap"><table class="dims-table"><thead><tr><th>Branch</th><th>Licence</th><th>NTSA-licensed instructors</th><th>Training vehicles</th></tr></thead><tbody>' +
            branchRows + '</tbody></table></div><div class="dims-panel-body"><p>Late-2026 reporting describes two licensed instructors per branch and some reports also mention two training vehicles. DIMS flags counts below two for review; confirm the exact current NTSA circular and any exceptions before treating these as binding thresholds.</p></div></div>' +
            '<div class="dims-panel"><div class="dims-panel-header"><h2>Fleet and statutory reporting</h2></div><div class="dims-panel-body">' +
            statusLine("Vehicle ownership evidence", ownershipEvidence === vehicles.length && vehicles.length > 0, ownershipEvidence + " of " + vehicles.length + " vehicles have ownership evidence marked. Late-2026 reporting describes company-name logbooks; confirm the applicable NTSA notice and any accepted leasing exceptions.") +
            statusLine("Annual return for " + lastYear, returnReady, "Due by " + returnDueDate + " for the immediately preceding calendar year. " + (returnRecord ? "Status: " + returnRecord.status + (returnRecord.ntsa_reference ? " · Ref: " + returnRecord.ntsa_reference : "") : "Create the " + lastYear + " return record and prepare the report.") ) +
            statusLine("Fatal incident notifications", overdueFatal === 0, overdueFatal + " fatal incident(s) appear unreported beyond 24 hours.") +
            '</div></div>' +
            '<div class="dims-panel"><div class="dims-panel-header"><h2>Training and learner progression</h2></div><div class="dims-panel-body">' +
            statusLine("Theory attendance register", attendance.some(function (a) { return a.lesson_type === "theory"; }), "Maintain individual attendance and compute the prescribed threshold from session records.") +
            statusLine("Practical attendance register", attendance.some(function (a) { return a.lesson_type === "practical"; }), "Practical attendance must be tracked separately.") +
            statusLine("Internal tests", assessments.length > 0, "Keep theory scores, yard/on-road checklists and defined test routes.") +
            statusLine("Head instructor qualifications", headInstructorQualified, "2020 Rule 8: valid instructor licence, KCSE D− or equivalent, and computer-studies certificate.") +
            statusLine("Additional licensed instructor", additionalInstructorQualified, "2020 Rule 8 baseline: at least one instructor in addition to the head instructor.") +
            statusLine("Learner medical certificate for test application", learnersWithMedical > 0, "Rule 30(4) requires the medical certificate with the driving-test application; do not block initial enrolment solely for missing medical evidence.") +
            statusLine("Learner PDL before public-road practical", learnersWithPdl === activeStudents.length && activeStudents.length > 0, "Database blocks public-road practical lessons without a valid recorded PDL and four hours of completed, attended yard training.") +
            '</div></div>';

        if (schoolRoleCanManage()) {
            const editSchoolButton = document.createElement("button");
            editSchoolButton.type = "button";
            editSchoolButton.className = "dims-btn dims-btn-primary";
            editSchoolButton.textContent = "Edit school registration and licence details";
            editSchoolButton.style.marginTop = "14px";
            const welcome = holder.querySelector(".dims-welcome");
            if (welcome) welcome.appendChild(editSchoolButton);
            editSchoolButton.addEventListener("click", function () {
                openEditor({
                    title: "School NTSA registration and licence",
                    intro: "Enter the details exactly as shown on the school's official documents. Upload supporting evidence under School Profile.",
                    values: school,
                    fields: [
                        ["legal_entity_type", "Legal entity type", "select", false, ["limited_company", "registered_business", "partnership", "other"]],
                        ["registration_number", "Business registration number", "text"],
                        ["kra_pin", "Driving school's KRA PIN", "text"],
                        ["ntsa_school_licence_number", "NTSA school licence number", "text"],
                        ["ntsa_school_licence_category", "NTSA licence category", "select", false, ["A", "B", "C"]],
                        ["ntsa_licence_issue_date", "Licence issue date", "date"],
                        ["ntsa_licence_expiry_date", "Licence expiry date", "date"],
                        ["school_manager_name", "School manager / head instructor", "text"],
                        ["ntsa_registration_phone", "NTSA registration contact phone", "tel"],
                        ["ntsa_registration_phone_confirmed", "Registration phone confirmed not linked to an active TIMS account", "checkbox"],
                        ["regular_working_hours", "Regular working hours", "text"]
                    ],
                    onSave: async data => {
                        if (data.ntsa_licence_issue_date && data.ntsa_licence_expiry_date &&
                            data.ntsa_licence_expiry_date < data.ntsa_licence_issue_date) {
                            throw new Error("School licence expiry cannot be earlier than issue date.");
                        }
                        const result = await db.from("dims_schools").update(data)
                            .eq("id", schoolId).select("id");
                        assertChanged(result, "updated");
                        showMessage("School NTSA compliance details saved.");
                        await renderComplianceDashboard();
                    }
                });
            });
        }
    }

    /* =====================================================
       LEARNER PROGRESSION AND TEST READINESS
       ===================================================== */

    async function renderProgression() {
        const holder = $("#dims-page-content");
        holder.innerHTML = `
            <div class="dims-welcome">
                <div>
                    <h2>NTSA learner progression</h2>
                    <p>Track curriculum completion, attendance, PDL, assessments and test-application evidence.</p>
                </div>
                <a class="dims-btn dims-btn-primary" href="students.html">Update learner records</a>
            </div>
            <div class="dims-message show warning">
                Readiness is an internal school checklist, not an NTSA decision or live NTSA portal confirmation. Confirm the current applicable NTSA requirements before submitting a test application.
            </div>
            <div class="dims-panel">
                <div class="dims-panel-header"><h2>Learner readiness register</h2>
                    <button id="dims-progression-refresh" type="button" class="dims-btn dims-btn-light">Refresh</button>
                </div>
                <div class="dims-panel-body" id="dims-progression-list">Loading learner progress…</div>
            </div>`;

        const load = async () => {
            const target = $("#dims-progression-list");
            target.textContent = "Loading learner progress…";
            const { data, error } = await db
                .from("dims_student_progress")
                .select("*")
                .eq("school_id", currentSchool.id)
                .order("full_name", { ascending: true });

            if (error) {
                target.innerHTML = `<div class="dims-message show error">${escapeHTML(error.message)}</div>`;
                return;
            }

            const rows = data || [];
            const ready = rows.filter(row => row.internal_ntsa_test_ready).length;
            const pdlReady = rows.filter(row => row.pdl_application_training_ready).length;
            const stat = document.createElement("div");
            stat.className = "dims-grid";
            stat.innerHTML = [
                ["Learners", rows.length, "Active school learner records"],
                ["PDL training prerequisites", pdlReady, "First four units and four-hour yard training"],
                ["Internal test-ready", ready, "All configured evidence checks passed"]
            ].map(item => `<div class="dims-stat"><div class="dims-stat-label">${item[0]}</div><div class="dims-stat-value">${item[1]}</div><div class="dims-stat-note">${item[2]}</div></div>`).join("");

            if (!rows.length) {
                target.innerHTML = '<div class="dims-empty">No learner records are available yet. Register learners, add curriculum modules, record lessons and attendance, then refresh this page.</div>';
                target.prepend(stat);
                return;
            }

            const table = document.createElement("div");
            table.className = "dims-table-wrap";
            table.innerHTML = `
                <table class="dims-table">
                    <thead><tr>
                        <th>Learner</th><th>Category</th><th>Overall attendance</th><th>Theory attendance</th>
                        <th>Practical attendance</th><th>First 4 units</th><th>Yard hours</th>
                        <th>Internal score</th><th>PDL / Medical</th><th>Test readiness</th><th>Outstanding items</th>
                    </tr></thead>
                    <tbody>${rows.map(row => {
                        const gaps = Array.isArray(row.ntsa_test_readiness_gaps) ? row.ntsa_test_readiness_gaps : [];
                        const readyBadge = row.internal_ntsa_test_ready
                            ? '<span class="dims-status">Ready for school review</span>'
                            : '<span class="dims-status warning">Not yet ready</span>';
                        return `<tr>
                            <td><strong>${escapeHTML(row.full_name)}</strong><br><small>${escapeHTML(row.admission_number || "")}</small></td>
                            <td>${escapeHTML(row.licence_category || "—")}</td>
                            <td>${Number(row.overall_attendance_percent || 0).toFixed(1)}%</td>
                            <td>${Number(row.theory_attendance_percent || 0).toFixed(1)}% <small>(${row.theory_present}/${row.theory_sessions})</small></td>
                            <td>${Number(row.practical_attendance_percent || 0).toFixed(1)}% <small>(${row.practical_present}/${row.practical_sessions})</small></td>
                            <td>${row.first_four_modules_completed}/4</td>
                            <td>${(Number(row.completed_yard_minutes || 0)/60).toFixed(1)} / 4</td>
                            <td>${row.aggregate_internal_score_percent == null ? "—" : Number(row.aggregate_internal_score_percent).toFixed(1) + "%"}</td>
                            <td>${row.pdl_valid ? "PDL valid" : "PDL missing/expired"}<br>${row.medical_certificate_valid ? "Medical valid" : "Medical missing/expired"}</td>
                            <td>${readyBadge}</td>
                            <td>${gaps.length ? gaps.map(gap => escapeHTML(gap)).join("<br>") : "No outstanding items"}</td>
                        </tr>`;
                    }).join("")}</tbody>
                </table>`;
            target.replaceChildren(stat, table);
        };

        $("#dims-progression-refresh")?.addEventListener("click", load);
        await load();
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
                    <a href="lessons.html">View all lessons</a>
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
        const defaultValues = {
            minimum_theory_attendance_percent: "90",
            minimum_practical_attendance_percent: "100",
            learner_count: "0",
            instructor_count: "0",
            vehicle_count: "0",
            internal_examination_count: "0",
            fatalities: "0",
            injuries: "0"
        };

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

            if (type === "checkbox") {
                html.push(`
                    <div class="dims-field">
                        <label>
                            <input type="checkbox" name="${escapeHTML(name)}" style="width:auto">
                            ${escapeHTML(label)}
                        </label>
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
                        value="${escapeHTML(defaultValues[name] ?? "")}"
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

            if (type === "checkbox") {
                record[name] = !!formElement.querySelector('[name="' + name + '"]')?.checked;
                continue;
            }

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

            if (["specializations", "driving_licence_categories", "training_categories"].includes(name)) {
                value = value
                    ? value.split(",")
                        .map(item => item.trim())
                        .filter(Boolean)
                    : [];
            }

            if (name === "assessment_checklist") {
                try {
                    value = value ? JSON.parse(value) : {};
                } catch (parseError) {
                    showMessage("Assessment checklist must be valid JSON.", "error");
                    return;
                }
            }

            record[name] = value;
        }

        if (config.table === "dims_attendance") record.recorded_by = currentUser.id;
        if (["dims_assessments", "dims_vehicle_maintenance", "dims_annual_returns", "dims_incident_reports"].includes(config.table)) {
            record.created_by = currentUser.id;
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
