CREATE OR REPLACE VIEW "public"."attendance_summary" AS
SELECT u.id AS user_id,
    u.employee_id,
    u.full_name AS employee_name,
    ar.date,
    ar.morning_login_time,
    ar.morning_logout_time,
    ar.afternoon_login_time,
    ar.afternoon_logout_time,
    ar.total_hours_worked,
    ar.status
   FROM users u
     JOIN attendance_records ar ON u.id = ar.user_id
  ORDER BY ar.date DESC;

CREATE OR REPLACE VIEW "public"."employee_summary" AS
SELECT u.id,
    u.employee_id,
    u.email,
    u.full_name,
    u."position",
    u.role,
    u.is_active,
    d.name AS department_name
   FROM users u
     LEFT JOIN departments d ON u.department_id = d.id
  WHERE u.role::text = ANY (ARRAY['department_head'::character varying, 'employee'::character varying]::text[]);

CREATE OR REPLACE VIEW "public"."leave_balance_summary" AS
SELECT u.id AS user_id,
    u.employee_id,
    u.full_name AS employee_name,
    lt.name AS leave_type,
    elb.year,
    elb.remaining_days,
    elb.is_unlimited
   FROM users u
     JOIN employee_leave_balances elb ON u.id = elb.user_id
     JOIN leave_types lt ON elb.leave_type_id = lt.id
  ORDER BY u.employee_id, lt.name;
