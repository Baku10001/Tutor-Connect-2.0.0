# PROJECT MASTER PROMPT: TUTORCONNECT
## Complete Online and In-Person Tutoring Marketplace

### 1. PROJECT OVERVIEW

Build a completely new, modern, responsive web application called **TutorConnect**.

TutorConnect is an educational marketplace that connects students with qualified independent tutors. The platform should allow students to discover tutors, compare qualifications, communicate with teachers, book tutoring sessions, attend online classes, and track their academic progress.

Tutors should be able to create professional teaching profiles, showcase qualifications, manage availability, choose their preferred teaching methods, accept or decline bookings, communicate with students, and manage their teaching activities.

The platform must support two distinct teaching methods:

1. **Online Tutoring:** Tutors teach students remotely through online sessions.
2. **Personal/In-Person Tutoring:** Tutors meet students physically for face-to-face classes.

Tutors must independently choose whether they want to offer online classes, personal classes, or both.

The application should be developed as a complete tutoring marketplace, not merely a tutor directory or informational website.

### 2. PROJECT OBJECTIVES

The primary objectives are:

- Build a professional online tutoring marketplace.
- Make tutor discovery simple and intuitive.
- Allow tutors to manage their own teaching services.
- Support online and in-person tutoring.
- Implement a reliable booking and scheduling system.
- Provide communication between students and tutors.
- Establish a foundation for integrated online classrooms.
- Provide learning material sharing and progress tracking.
- Create an architecture that can accommodate future expansion.
- Keep development and infrastructure costs at zero wherever possible.

Do not introduce paid services or mandatory subscriptions during initial development.

If a service requires a paid plan, credit card, or billing account, identify that requirement and provide a suitable free alternative.

---

# 3. TECHNOLOGY STACK

Use the following technology stack.

## Frontend

- React
- Vite
- TypeScript
- Tailwind CSS
- Motion (Framer Motion ecosystem) for animations
- shadcn/ui for reusable interface components
- React Router for navigation
- React Hook Form for forms
- Zod for validation
- TanStack Query for server-state management
- Zustand for lightweight application state
- Lucide React for icons

## Backend and Database

Use Supabase as the primary backend platform.

Services:

- Supabase Authentication
- PostgreSQL database
- Supabase Realtime
- Supabase Storage where available under the selected plan
- Supabase Edge Functions when necessary and available within the free allowance

Use the Supabase JavaScript client for frontend integration.

Use database migrations to manage the database schema.

Implement Row Level Security (RLS) for all sensitive database operations.

Never expose the Supabase service-role key or other private credentials in frontend code.

## Hosting

- Cloudflare Pages for frontend hosting where compatible with the selected Vite deployment.
- GitHub for source control.
- Supabase for backend infrastructure.

Use free-tier services and open-source libraries.

IMPORTANT: Verify current free-tier restrictions before relying on a service. Do not assume that a free plan includes unlimited storage, bandwidth, video calls, or server-side execution.

---

# 4. DESIGN DIRECTION AND VISUAL IDENTITY

The visual direction should be inspired by the supplied sneaker landing-page video reference.

Do not copy the sneaker website's content or branding. Reinterpret its visual design language for an educational technology brand.

The design should be bold, modern, energetic, visually distinctive, and premium.

## 4.1 Visual characteristics

Use:

- Oversized and expressive typography.
- Large central hero illustrations.
- Vibrant gradient backgrounds.
- Strong contrasting colours.
- Smooth animated transitions.
- Floating visual elements.
- Rounded pill-shaped buttons.
- Modern card layouts.
- Subtle shadows and depth.
- Carefully designed hover interactions.
- Responsive navigation.
- Smooth page transitions.

The landing page should feel like a premium technology startup rather than a conventional school website.

## 4.2 Colour palette

Establish a consistent visual system.

Suggested colours:

- Primary: Deep purple.
- Secondary: Lavender.
- Accent: Electric blue or cyan.
- Background: White and very light lavender.
- Dark surfaces: Deep navy or charcoal.
- Text: Dark neutral grey.
- Success: Green.
- Warning: Amber.
- Error: Red.

Use CSS variables or Tailwind theme configuration to centralize colour management.

Avoid introducing unrelated colours throughout different pages.

## 4.3 Typography

Use a modern sans-serif typeface.

Recommended options:

- Inter
- Plus Jakarta Sans
- Manrope

Use large bold headings on marketing pages and readable, appropriately sized typography on dashboards.

## 4.4 Landing-page animations

Use Motion to implement:

- Smooth entrance animations.
- Floating hero illustrations.
- Animated background gradients.
- Horizontal slide transitions.
- Scale and fade transitions.
- Interactive navigation.
- Scroll-triggered animations.
- Subtle hover effects.

Animations should enhance the experience without making the website slow or difficult to use.

Respect reduced-motion accessibility preferences.

## 4.5 Important design distinction

The landing page can be expressive and visually experimental.

However, functional pages must prioritize usability.

The following pages should be clean, structured and practical:

- Tutor directory.
- Tutor profiles.
- Booking forms.
- Student dashboard.
- Tutor dashboard.
- Messaging.
- Calendar.
- Admin dashboard.

Do not sacrifice usability for visual effects.

---

# 5. USER ROLES AND PERMISSIONS

The application must support three primary user roles.

## 5.1 Student

Students should be able to:

- Register and log in.
- Create and edit student profiles.
- Browse tutors.
- Search by tutor name and subject.
- Filter by teaching method.
- View tutor profiles.
- View tutor qualifications.
- Compare tutoring prices.
- View tutor availability.
- Request tutoring sessions.
- Manage bookings.
- Communicate with tutors.
- Attend online classes.
- Access learning materials.
- Track academic progress.
- Review tutors after completed sessions.
- Receive notifications.

## 5.2 Tutor

Tutors should be able to:

- Register and log in.
- Create professional tutor profiles.
- Upload profile pictures.
- Add biographies and teaching descriptions.
- Add educational qualifications.
- Upload certificates.
- Add teaching experience.
- Select subjects and educational levels.
- Set their own teaching preferences.
- Configure online and in-person pricing independently.
- Manage availability.
- Define service locations.
- Accept or reject booking requests.
- Communicate with students.
- Conduct online sessions.
- Share learning materials.
- Track student progress.
- View reviews and ratings.
- Manage their tutoring activities.

## 5.3 Administrator

Administrators should have a dedicated administrative dashboard.

They should be able to:

- View registered users.
- Manage students and tutors.
- Review tutor profiles.
- Verify qualifications.
- Suspend or reactivate accounts.
- Manage reported users.
- Monitor bookings.
- Moderate reviews.
- Manage subjects and categories.
- View platform statistics.
- Manage platform settings.

Administrative privileges must be enforced through secure server-side/database permissions, not merely by hiding frontend buttons.

---

# 6. LANDING PAGE

Create a visually impressive homepage.

The homepage should introduce TutorConnect and direct users towards discovering tutors or registering as teachers.

## Sections

### A. Navigation

Include:

- TutorConnect logo.
- Home.
- Find Tutors.
- How It Works.
- Become a Tutor.
- About Us.
- Login.
- Sign Up.

Keep navigation minimal and responsive.

### B. Hero section

Create a large, animated hero section.

Suggested heading:

"LEARN WITHOUT LIMITS."

Supporting text:

"Connect with experienced tutors, discover new opportunities, and learn your way. Whether online or face-to-face, the right tutor is closer than you think."

Primary CTA: Find Your Tutor.

Secondary CTA: Become a Tutor.

Use a prominent educational illustration or composition.

The hero section should reflect the bold visual style of the supplied reference.

### C. Teaching method introduction

Introduce the two ways of learning.

ONLINE LEARNING:

Learn from anywhere through live online tutoring sessions.

PERSONAL LEARNING:

Learn face-to-face with tutors who offer in-person classes.

Use distinctive illustrations and interactive cards.

### D. How It Works

Explain the student journey:

1. Discover tutors.
2. Compare profiles.
3. Select a teaching method.
4. Book a session.
5. Start learning.

Also explain how teachers can join the platform.

### E. Featured tutors

Display selected tutor cards.

Each card should contain:

- Profile picture.
- Name.
- Subjects.
- Rating.
- Experience.
- Teaching methods.
- Pricing.
- View Profile action.

### F. Benefits

Highlight:

- Flexible learning.
- Qualified tutors.
- Multiple teaching methods.
- Convenient scheduling.
- Direct communication.
- Personalized learning.

### G. Become a tutor section

Encourage teachers to register.

### H. Testimonials

Display genuine student feedback when available.

Do not fabricate testimonials or reviews.

### I. Footer

Include:

- About.
- Contact.
- Find Tutors.
- Become a Tutor.
- Terms and Conditions.
- Privacy Policy.
- Social links.

---

# 7. AUTHENTICATION AND REGISTRATION

Implement secure authentication using Supabase Authentication.

Support:

- Email and password registration.
- Login.
- Logout.
- Email verification.
- Password recovery.
- Session persistence.

Provide separate student and tutor registration flows.

## Student registration

Collect:

- Full name.
- Email.
- Password.
- Optional phone number.
- Educational level.

## Tutor registration

Collect:

- Full name.
- Email.
- Password.
- Phone number.
- Profile information.
- Teaching subjects.

After registration, redirect users to the appropriate onboarding process.

Tutors should complete their professional profiles before appearing in public tutor search results.

---

# 8. TUTOR PROFILE MANAGEMENT

Create detailed tutor profiles.

Each profile should contain:

### Personal information

- Full name.
- Profile picture.
- Biography.
- Location.
- Contact information where appropriate.

### Professional information

- Educational background.
- Qualifications.
- Certificates.
- Years of teaching experience.
- Subjects taught.
- Educational levels supported.
- Teaching methodology.
- Introduction video URL, optional.

### Teaching preferences

This is one of the most important features of TutorConnect.

Allow tutors to choose:

- Online classes only.
- Personal/in-person classes only.
- Both online and personal classes.

The selection must be optional and configurable.

Tutors must be able to change their teaching preferences later.

---

# 9. ONLINE AND IN-PERSON TEACHING SYSTEM

Implement two independent teaching service configurations.

## 9.1 Online classes

Tutors who enable online classes should configure:

- Online hourly rate.
- Preferred session duration.
- Available days.
- Available time slots.
- Maximum students per session, if group classes are supported.
- Online teaching description.

Students should be able to book online sessions independently of in-person sessions.

## 9.2 Personal/in-person classes

Tutors who enable personal classes should configure:

- Personal hourly rate.
- Preferred session duration.
- Teaching location.
- Service areas.
- Maximum travel distance, optional.
- Travel charges, optional.
- Available days and times.
- Whether they travel to students.
- Whether students can visit the tutor.

Support the following arrangements:

1. Tutor visits the student.
2. Student visits the tutor.
3. Both agree on an external meeting location.

Do not display private residential addresses publicly.

Use an approximate location or service area for tutor discovery.

## 9.3 Independent pricing

Tutors must be able to configure different prices for each teaching method.

Example:

Online classes: NPR 500/hour.

Personal classes: NPR 800/hour.

The booking system must retrieve the correct price based on the selected teaching mode.

The final agreed price must be stored in the booking record so future tutor price changes do not alter existing bookings.

---

# 10. TUTOR DISCOVERY AND SEARCH

Create a dedicated tutor directory.

This is one of the most important pages of the application.

## Search functionality

Allow students to search by:

- Tutor name.
- Subject.
- Educational level.
- Location.
- Teaching method.

## Filters

Provide filters for:

- Online classes.
- Personal classes.
- Both teaching methods.
- Subject.
- Educational level.
- Price range.
- Years of experience.
- Rating.
- Availability.
- Location.

## Tutor cards

Each tutor card should show:

- Profile picture.
- Tutor name.
- Subjects.
- Short introduction.
- Teaching experience.
- Rating.
- Online availability.
- In-person availability.
- Online price.
- Personal price.
- View Profile button.

Clearly identify available teaching methods using icons and labels.

Do not show pricing for a teaching method the tutor has disabled.

## Sorting

Support:

- Highest rated.
- Lowest price.
- Highest price.
- Most experienced.
- Recently joined.

Implement real database filtering and pagination rather than loading every tutor at once.

---

# 11. BOOKING AND SCHEDULING SYSTEM

Implement a complete booking system.

## Student booking process

1. Student opens a tutor profile.
2. Student selects a teaching method.
3. Student selects an available date.
4. Student selects an available time.
5. Student chooses session duration.
6. Student reviews the price.
7. Student submits the booking request.
8. Tutor receives a notification.
9. Tutor accepts or rejects the request.
10. Student receives a booking status update.

## Booking statuses

- Pending.
- Accepted.
- Rejected.
- Cancelled.
- Completed.
- Rescheduled.

## Booking information

Each booking should contain:

- Student ID.
- Tutor ID.
- Teaching method.
- Subject.
- Date.
- Start time.
- End time.
- Duration.
- Agreed hourly rate.
- Total agreed price.
- Location or online meeting details.
- Booking status.
- Creation timestamp.

## Scheduling requirements

- Prevent overlapping bookings.
- Prevent double booking.
- Respect tutor availability.
- Support booking cancellation.
- Support rescheduling.
- Store timestamps consistently.
- Handle timezone differences.
- Use secure server-side validation for booking conflicts.

Add recurring bookings as a later feature.

---

# 12. STUDENT DASHBOARD

Create a dedicated student dashboard.

Display:

### Overview

- Upcoming sessions.
- Total completed sessions.
- Pending booking requests.
- Favourite tutors.
- Recent messages.

### My Bookings

Display all bookings with filters by status.

### My Tutors

Allow students to save favourite tutors.

### Messages

Provide access to tutor conversations.

### Learning Progress

Display progress records, completed topics and assignments.

### Profile Settings

Allow students to edit their personal information.

---

# 13. TUTOR DASHBOARD

Create a professional tutor dashboard.

### Overview

Display:

- Total students.
- Upcoming classes.
- Pending requests.
- Completed sessions.
- Average rating.
- Profile completion.

### Booking Management

Allow tutors to:

- Accept requests.
- Reject requests.
- Cancel sessions.
- Reschedule sessions.
- View booking history.

### Availability Management

Create a calendar interface where tutors can:

- Select available days.
- Set working hours.
- Add unavailable periods.
- Block specific dates.
- Manage recurring availability.

### Teaching Services

Allow tutors to independently manage:

- Online availability.
- Personal availability.
- Online pricing.
- Personal pricing.
- Service areas.
- Session durations.

### Student Management

Display students who have booked the tutor.

### Materials

Allow tutors to upload and organize educational materials.

### Reviews

Display feedback and ratings.

### Profile Management

Allow tutors to update all professional information.

---

# 14. REAL-TIME MESSAGING

Implement a private student-tutor messaging system.

Features:

- One-to-one conversations.
- Real-time message updates.
- Text messages.
- Timestamps.
- Message read status.
- Unread message counts.
- Conversation list.
- Basic image/file sharing where supported.

Only authorized conversation participants should be able to access their messages.

Use Supabase Realtime and secure database policies.

---

# 15. ONLINE CLASSROOM (FUTURE DEVELOPMENT)

Do not make integrated video classrooms a prerequisite for the initial marketplace release.

Design the architecture so this can be added later without restructuring the entire application.

The intended classroom should support:

- Live video.
- Microphone controls.
- Camera controls.
- Screen sharing.
- Participant management.
- Session start and end.
- Meeting access permissions.
- Classroom links.
- Session status.

Investigate Jitsi Meet as an initial integration option.

Keep the video provider abstracted so it can later be replaced with LiveKit or another provider.

Do not treat a public testing meeting service as guaranteed production infrastructure.

---

# 16. LEARNING MATERIALS AND STUDENT PROGRESS

Implement a foundation for personalized learning.

## Study materials

Tutors should be able to:

- Upload PDF documents.
- Share notes.
- Upload presentations.
- Share assignments.
- Organize materials by subject.
- Share materials with specific students.

Students should be able to access materials associated with their tutoring sessions.

## Student progress

Tutors should be able to record:

- Topics covered.
- Completed lessons.
- Strengths.
- Areas requiring improvement.
- Homework.
- Assessment results.
- Tutor comments.

Students should have read access to their own progress records.

---

# 17. REVIEWS AND RATINGS

Allow students to review tutors after completed sessions.

Each review should include:

- Rating out of five.
- Written feedback.
- Review date.
- Tutor reference.
- Student reference.
- Booking reference.

Prevent students from submitting multiple reviews for the same booking.

Only eligible students should be able to review a tutor.

Calculate tutor ratings from genuine reviews.

---

# 18. NOTIFICATION SYSTEM

Implement notifications for:

- New booking requests.
- Booking acceptance.
- Booking rejection.
- Booking cancellation.
- Rescheduling.
- New messages.
- Upcoming sessions.
- New reviews.

Start with in-app notifications.

Add email and push notifications later if the required free infrastructure is available.

---

# 19. DATABASE ARCHITECTURE

Use PostgreSQL through Supabase.

Create a normalized database structure.

Recommended tables:

1. profiles
2. student_profiles
3. tutor_profiles
4. subjects
5. tutor_subjects
6. teaching_modes
7. tutor_availability
8. tutor_unavailability
9. bookings
10. booking_participants
11. conversations
12. conversation_participants
13. messages
14. classrooms
15. learning_materials
16. student_materials
17. progress_records
18. assignments
19. assignment_submissions
20. reviews
21. notifications
22. favourites
23. admin_actions

Use UUID primary keys and proper foreign-key relationships.

## Important database requirements

The teaching_modes table must support independent configurations for online and in-person classes.

A tutor must be able to enable either or both.

Each mode should support:

- Enabled status.
- Hourly rate.
- Session duration.
- Availability.
- Mode-specific settings.

The bookings table must preserve the agreed price and teaching method at the time of booking.

Use indexes for frequently queried columns.

Use transactions or database-side functions where necessary to ensure booking consistency.

Create appropriate RLS policies for every table.

Never rely on frontend filtering as a security mechanism.

---

# 20. SECURITY AND VALIDATION

Security must be part of the architecture from the beginning.

Implement:

- Authentication checks.
- Role-based authorization.
- Supabase Row Level Security.
- Input validation using Zod.
- Secure booking validation.
- File type restrictions.
- File size restrictions.
- Private storage access where appropriate.
- Protection against unauthorized profile changes.
- Protection against unauthorized booking modifications.
- Protection against unauthorized messages.
- Secure handling of user-generated content.

Never expose secret credentials.

Never allow students to modify tutor-only information.

Never allow tutors to modify other tutors' profiles.

Administrators must have explicitly controlled privileges.

---

# 21. ADMINISTRATION

Create a dedicated admin interface.

Include:

- User management.
- Tutor verification.
- Subject management.
- Booking monitoring.
- Review moderation.
- Report management.
- Platform statistics.
- Account suspension.
- Platform configuration.

Do not provide administrative privileges based on a user-editable role field.

---

# 22. RESPONSIVE DESIGN

The website must work on:

- Desktop computers.
- Laptops.
- Tablets.
- Mobile phones.

The tutor directory must adapt to smaller screens.

Dashboards should have mobile navigation.

Forms should be usable on touch devices.

Avoid horizontal overflow.

Maintain consistent spacing and typography.

---

# 23. PROJECT ORGANIZATION

Use a modular, feature-oriented folder structure.

Suggested structure:

tutorconnect/
|
|-- public/
|
|-- src/
|   |
|   |-- assets/
|   |
|   |-- components/
|   |   |-- ui/
|   |   |-- navigation/
|   |   |-- tutor/
|   |   |-- booking/
|   |   |-- forms/
|   |
|   |-- features/
|   |   |-- authentication/
|   |   |-- profiles/
|   |   |-- tutors/
|   |   |-- teaching-modes/
|   |   |-- availability/
|   |   |-- bookings/
|   |   |-- messaging/
|   |   |-- classrooms/
|   |   |-- materials/
|   |   |-- progress/
|   |   |-- reviews/
|   |   |-- notifications/
|   |
|   |-- pages/
|   |   |-- home/
|   |   |-- tutors/
|   |   |-- student/
|   |   |-- tutor-dashboard/
|   |   |-- admin/
|   |
|   |-- layouts/
|   |-- hooks/
|   |-- services/
|   |-- lib/
|   |-- types/
|   |-- utils/
|   |
|   |-- App.tsx
|   |-- main.tsx
|
|-- supabase/
|   |-- migrations/
|   |-- functions/
|
|-- package.json
|-- vite.config.ts
|-- tsconfig.json
|-- README.md

Keep components reusable and business logic separate from UI components.

Avoid unnecessarily large components.

Avoid duplicated code.

Use TypeScript types consistently.

---

# 24. DEVELOPMENT PHASES

Develop the application in the following order.

## PHASE 1: FOUNDATION AND DESIGN

- Initialize React + Vite + TypeScript.
- Configure Tailwind CSS.
- Install Motion.
- Configure shadcn/ui.
- Establish the design system.
- Build responsive navigation.
- Build the landing page.
- Implement page layouts and routing.

Deliverable: A complete responsive visual foundation.

## PHASE 2: AUTHENTICATION

- Configure Supabase.
- Implement student registration.
- Implement tutor registration.
- Implement login and logout.
- Implement email verification.
- Implement profile creation.
- Implement protected routes.

Deliverable: A functional multi-role authentication system.

## PHASE 3: TUTOR MARKETPLACE

- Tutor profile creation.
- Subject selection.
- Qualification management.
- Teaching preference selection.
- Separate pricing.
- Service areas.
- Tutor directory.
- Search and filtering.
- Individual tutor profile pages.

Deliverable: A functional tutor marketplace.

## PHASE 4: BOOKING SYSTEM

- Tutor availability.
- Calendar.
- Booking requests.
- Booking acceptance and rejection.
- Booking cancellation.
- Rescheduling.
- Conflict prevention.
- Student booking history.

Deliverable: Complete booking functionality for online and in-person classes.

## PHASE 5: DASHBOARDS

- Student dashboard.
- Tutor dashboard.
- Booking management.
- Profile management.
- Availability management.
- Notifications.

Deliverable: Functional user dashboards.

## PHASE 6: COMMUNICATION

- Real-time messaging.
- Conversation management.
- Read status.
- Unread notifications.
- File-sharing foundation.

Deliverable: Student-tutor communication.

## PHASE 7: LEARNING MANAGEMENT

- Study material uploads.
- Assignments.
- Student progress.
- Reviews.
- Tutor ratings.

Deliverable: Learning-management functionality.

## PHASE 8: ONLINE CLASSROOM

- Investigate video provider integration.
- Implement meeting creation.
- Add secure classroom access.
- Add session management.
- Test audio and video.

Deliverable: Online tutoring classroom.

## PHASE 9: ADMINISTRATION AND DEPLOYMENT

- Admin dashboard.
- Tutor verification.
- User management.
- Security testing.
- Performance optimization.
- Responsive testing.
- Deployment.
- Documentation.

Deliverable: A complete deployable TutorConnect application.

---

# 25. DEVELOPMENT RULES FOR THE AI CODING AGENT

Follow these instructions throughout development.

1. Build the application as a real working product, not a static demonstration.

2. Do not generate placeholder buttons that have no functionality.

3. Do not use fake authentication.

4. Do not use hardcoded sample data as the permanent data source.

5. Use Supabase for actual application data.

6. Create database migrations for schema changes.

7. Implement security policies alongside database tables.

8. Maintain a consistent design system.

9. Reuse components wherever appropriate.

10. Make all forms functional and validate user input.

11. Provide loading, error, success and empty states.

12. Make all pages responsive.

13. Avoid introducing paid dependencies without approval.

14. Do not expose private API keys.

15. Do not skip database security.

16. Do not implement all modules in one enormous component.

17. Do not break previously implemented functionality when adding features.

18. Test each module before proceeding to the next development phase.

19. Maintain a README documenting setup, environment variables, migrations and deployment.

20. Keep track of completed and remaining development tasks.

21. When a requirement is unclear, explain the ambiguity and propose a sensible implementation rather than silently inventing critical business rules.

22. Do not claim a feature is complete until it has been implemented and tested.

---

# 26. EXPECTED FINAL PRODUCT

The final application should contain three interconnected experiences.

### STUDENT EXPERIENCE

A student should be able to discover tutors, compare their services, select online or personal classes, schedule lessons, communicate with teachers, access materials and monitor academic progress.

### TUTOR EXPERIENCE

A tutor should be able to create a professional profile, select their teaching methods, configure separate pricing, manage availability, accept bookings, communicate with students and manage learning activities.

### ADMIN EXPERIENCE

An administrator should be able to manage users, verify tutors, monitor platform activities, moderate content and maintain the platform.

The application should provide a seamless experience across all three roles.

The visual identity should remain bold, modern, animated and distinctive, inspired by the supplied design reference.

The technical architecture should remain modular, secure, maintainable and economical.

**The ultimate goal is to create a complete tutoring marketplace where students can find the right teachers, tutors can manage their teaching services, and online and in-person education can coexist within one platform.**

---

# FINAL INSTRUCTION

Before implementing the project:

1. Inspect the development environment.
2. Verify installed Node.js and package-manager versions.
3. Initialize the project using the specified technology stack.
4. Prepare the application architecture.
5. Establish the design system.
6. Configure Supabase and document the required setup.
7. Create a development roadmap and task checklist.

Begin with Phase 1.

Implement each phase carefully, maintain working functionality, and do not move to the next major phase until the current phase has been tested.

Prioritize code quality, functional completeness, responsive design, security and a consistent user experience over rushing to generate every feature at once.