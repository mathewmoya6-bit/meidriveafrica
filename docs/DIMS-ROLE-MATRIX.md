# MEI Drive Africa DIMS — Proposed Role & Permission Matrix

Status: DESIGN PROPOSAL — NOT YET APPLIED TO DATABASE POLICIES

This matrix is the target access model for review before any production RLS changes. Existing records, memberships, authentication, M-Pesa configuration and payment history must be preserved.

## Roles

| Role | Scope | Intended authority |
|---|---|---|
| Platform super administrator | Entire DIMS platform | Platform configuration, school status decisions, reviewer/admin assignment, audit oversight |
| Platform reviewer | Assigned review queue | Review school documents and licence categories; approve/reject only reviewable submissions |
| School owner | One school and its branches | Full school administration, staff/membership management, operational and finance oversight |
| School administrator | One school and its branches | Manage school operations and staff within owner-granted limits; no platform-level authority |
| Branch administrator | Assigned branch | Manage branch operations and branch-scoped staff, students, lessons and fleet allocation |
| Finance officer | Assigned school/branch | View financial records, record permitted payments, reconcile verified transactions; no arbitrary payment approval/reversal |
| Instructor | Assigned school/branch and own schedule | View assigned students/lessons and update permitted lesson progress; no finance, membership or school settings |
| Assessor | Assigned assessment work | View assigned candidates and assessment schedules; submit assessment outcomes; no finance or school administration |
| Student | Own student profile | View own enrolment, lessons, payments/receipts and progress; update only explicitly permitted contact details |

## Permission matrix

Legend: Full = manage within scope; Limited = narrowly scoped actions; Read = read-only; Own = own records only; No = denied.

| Resource / action | Platform super admin | Reviewer | Owner | School admin | Branch admin | Finance | Instructor | Assessor | Student |
|---|---|---|---|---|---|---|---|---|---|
| School profile | Full | Read | Full | Full | Read | Read | No | No | No |
| School approval/status | Full | Review recommendation only | Read | Read | No | No | No | No | No |
| Memberships and roles | Full | No | Full | Limited | Branch-scoped | No | No | No | No |
| Branches | Full | No | Full | Full | Assigned branch only | Read | Read | Read | No |
| Students | Full | No | Full | Full | Branch-scoped | Read | Assigned students | Assigned candidates | Own |
| Instructors | Full | No | Full | Full | Branch-scoped | Read | Own profile | Read as needed | No |
| Vehicles/fleet | Full | No | Full | Full | Branch-scoped | Read | Assigned vehicles | Read as needed | No |
| Lessons | Full | No | Full | Full | Branch-scoped | Read | Assigned lessons | Assigned assessments | Own |
| Payment records | Full audit access | No | Full oversight | Read / limited | Read / limited | Limited finance operations | No | No | Own read-only |
| Payment verification/reversal | Controlled platform oversight | No | Authorised approval | No by default | No | Reconcile/request only; approval separated | No | No | No |
| Compliance documents | Full | Review | Full | Submit/manage | Submit/manage assigned branch | No | No | No | No |
| Reports | Platform-wide | Review queue | School-wide | School-wide | Branch-only | Finance scope | Own/assigned | Assigned | Own |

## Mandatory security rules

1. Deny by default. Every permission must be enforced by database RLS or trusted backend logic, not merely by hiding frontend controls.
2. School and branch data must be scoped to the authenticated user's active membership and assigned branch.
3. RLS policies are permissive by default and combine with OR. Remove or replace broad member policies when tightening access; adding a restrictive-looking permissive policy does not cancel an existing broad policy.
4. Payment records must not be freely editable by ordinary school members. Preserve immutable provider transaction references and an auditable correction/reversal trail.
5. M-Pesa callbacks must be authenticated and processed by the trusted Render backend. A browser session must never be able to mark an STK payment as successful.
6. Platform reviewers must not gain general school-management or finance permissions.
7. School registration must not grant operational access until the configured approval workflow is satisfied. Existing active schools must not be silently suspended or downgraded by this change.
8. Role aliases already present in production (including owner, manager, admin and administrator) must be inventoried and mapped before policies are changed.
9. Any role or permission migration must be additive/reversible, tested against representative accounts, and must not delete or rewrite school, student, payment or membership records.
10. Log sensitive administrative actions, payment adjustments, role changes and approval decisions.

## Rollout gates

- Inventory actual role values and membership counts.
- Confirm branch assignment model and existing admin/reviewer identities.
- Map each frontend action and Render backend endpoint to a permission.
- Implement a consistent set of SECURITY DEFINER helper functions with fixed search_path and least privilege.
- Replace conflicting RLS policies in a reviewed migration.
- Test positive and negative access for every role using separate authenticated test accounts.
- Verify M-Pesa callback, reconciliation, receipts and existing production records.
- Deploy only after tests pass; retain a rollback migration.

No database policies or production records are modified by this document.
