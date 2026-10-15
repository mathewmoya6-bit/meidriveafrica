// ============================================
// MEI DRIVE AFRICA - API wrapper (window.MEIDrive)
// ============================================
// Load order on every page:
//   1) <script src="js/supabase.min.js"></script>   <- the Supabase library (self-hosted)
//   2) <script src="js/supabase.js"></script>        <- this file
//
// If the library is missing, this file tries to load it by itself
// (same folder first, then the CDN) and then defines window.MEIDrive.
// Pages can wait for it with:  window.MEIDriveReady.then(...)
// ============================================

(function () {
    'use strict';

    if (window.MEIDrive) return; // already initialised

    // ---------- configuration ----------
    var SUPABASE_URL = 'https://qpqkmmkrzxlhcpccefjn.supabase.co';
    var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcWttbWtyenhsaGNwY2NlZmpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1MjU0NzIsImV4cCI6MjA5NTEwMTQ3Mn0.Vw1hexN3NKoF_y9VFBFs_NUhJgFNNMwuyzDjImUcM6s';
    var API_BASE_URL = 'https://meidriveafrica-e0po.onrender.com';
    var PAYBILL_NUMBER = '4095377';

    var COURSE_IMAGE_BUCKET = 'course-images';
    var QUIZ_IMAGE_BUCKET = 'quiz-images';
    var QUIZ_IMAGE_FOLDER = 'questions';
    var MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
    var ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

    var CDN_LIBRARY = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.0/dist/umd/supabase.min.js';
    var scriptBase = document.currentScript && document.currentScript.src
        ? document.currentScript.src.replace(/[^\/]*$/, '')
        : '';

    // Set once the library is available. (Local name only: it does NOT shadow window.supabase.)
    var supabase = null;

    // ---------- fallback data ----------
    var PREDEFINED_COURSES = [
        { id: 1, name: '🚗 LEARNER HUB', short_name: 'LEARNER HUB', description: 'Complete driver training for new drivers covering fundamental rules, vehicle controls, observation, speed management, parking, and NTSA exam preparation.', price: 2999, duration: '8 weeks', icon: 'fa-car', lessons_count: 21, color: '#F39C12' },
        { id: 2, name: '🚌 PSV PROFESSIONAL', short_name: 'PSV PROFESSIONAL', description: 'Public Service Vehicle certification with passenger management, customer care, safety protocols, NTSA compliance, and conductor professionalism.', price: 3999, duration: '8 weeks', icon: 'fa-bus', lessons_count: 16, color: '#9B59B6' },
        { id: 3, name: '⚡ EV DRIVER & RIDER', short_name: 'EV DRIVER', description: 'Electric vehicle operations, charging safety, battery management, regenerative braking, and eco-driving techniques for EVs.', price: 1999, duration: '5 weeks', icon: 'fa-car-battery', lessons_count: 10, color: '#3498DB' },
        { id: 4, name: '🔄 DRIVER REFRESHER', short_name: 'REFRESHER', description: 'Advanced defensive driving, skill enhancement, hazard perception, professional driver excellence, and breaking bad habits.', price: 1499, duration: '4 weeks', icon: 'fa-sync-alt', lessons_count: 8, color: '#2ECC71' },
        { id: 5, name: '🏍️ BODA BODA SAFETY', short_name: 'BODA SAFETY', description: 'Professional motorcycle rider training with PPE, defensive riding, passenger safety, road etiquette, and accident prevention.', price: 2499, duration: '6 weeks', icon: 'fa-motorcycle', lessons_count: 26, color: '#E67E22' },
        { id: 6, name: '🏫 SCHOOL BUS/VAN', short_name: 'SCHOOL BUS', description: 'Specialized training for school transport drivers focusing on child safety, boarding/alighting procedures, and emergency response.', price: 2999, duration: '7 weeks', icon: 'fa-school', lessons_count: 7, color: '#1ABC9C' },
        { id: 7, name: '🛡️ DEFENSIVE DRIVER', short_name: 'DEFENSIVE', description: 'Master defensive driving techniques including hazard perception, risk management, space cushion driving, and collision avoidance.', price: 2499, duration: '6 weeks', icon: 'fa-shield-alt', lessons_count: 30, color: '#E74C3C' },
        { id: 8, name: '📚 QUIZ BANK', short_name: 'QUIZ BANK', description: '1000+ NTSA-style exam questions covering road signs, highway code, defensive driving, traffic rules, and professional conduct.', price: 999, duration: 'Self-paced', icon: 'fa-question-circle', lessons_count: 15, color: '#00ff88' }
    ];

    var PREDEFINED_QUIZ = [
        { id: 1, category: 'Road Signs', question: 'What does a STOP sign mean?', option_a: 'Slow down only', option_b: 'Continue carefully', option_c: 'Come to a complete stop', option_d: 'Overtake carefully', correct_option: 2, explanation: 'A STOP sign requires you to come to a complete stop, look both ways, and proceed only when safe.' },
        { id: 2, category: 'Road Signs', question: 'A triangular road sign normally indicates:', option_a: 'Direction', option_b: 'Warning', option_c: 'Parking', option_d: 'Speed limit', correct_option: 1, explanation: 'Triangular signs are warning signs that alert drivers to potential hazards ahead.' },
        { id: 3, category: 'Highway Code', question: 'Why is the Highway Code important?', option_a: 'For entertainment', option_b: 'To improve road safety', option_c: 'To increase speed', option_d: 'To reduce fuel only', correct_option: 1, explanation: 'The Highway Code establishes rules and guidelines that promote safety for all road users.' },
        { id: 4, category: 'Defensive Driving', question: 'Defensive driving means:', option_a: 'Aggressive driving', option_b: 'Anticipating and avoiding danger', option_c: 'Driving fast', option_d: 'Ignoring traffic rules', correct_option: 1, explanation: 'Defensive driving involves anticipating potential hazards and taking proactive measures.' },
        { id: 5, category: 'Traffic Rules', question: 'Driving under the influence of alcohol is:', option_a: 'Safe at low speed', option_b: 'Acceptable at night', option_c: 'Dangerous and illegal', option_d: 'Recommended', correct_option: 2, explanation: 'Drunk driving impairs judgment, reaction time, and is strictly prohibited by law.' },
        { id: 6, category: 'Emergency', question: 'If your brakes fail you should:', option_a: 'Panic', option_b: 'Stay calm and slow down safely', option_c: 'Jump out immediately', option_d: 'Close your eyes', correct_option: 1, explanation: 'Stay calm, pump brakes, use engine braking, and apply parking brake gradually.' },
        { id: 7, category: 'Motorcycle', question: 'A motorcycle passenger should:', option_a: 'Sit carelessly', option_b: 'Wear a helmet', option_c: 'Distract the rider', option_d: 'Stand while riding', correct_option: 1, explanation: 'All passengers must wear approved helmets for their safety.' },
        { id: 8, category: 'PSV', question: 'A PSV driver should:', option_a: 'Abuse passengers', option_b: 'Respect passengers', option_c: 'Ignore traffic rules', option_d: 'Overspeed', correct_option: 1, explanation: 'Professional PSV drivers must treat passengers with respect and courtesy.' }
    ];

    // ============================================
    // AUTHENTICATION
    // ============================================
    async function signUp(email, password, fullName) {
        try {
            if (!email || !email.includes('@') || !email.includes('.')) {
                return { success: false, error: 'Please enter a valid email address' };
            }
            if (!password || password.length < 6) {
                return { success: false, error: 'Password must be at least 6 characters long' };
            }

            var cleanEmail = email.trim().toLowerCase();
            var cleanPassword = password.trim();
            var cleanFullName = fullName ? fullName.trim() : cleanEmail.split('@')[0];

            var res = await supabase.auth.signUp({
                email: cleanEmail,
                password: cleanPassword,
                options: { data: { full_name: cleanFullName } }
            });

            if (res.error) {
                var msg = res.error.message || '';
                if (msg.includes('already registered')) {
                    return { success: false, error: 'This email is already registered. Please login instead.' };
                }
                if (msg.includes('weak password')) {
                    return { success: false, error: 'Password is too weak. Please use a stronger password (at least 6 characters).' };
                }
                return { success: false, error: msg || 'Signup failed. Please try again.' };
            }
            if (!res.data || !res.data.user) {
                return { success: false, error: 'Signup failed. Please try again.' };
            }

            // Create profile row (non-fatal if it fails or a DB trigger already made it)
            try {
                var profileRes = await supabase.from('user_profiles').insert({
                    id: res.data.user.id,
                    full_name: cleanFullName,
                    is_admin: false,
                    created_at: new Date().toISOString()
                });
                if (profileRes.error) console.warn('Profile creation warning:', profileRes.error.message);
            } catch (profileErr) {
                console.warn('Profile creation skipped:', profileErr);
            }

            return { success: true, user: res.data.user, message: 'Account created! Please check your email to verify.' };
        } catch (error) {
            console.error('Signup exception:', error);
            return { success: false, error: error.message || 'An unexpected error occurred during signup' };
        }
    }

    async function signIn(email, password) {
        try {
            if (!email || !password) {
                return { success: false, error: 'Email and password are required' };
            }
            var res = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password: password.trim()
            });
            if (res.error) {
                var msg = res.error.message || '';
                if (msg.includes('Invalid login credentials')) {
                    return { success: false, error: 'Invalid email or password. Please try again.' };
                }
                if (msg.includes('Email not confirmed')) {
                    return { success: false, error: 'Please verify your email before logging in.' };
                }
                return { success: false, error: msg || 'Login failed. Please try again.' };
            }
            return { success: true, user: res.data.user };
        } catch (error) {
            console.error('Login exception:', error);
            return { success: false, error: error.message || 'An unexpected error occurred' };
        }
    }

    async function signOut() {
        try {
            var res = await supabase.auth.signOut();
            if (res.error) throw res.error;
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async function resetPassword(email) {
        try {
            var redirectTo = window.location.origin + '/update-password.html';
            var res = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectTo });
            if (res.error) throw res.error;
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async function updatePassword(newPassword) {
        try {
            if (!newPassword || newPassword.length < 6) {
                return { success: false, error: 'Password must be at least 6 characters' };
            }
            var res = await supabase.auth.updateUser({ password: newPassword });
            if (res.error) throw res.error;
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async function getCurrentUser() {
        try {
            var sessionRes = await supabase.auth.getSession();
            var session = sessionRes.data && sessionRes.data.session;
            if (!session || !session.user) return null;

            var profileRes = await supabase
                .from('user_profiles')
                .select('is_admin, full_name')
                .eq('id', session.user.id)
                .maybeSingle();
            var profile = profileRes.data;

            return {
                id: session.user.id,
                email: session.user.email,
                full_name: (profile && profile.full_name) || (session.user.email || '').split('@')[0] || 'User',
                is_admin: !!(profile && profile.is_admin)
            };
        } catch (error) {
            console.error('Get current user error:', error);
            return null;
        }
    }

    // ============================================
    // COURSES
    // ============================================
    async function getAllCourses() {
        try {
            var res = await supabase.from('courses').select('*').order('id');
            if (res.error) throw res.error;
            if (res.data && res.data.length > 0) {
                return res.data.map(function (c) {
                    var predefined = PREDEFINED_COURSES.find(function (pc) { return pc.id === c.id; }) || {};
                    return Object.assign({}, c, {
                        short_name: c.short_name || predefined.short_name || c.name,
                        icon: c.icon || predefined.icon || 'fa-car',
                        color: c.color || predefined.color || '#00ff88',
                        lessons_count: c.lessons_count != null ? c.lessons_count : (predefined.lessons_count || 0),
                        price: c.price != null ? c.price : (predefined.price || 0)
                    });
                });
            }
            return PREDEFINED_COURSES;
        } catch (error) {
            console.warn('Using predefined courses:', error && error.message);
            return PREDEFINED_COURSES;
        }
    }

    async function getCourseById(courseId) {
        var courses = await getAllCourses();
        return courses.find(function (c) { return c.id === parseInt(courseId, 10); }) || null;
    }

    async function getLessonsByCourseId(courseId) {
        try {
            var res = await supabase.from('units').select('*').eq('course_id', courseId).order('unit_number');
            if (res.error) throw res.error;
            return res.data || [];
        } catch (error) {
            return [];
        }
    }

    // ============================================
    // IMAGES (course + quiz)
    // ============================================
    function validateImageFile(file) {
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
            return { valid: false, error: 'Only JPEG, PNG, WEBP or GIF images are allowed' };
        }
        if (file.size > MAX_IMAGE_BYTES) {
            return { valid: false, error: 'Image must be smaller than 5MB' };
        }
        return { valid: true };
    }

    async function uploadImage(bucket, folder, file) {
        if (!file) return null;
        var check = validateImageFile(file);
        if (!check.valid) throw new Error(check.error);

        var ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
        var path = (folder ? folder + '/' : '') + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext;

        var res = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
        if (res.error) throw res.error;

        var urlRes = supabase.storage.from(bucket).getPublicUrl(path);
        return { url: urlRes.data.publicUrl, path: path };
    }

    async function deleteImage(bucket, path) {
        if (!path) return;
        try {
            await supabase.storage.from(bucket).remove([path]);
        } catch (error) {
            console.error('Failed to delete image:', error.message);
        }
    }

    function uploadCourseImage(file) { return uploadImage(COURSE_IMAGE_BUCKET, '', file); }
    function deleteCourseImage(path) { return deleteImage(COURSE_IMAGE_BUCKET, path); }
    function uploadQuizImage(file) { return uploadImage(QUIZ_IMAGE_BUCKET, QUIZ_IMAGE_FOLDER, file); }
    function deleteQuizImage(path) { return deleteImage(QUIZ_IMAGE_BUCKET, path); }

    // ============================================
    // COURSE CRUD (admin)
    // ============================================
    async function addCourse(courseData, imageFile) {
        var imagePath = null;
        try {
            var imageUrl = null;
            if (imageFile) {
                var uploaded = await uploadCourseImage(imageFile);
                imageUrl = uploaded.url;
                imagePath = uploaded.path;
            }

            var res = await supabase
                .from('courses')
                .insert(Object.assign({}, courseData, { image_url: imageUrl, image_path: imagePath }))
                .select()
                .single();

            if (res.error) {
                if (imagePath) await deleteCourseImage(imagePath);
                throw res.error;
            }
            return { success: true, course: res.data };
        } catch (error) {
            console.error('addCourse error:', error.message);
            return { success: false, error: error.message };
        }
    }

    async function updateCourse(id, courseData, imageFile) {
        try {
            var updates = Object.assign({}, courseData);
            var oldImagePath = null;

            if (imageFile) {
                var existing = await supabase.from('courses').select('image_path').eq('id', id).maybeSingle();
                oldImagePath = existing.data ? existing.data.image_path : null;

                var uploaded = await uploadCourseImage(imageFile);
                updates.image_url = uploaded.url;
                updates.image_path = uploaded.path;
            }

            var res = await supabase.from('courses').update(updates).eq('id', id).select().single();
            if (res.error) throw res.error;

            if (imageFile && oldImagePath) await deleteCourseImage(oldImagePath);
            return { success: true, course: res.data };
        } catch (error) {
            console.error('updateCourse error:', error.message);
            return { success: false, error: error.message };
        }
    }

    async function updateCoursePrice(id, price) {
        try {
            var res = await supabase.from('courses').update({ price: price }).eq('id', id);
            if (res.error) throw res.error;
            return { success: true };
        } catch (error) {
            console.error('updateCoursePrice error:', error.message);
            return { success: false, error: error.message };
        }
    }

    async function deleteCourse(id) {
        try {
            var existing = await supabase.from('courses').select('image_path').eq('id', id).maybeSingle();
            var res = await supabase.from('courses').delete().eq('id', id);
            if (res.error) throw res.error;

            if (existing.data && existing.data.image_path) await deleteCourseImage(existing.data.image_path);
            return { success: true };
        } catch (error) {
            console.error('deleteCourse error:', error.message);
            return { success: false, error: error.message };
        }
    }

    // ============================================
    // QUIZ
    // ============================================
    async function getAllQuizQuestions() {
        try {
            var res = await supabase.from('quiz_questions').select('*').eq('is_active', true);
            if (res.error) throw res.error;
            if (res.data && res.data.length > 0) return res.data;
            return PREDEFINED_QUIZ;
        } catch (error) {
            console.warn('Using predefined quiz:', error && error.message);
            return PREDEFINED_QUIZ;
        }
    }

    // ============================================
    // ENROLLMENT
    // ============================================
    async function getUserEnrollments(userId) {
        try {
            var res = await supabase.from('enrollments').select('course_id').eq('user_id', userId).eq('status', 'active');
            if (res.error) throw res.error;
            return res.data || [];
        } catch (error) {
            return [];
        }
    }

    async function createEnrollment(userId, courseId, amountPaid, transactionId) {
        try {
            var res = await supabase.from('enrollments').insert({
                user_id: userId,
                course_id: courseId,
                amount_paid: amountPaid || 0,
                transaction_id: transactionId || null,
                status: 'active',
                enrolled_at: new Date().toISOString()
            });
            if (res.error && res.error.code !== '23505') { // 23505 = already enrolled
                console.warn('Enrollment insert warning:', res.error.message);
                return { success: true, warning: res.error.message };
            }
            return { success: true };
        } catch (error) {
            console.warn('Enrollment save error:', error);
            return { success: true, warning: error.message };
        }
    }

    // ============================================
    // PROGRESS
    // ============================================
    async function getUserProgress(userId, courseId) {
        try {
            var res = await supabase.from('user_progress').select('progress')
                .eq('user_id', userId).eq('course_id', courseId).maybeSingle();
            if (res.error && res.error.code !== 'PGRST116') throw res.error;
            return { progress: (res.data && res.data.progress) || 0 };
        } catch (error) {
            return { progress: 0 };
        }
    }

    async function updateProgress(userId, courseId, progress) {
        try {
            var res = await supabase.from('user_progress').upsert({
                user_id: userId,
                course_id: courseId,
                progress: progress,
                updated_at: new Date().toISOString()
            });
            if (res.error) throw res.error;
            return { success: true };
        } catch (error) {
            console.warn('updateProgress warning:', error && error.message);
            return { success: true, warning: error && error.message };
        }
    }

    // ============================================
    // REAL-TIME
    // ============================================
    function subscribeToCourses(callback) {
        var channel = supabase
            .channel('courses-changes-' + Math.random().toString(36).slice(2))
            .on('postgres_changes', { event: '*', schema: 'public', table: 'courses' }, async function () {
                callback(await getAllCourses());
            })
            .subscribe();

        return function () { supabase.removeChannel(channel); };
    }

    // ============================================
    // M-PESA
    // ============================================
    function formatPhone(raw) {
        var p = String(raw || '').replace(/\D/g, '');
        if (p.startsWith('254')) return p;
        if (p.startsWith('0')) p = p.slice(1);
        return '254' + p;
    }

    async function initiateMpesaPayment(phoneNumber, amount, courseId, userId, email, courseName) {
        var phone = formatPhone(phoneNumber);
        if (!/^254[17]\d{8}$/.test(phone)) {
            return { success: false, error: 'Invalid phone number. Please use format: 0712345678 or 254712345678' };
        }

        try {
            var response = await fetch(API_BASE_URL + '/api/payments/mpesa/initiate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    phone: phone,
                    amount: Math.round(amount),
                    courseId: courseId,
                    userId: userId,
                    email: email,
                    courseName: courseName || 'MEI DRIVE Course',
                    accountReference: 'C' + courseId,
                    transactionDesc: 'MEI DRIVE - ' + (courseName || 'Course ' + courseId)
                })
            });

            var data = await response.json().catch(function () { return {}; });
            if (!response.ok) throw new Error(data.error || 'HTTP ' + response.status + ': Payment initiation failed');
            if (!data.success) throw new Error(data.error || 'Payment initiation failed');

            return {
                success: true,
                checkoutRequestID: data.checkoutRequestID,
                message: 'STK Push sent. Check your phone for M-Pesa prompt.'
            };
        } catch (error) {
            console.error('M-Pesa error:', error.message);
            return {
                success: false,
                error: error.message || 'Payment initiation failed. Please try again.',
                code: 'MPESA_ERROR'
            };
        }
    }

    async function checkPaymentStatus(checkoutRequestID) {
        if (!checkoutRequestID) {
            return { success: false, error: 'Checkout Request ID is required', status: 'error' };
        }
        try {
            var response = await fetch(API_BASE_URL + '/api/payments/mpesa/status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ checkoutRequestID: checkoutRequestID })
            });
            var data = await response.json().catch(function () { return {}; });
            if (!response.ok) throw new Error(data.error || 'Status check failed');
            return data;
        } catch (error) {
            return { success: false, status: 'error', error: error.message, code: 'STATUS_CHECK_ERROR' };
        }
    }

    async function testMpesaConnection() {
        try {
            var response = await fetch(API_BASE_URL + '/api/health');
            var data = await response.json();
            return Object.assign({ success: true }, data);
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // ============================================
    // ADMIN
    // ============================================
    async function getAllPayments() {
        try {
            var res = await supabase.from('payments').select('*').order('created_at', { ascending: false });
            if (res.error) throw res.error;
            return res.data || [];
        } catch (e) { return []; }
    }

    async function getAllUsers() {
        try {
            var res = await supabase.from('user_profiles').select('*').order('created_at', { ascending: false });
            if (res.error) throw res.error;
            return res.data || [];
        } catch (e) { return []; }
    }

    async function getAllEnrollments() {
        try {
            var res = await supabase.from('enrollments')
                .select('*, user_profiles(full_name), courses(name)')
                .order('enrolled_at', { ascending: false });
            if (res.error) throw res.error;
            return res.data || [];
        } catch (e) { return []; }
    }

    async function updateUserRole(userId, isAdmin) {
        try {
            var res = await supabase.from('user_profiles').update({ is_admin: isAdmin }).eq('id', userId);
            if (res.error) throw res.error;
            return { success: true };
        } catch (e) {
            return { success: false, error: e.message };
        }
    }

    // ============================================
    // INITIALISATION
    // ============================================
    function loadScript(src) {
        return new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = src;
            s.async = false;
            s.onload = resolve;
            s.onerror = function () { reject(new Error('Failed to load ' + src)); };
            document.head.appendChild(s);
        });
    }

    // Use the library if it is already on the page; otherwise try local copy, then CDN.
    async function ensureLibrary() {
        if (window.supabase && typeof window.supabase.createClient === 'function') return;
        var sources = [];
        if (scriptBase) sources.push(scriptBase + 'supabase.min.js');
        sources.push(CDN_LIBRARY);
        for (var i = 0; i < sources.length; i++) {
            try {
                await loadScript(sources[i]);
                if (window.supabase && typeof window.supabase.createClient === 'function') return;
            } catch (e) {
                console.warn(e.message);
            }
        }
        throw new Error('Supabase library could not be loaded. Check your internet connection.');
    }

    function buildApi() {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });

        window.MEIDrive = {
            // Auth
            signUp: signUp, signIn: signIn, signOut: signOut,
            resetPassword: resetPassword, updatePassword: updatePassword, getCurrentUser: getCurrentUser,

            // Courses
            getAllCourses: getAllCourses, getCourseById: getCourseById, getLessonsByCourseId: getLessonsByCourseId,
            addCourse: addCourse, updateCourse: updateCourse, updateCoursePrice: updateCoursePrice,
            deleteCourse: deleteCourse, subscribeToCourses: subscribeToCourses,

            // Images
            uploadCourseImage: uploadCourseImage, deleteCourseImage: deleteCourseImage,
            uploadQuizImage: uploadQuizImage, deleteQuizImage: deleteQuizImage,

            // Quiz
            getAllQuizQuestions: getAllQuizQuestions,

            // Enrollment & progress
            getUserEnrollments: getUserEnrollments, createEnrollment: createEnrollment,
            getUserProgress: getUserProgress, updateProgress: updateProgress,

            // M-Pesa
            initiateMpesaPayment: initiateMpesaPayment, checkPaymentStatus: checkPaymentStatus,
            testMpesaConnection: testMpesaConnection,

            // Admin
            getAllPayments: getAllPayments, getAllUsers: getAllUsers,
            getAllEnrollments: getAllEnrollments, updateUserRole: updateUserRole,

            // Misc
            paybillNumber: PAYBILL_NUMBER,
            supabase: supabase,
            isReady: function () { return true; }
        };

        // Quietly wake the Render backend (free tier sleeps). Response is ignored.
        try { fetch(API_BASE_URL + '/', { mode: 'no-cors', cache: 'no-store' }).catch(function () {}); } catch (e) {}
    }

    // Normal case: library already loaded, so MEIDrive exists immediately (synchronous).
    // Fallback case: library gets loaded first, then MEIDrive is defined.
    if (window.supabase && typeof window.supabase.createClient === 'function') {
        buildApi();
        window.MEIDriveReady = Promise.resolve(window.MEIDrive);
    } else {
        window.MEIDriveReady = ensureLibrary().then(function () {
            buildApi();
            return window.MEIDrive;
        });
        window.MEIDriveReady.catch(function (e) { console.error('MEIDrive init failed:', e.message); });
    }
})();
