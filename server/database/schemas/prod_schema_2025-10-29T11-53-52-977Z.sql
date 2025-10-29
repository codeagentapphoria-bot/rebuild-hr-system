--
-- PostgreSQL database dump
--

\restrict M2afX67hs6H3Tw6Dss1om9OUh79SBUf1CzeqpezS1p57ZN2QldpJMoigpGPvOFe

-- Dumped from database version 17.6 (Ubuntu 17.6-0ubuntu0.25.04.1)
-- Dumped by pg_dump version 17.6 (Ubuntu 17.6-0ubuntu0.25.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: attendance_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    date date NOT NULL,
    morning_login_time time without time zone,
    morning_logout_time time without time zone,
    morning_hours_worked numeric(4,2) DEFAULT 0,
    morning_late_deduction_hours numeric(4,2) DEFAULT 0,
    afternoon_login_time time without time zone,
    afternoon_logout_time time without time zone,
    afternoon_hours_worked numeric(4,2) DEFAULT 0,
    afternoon_late_deduction_hours numeric(4,2) DEFAULT 0,
    total_hours_worked numeric(4,2) DEFAULT 0,
    total_late_deduction_hours numeric(4,2) DEFAULT 0,
    status character varying(20) DEFAULT 'present'::character varying,
    leave_request_id uuid,
    leave_type_name character varying(100),
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    morning_login_captured_image text,
    morning_logout_captured_image text,
    afternoon_login_captured_image text,
    afternoon_logout_captured_image text,
    CONSTRAINT attendance_records_afternoon_hours_worked_check CHECK (((afternoon_hours_worked >= (0)::numeric) AND (afternoon_hours_worked <= (4)::numeric))),
    CONSTRAINT attendance_records_morning_hours_worked_check CHECK (((morning_hours_worked >= (0)::numeric) AND (morning_hours_worked <= (4)::numeric))),
    CONSTRAINT attendance_records_status_check CHECK (((status)::text = ANY ((ARRAY['present'::character varying, 'absent'::character varying, 'late'::character varying, 'half_day'::character varying, 'on_leave'::character varying])::text[]))),
    CONSTRAINT attendance_records_total_hours_worked_check CHECK (((total_hours_worked >= (0)::numeric) AND (total_hours_worked <= (8)::numeric)))
);


--
-- Name: COLUMN attendance_records.morning_login_captured_image; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.attendance_records.morning_login_captured_image IS 'Base64 encoded image or file path of captured morning login photo';


--
-- Name: COLUMN attendance_records.morning_logout_captured_image; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.attendance_records.morning_logout_captured_image IS 'Base64 encoded image or file path of captured morning logout photo';


--
-- Name: COLUMN attendance_records.afternoon_login_captured_image; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.attendance_records.afternoon_login_captured_image IS 'Base64 encoded image or file path of captured afternoon login photo';


--
-- Name: COLUMN attendance_records.afternoon_logout_captured_image; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.attendance_records.afternoon_logout_captured_image IS 'Base64 encoded image or file path of captured afternoon logout photo';


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    full_name character varying(255) NOT NULL,
    "position" character varying(255),
    role character varying(20) NOT NULL,
    department_id uuid,
    employee_id character varying(50),
    monthly_salary numeric(12,2),
    is_active boolean DEFAULT true,
    email_verified boolean DEFAULT false,
    password_reset_token character varying(255),
    password_reset_expires timestamp without time zone,
    setup_token text,
    setup_token_expires timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    gender character varying(10),
    CONSTRAINT check_gender CHECK ((((gender)::text = ANY ((ARRAY['male'::character varying, 'female'::character varying])::text[])) OR (gender IS NULL))),
    CONSTRAINT users_check CHECK ((((role)::text = 'employee'::text) OR (employee_id IS NULL))),
    CONSTRAINT users_check1 CHECK ((((role)::text = 'employee'::text) OR (monthly_salary IS NULL))),
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['hr'::character varying, 'department_head'::character varying, 'employee'::character varying])::text[])))
);


--
-- Name: TABLE users; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.users IS 'System users including HR, Department Heads, and Employees';


--
-- Name: attendance_summary; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.attendance_summary AS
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
   FROM (public.users u
     JOIN public.attendance_records ar ON ((u.id = ar.user_id)))
  ORDER BY ar.date DESC;


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    action character varying(100) NOT NULL,
    table_name character varying(100),
    record_id uuid,
    old_values jsonb,
    new_values jsonb,
    ip_address inet,
    user_agent text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: benefit_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.benefit_categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: benefit_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.benefit_types (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    category_id uuid NOT NULL,
    value numeric(10,2) NOT NULL,
    frequency character varying(20) NOT NULL,
    payment_month integer,
    payment_day integer,
    is_active boolean DEFAULT true,
    is_taxable boolean DEFAULT false,
    created_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT benefit_types_check CHECK ((((frequency)::text = 'monthly'::text) OR ((payment_month IS NOT NULL) AND (payment_day IS NOT NULL)))),
    CONSTRAINT benefit_types_frequency_check CHECK (((frequency)::text = ANY ((ARRAY['monthly'::character varying, 'yearly'::character varying])::text[]))),
    CONSTRAINT benefit_types_payment_day_check CHECK (((payment_day IS NULL) OR ((payment_day >= 1) AND (payment_day <= 31)))),
    CONSTRAINT benefit_types_payment_month_check CHECK (((payment_month IS NULL) OR ((payment_month >= 1) AND (payment_month <= 12)))),
    CONSTRAINT benefit_types_value_check CHECK ((value > (0)::numeric))
);


--
-- Name: deduction_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.deduction_categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: deduction_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.deduction_payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_deduction_id uuid NOT NULL,
    payroll_period_id uuid,
    payment_amount numeric(10,2) NOT NULL,
    payment_date date NOT NULL,
    remaining_balance_after numeric(12,2) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT deduction_payments_payment_amount_check CHECK ((payment_amount > (0)::numeric)),
    CONSTRAINT deduction_payments_remaining_balance_after_check CHECK ((remaining_balance_after >= (0)::numeric))
);


--
-- Name: deduction_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.deduction_types (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    category_id uuid NOT NULL,
    is_active boolean DEFAULT true,
    created_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: departments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.departments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: TABLE departments; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.departments IS 'Organizational departments with department head assignments';


--
-- Name: employee_benefits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employee_benefits (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    benefit_type_id uuid NOT NULL,
    is_active boolean DEFAULT true,
    assigned_by uuid,
    assigned_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    removed_by uuid,
    removed_at timestamp without time zone,
    removal_reason text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT employee_benefits_check CHECK (((is_active = false) OR (removed_at IS NULL)))
);


--
-- Name: TABLE employee_benefits; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.employee_benefits IS 'Individual employee benefit assignments';


--
-- Name: employee_deductions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employee_deductions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    deduction_type_id uuid NOT NULL,
    original_amount numeric(12,2) NOT NULL,
    remaining_balance numeric(12,2) NOT NULL,
    monthly_deduction numeric(10,2) NOT NULL,
    is_active boolean DEFAULT true,
    loan_start_date date NOT NULL,
    loan_end_date date,
    last_payment_date date,
    assigned_by uuid,
    assigned_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    removed_by uuid,
    removed_at timestamp without time zone,
    removal_reason text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT employee_deductions_check CHECK ((remaining_balance <= original_amount)),
    CONSTRAINT employee_deductions_check1 CHECK (((is_active = false) OR (removed_at IS NULL))),
    CONSTRAINT employee_deductions_monthly_deduction_check CHECK ((monthly_deduction > (0)::numeric)),
    CONSTRAINT employee_deductions_original_amount_check CHECK ((original_amount > (0)::numeric)),
    CONSTRAINT employee_deductions_remaining_balance_check CHECK ((remaining_balance >= (0)::numeric))
);


--
-- Name: employee_leave_balances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employee_leave_balances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    leave_type_id uuid NOT NULL,
    remaining_days integer DEFAULT 0,
    is_unlimited boolean DEFAULT false,
    year integer NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    is_active boolean DEFAULT true,
    deleted_by uuid,
    deleted_at timestamp without time zone,
    deletion_reason text,
    reactivated_by uuid,
    reactivated_at timestamp without time zone,
    CONSTRAINT check_employee_leave_balances_soft_delete CHECK (((is_active = false) OR ((deleted_at IS NULL) AND (deleted_by IS NULL)))),
    CONSTRAINT employee_leave_balances_check CHECK (((is_unlimited = true) OR (remaining_days >= 0)))
);


--
-- Name: TABLE employee_leave_balances; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.employee_leave_balances IS 'Employee leave balances for each leave type per year';


--
-- Name: employee_summary; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.employee_summary AS
 SELECT u.id,
    u.employee_id,
    u.email,
    u.full_name,
    u."position",
    u.role,
    u.is_active,
    d.name AS department_name
   FROM (public.users u
     LEFT JOIN public.departments d ON ((u.department_id = d.id)))
  WHERE ((u.role)::text = ANY ((ARRAY['department_head'::character varying, 'employee'::character varying])::text[]));


--
-- Name: id_cards; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.id_cards (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    qr_code_data character varying(255) NOT NULL,
    qr_code_image_path character varying(500),
    id_card_image_path character varying(500),
    generated_by uuid,
    generated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    is_active boolean DEFAULT true
);


--
-- Name: kiosks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.kiosks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    location character varying(255),
    api_key character varying(128) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    ip_address character varying(45),
    last_seen_at timestamp without time zone,
    last_ip_address character varying(45),
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE kiosks; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.kiosks IS 'Registered kiosk terminals allowed to access public kiosk endpoints';


--
-- Name: COLUMN kiosks.api_key; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.kiosks.api_key IS 'Shared secret for kiosk authentication; treat as sensitive';


--
-- Name: leave_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leave_types (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    is_unlimited boolean DEFAULT false,
    default_days integer DEFAULT 0,
    is_gender_specific boolean DEFAULT false,
    applicable_gender character varying(10),
    created_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT leave_types_applicable_gender_check CHECK ((((applicable_gender)::text = ANY ((ARRAY['male'::character varying, 'female'::character varying])::text[])) OR (applicable_gender IS NULL))),
    CONSTRAINT leave_types_check CHECK (((is_unlimited = true) OR (default_days > 0)))
);


--
-- Name: leave_balance_summary; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.leave_balance_summary AS
 SELECT u.id AS user_id,
    u.employee_id,
    u.full_name AS employee_name,
    lt.name AS leave_type,
    elb.year,
    elb.remaining_days,
    elb.is_unlimited
   FROM ((public.users u
     JOIN public.employee_leave_balances elb ON ((u.id = elb.user_id)))
     JOIN public.leave_types lt ON ((elb.leave_type_id = lt.id)))
  ORDER BY u.employee_id, lt.name;


--
-- Name: leave_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leave_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    leave_type_id uuid NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    total_days integer NOT NULL,
    reason text NOT NULL,
    status character varying(30) DEFAULT 'pending_department_head'::character varying,
    department_head_approved_by uuid,
    department_head_approved_at timestamp without time zone,
    department_head_comments text,
    hr_approved_by uuid,
    hr_approved_at timestamp without time zone,
    hr_comments text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    cancelled_by uuid,
    cancelled_at timestamp without time zone,
    CONSTRAINT leave_requests_check CHECK ((start_date <= end_date)),
    CONSTRAINT leave_requests_end_date_check CHECK ((end_date >= (CURRENT_DATE - '7 days'::interval))),
    CONSTRAINT leave_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending_department_head'::character varying, 'approved_department_head'::character varying, 'approved_hr'::character varying, 'denied_department_head'::character varying, 'denied_hr'::character varying, 'cancelled'::character varying])::text[]))),
    CONSTRAINT leave_requests_total_days_check CHECK ((total_days > 0))
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    type character varying(50) NOT NULL,
    related_entity_type character varying(50),
    related_entity_id uuid,
    is_read boolean DEFAULT false,
    is_important boolean DEFAULT false,
    action_url character varying(500),
    action_text character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    read_at timestamp without time zone,
    CONSTRAINT notifications_related_entity_type_check CHECK ((((related_entity_type)::text = ANY ((ARRAY['leave_request'::character varying, 'overtime_request'::character varying, 'time_correction_request'::character varying, 'payroll_record'::character varying, 'employee'::character varying, 'department'::character varying])::text[])) OR (related_entity_type IS NULL))),
    CONSTRAINT notifications_type_check CHECK (((type)::text = ANY ((ARRAY['leave_request'::character varying, 'overtime_request'::character varying, 'time_correction'::character varying, 'payroll'::character varying, 'system'::character varying, 'info'::character varying, 'success'::character varying, 'warning'::character varying, 'error'::character varying])::text[])))
);


--
-- Name: TABLE notifications; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.notifications IS 'System notifications for users';


--
-- Name: COLUMN notifications.type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notifications.type IS 'Type of notification: leave_request, overtime_request, time_correction, payroll, system, info, success, warning, error';


--
-- Name: COLUMN notifications.related_entity_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notifications.related_entity_type IS 'Type of related entity for context: leave_request, overtime_request, time_correction_request, payroll_record, employee, department';


--
-- Name: COLUMN notifications.related_entity_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notifications.related_entity_id IS 'ID of related entity for context';


--
-- Name: COLUMN notifications.is_important; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notifications.is_important IS 'Whether this is an important/urgent notification';


--
-- Name: COLUMN notifications.action_url; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notifications.action_url IS 'URL to navigate to when notification is clicked';


--
-- Name: COLUMN notifications.action_text; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notifications.action_text IS 'Text for action button (e.g., "View Request", "Approve")';


--
-- Name: overtime_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.overtime_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    date date NOT NULL,
    requested_hours numeric(4,2) NOT NULL,
    approved_hours numeric(4,2) DEFAULT 0,
    start_time time without time zone,
    end_time time without time zone,
    reason text NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    requested_by uuid,
    approved_by uuid,
    approved_at timestamp without time zone,
    approval_notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT overtime_requests_check CHECK (((approved_hours >= (0)::numeric) AND (approved_hours <= requested_hours))),
    CONSTRAINT overtime_requests_requested_hours_check CHECK (((requested_hours > (0)::numeric) AND (requested_hours <= (12)::numeric))),
    CONSTRAINT overtime_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'denied'::character varying])::text[])))
);


--
-- Name: payroll_benefits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_benefits (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    payroll_record_id uuid NOT NULL,
    benefit_type_id uuid NOT NULL,
    benefit_name character varying(100) NOT NULL,
    benefit_category character varying(50) NOT NULL,
    benefit_amount numeric(10,2) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT payroll_benefits_benefit_amount_check CHECK ((benefit_amount > (0)::numeric))
);


--
-- Name: payroll_deductions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_deductions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    payroll_record_id uuid NOT NULL,
    deduction_type_id uuid NOT NULL,
    deduction_name character varying(100) NOT NULL,
    deduction_category character varying(50) NOT NULL,
    deduction_amount numeric(10,2) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT payroll_deductions_deduction_amount_check CHECK ((deduction_amount > (0)::numeric))
);


--
-- Name: payroll_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    payroll_period_id uuid NOT NULL,
    action character varying(50) NOT NULL,
    performed_by uuid,
    performed_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    notes text,
    CONSTRAINT payroll_history_action_check CHECK (((action)::text = ANY ((ARRAY['generated'::character varying, 'department_approved'::character varying, 'hr_approved'::character varying, 'distributed'::character varying, 'reprocessed'::character varying])::text[])))
);


--
-- Name: payroll_periods; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_periods (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    period_name character varying(50) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    total_working_days integer NOT NULL,
    total_working_hours numeric(5,2) NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying,
    generated_at timestamp without time zone,
    completed_at timestamp without time zone,
    created_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    notes text,
    CONSTRAINT payroll_periods_check CHECK ((end_date >= start_date)),
    CONSTRAINT payroll_periods_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'processing'::character varying, 'department_review'::character varying, 'hr_review'::character varying, 'approved'::character varying, 'distributed'::character varying, 'completed'::character varying])::text[]))),
    CONSTRAINT payroll_periods_total_working_days_check CHECK ((total_working_days > 0)),
    CONSTRAINT payroll_periods_total_working_hours_check CHECK ((total_working_hours > (0)::numeric))
);


--
-- Name: COLUMN payroll_periods.notes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.payroll_periods.notes IS 'Notes for payroll period, including multi-department review requests and comments from department heads';


--
-- Name: payroll_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    payroll_period_id uuid NOT NULL,
    user_id uuid NOT NULL,
    employee_name character varying(255) NOT NULL,
    employee_id_number character varying(50) NOT NULL,
    department_name character varying(255) NOT NULL,
    monthly_salary numeric(12,2) NOT NULL,
    total_worked_hours numeric(5,2) DEFAULT 0,
    total_overtime_hours numeric(5,2) DEFAULT 0,
    total_hours numeric(5,2) NOT NULL,
    gross_pay numeric(12,2) NOT NULL,
    total_benefits numeric(10,2) DEFAULT 0,
    total_deductions numeric(10,2) DEFAULT 0,
    net_pay numeric(12,2) NOT NULL,
    status character varying(30) DEFAULT 'pending'::character varying,
    department_head_id uuid,
    department_head_approved_at timestamp without time zone,
    hr_approved_at timestamp without time zone,
    distributed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    department_head_notes text,
    CONSTRAINT payroll_records_gross_pay_check CHECK ((gross_pay >= (0)::numeric)),
    CONSTRAINT payroll_records_monthly_salary_check CHECK ((monthly_salary > (0)::numeric)),
    CONSTRAINT payroll_records_net_pay_check CHECK ((net_pay >= (0)::numeric)),
    CONSTRAINT payroll_records_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved_by_department'::character varying, 'approved_by_hr'::character varying, 'hr_review_requested'::character varying, 'distributed'::character varying])::text[]))),
    CONSTRAINT payroll_records_total_hours_check CHECK ((total_hours >= (0)::numeric))
);


--
-- Name: COLUMN payroll_records.department_head_notes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.payroll_records.department_head_notes IS 'Comments or notes from department head when requesting HR review or approving payroll';


--
-- Name: schema_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schema_versions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    version character varying(20) NOT NULL,
    description text,
    applied_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: system_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.system_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    level character varying(20) NOT NULL,
    message text NOT NULL,
    context jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT system_logs_level_check CHECK (((level)::text = ANY ((ARRAY['error'::character varying, 'warn'::character varying, 'info'::character varying, 'debug'::character varying])::text[])))
);


--
-- Name: time_correction_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.time_correction_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    attendance_record_id uuid NOT NULL,
    correction_type character varying(20) NOT NULL,
    requested_time time without time zone NOT NULL,
    reason text NOT NULL,
    approved_time time without time zone,
    status character varying(20) DEFAULT 'pending'::character varying,
    approved_by uuid,
    approved_at timestamp without time zone,
    approval_comments text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT time_correction_requests_correction_type_check CHECK (((correction_type)::text = ANY ((ARRAY['morning_in'::character varying, 'morning_out'::character varying, 'afternoon_in'::character varying, 'afternoon_out'::character varying])::text[]))),
    CONSTRAINT time_correction_requests_requested_time_check CHECK (((requested_time >= '06:00:00'::time without time zone) AND (requested_time <= '20:00:00'::time without time zone))),
    CONSTRAINT time_correction_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'denied'::character varying])::text[])))
);


--
-- Name: CONSTRAINT time_correction_requests_requested_time_check ON time_correction_requests; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON CONSTRAINT time_correction_requests_requested_time_check ON public.time_correction_requests IS 'Allows time corrections between 06:00 and 20:00 to accommodate various work schedules';


--
-- Name: attendance_records attendance_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_pkey PRIMARY KEY (id);


--
-- Name: attendance_records attendance_records_user_id_date_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_user_id_date_key UNIQUE (user_id, date);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: benefit_categories benefit_categories_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.benefit_categories
    ADD CONSTRAINT benefit_categories_name_key UNIQUE (name);


--
-- Name: benefit_categories benefit_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.benefit_categories
    ADD CONSTRAINT benefit_categories_pkey PRIMARY KEY (id);


--
-- Name: benefit_types benefit_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.benefit_types
    ADD CONSTRAINT benefit_types_pkey PRIMARY KEY (id);


--
-- Name: deduction_categories deduction_categories_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deduction_categories
    ADD CONSTRAINT deduction_categories_name_key UNIQUE (name);


--
-- Name: deduction_categories deduction_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deduction_categories
    ADD CONSTRAINT deduction_categories_pkey PRIMARY KEY (id);


--
-- Name: deduction_payments deduction_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deduction_payments
    ADD CONSTRAINT deduction_payments_pkey PRIMARY KEY (id);


--
-- Name: deduction_types deduction_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deduction_types
    ADD CONSTRAINT deduction_types_pkey PRIMARY KEY (id);


--
-- Name: departments departments_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_name_key UNIQUE (name);


--
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- Name: employee_benefits employee_benefits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_benefits
    ADD CONSTRAINT employee_benefits_pkey PRIMARY KEY (id);


--
-- Name: employee_benefits employee_benefits_user_id_benefit_type_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_benefits
    ADD CONSTRAINT employee_benefits_user_id_benefit_type_id_key UNIQUE (user_id, benefit_type_id);


--
-- Name: employee_deductions employee_deductions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_deductions
    ADD CONSTRAINT employee_deductions_pkey PRIMARY KEY (id);


--
-- Name: employee_deductions employee_deductions_user_id_deduction_type_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_deductions
    ADD CONSTRAINT employee_deductions_user_id_deduction_type_id_key UNIQUE (user_id, deduction_type_id);


--
-- Name: employee_leave_balances employee_leave_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_leave_balances
    ADD CONSTRAINT employee_leave_balances_pkey PRIMARY KEY (id);


--
-- Name: employee_leave_balances employee_leave_balances_user_id_leave_type_id_year_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_leave_balances
    ADD CONSTRAINT employee_leave_balances_user_id_leave_type_id_year_key UNIQUE (user_id, leave_type_id, year);


--
-- Name: id_cards id_cards_employee_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.id_cards
    ADD CONSTRAINT id_cards_employee_id_key UNIQUE (employee_id);


--
-- Name: id_cards id_cards_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.id_cards
    ADD CONSTRAINT id_cards_pkey PRIMARY KEY (id);


--
-- Name: kiosks kiosks_api_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kiosks
    ADD CONSTRAINT kiosks_api_key_key UNIQUE (api_key);


--
-- Name: kiosks kiosks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kiosks
    ADD CONSTRAINT kiosks_pkey PRIMARY KEY (id);


--
-- Name: leave_requests leave_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_pkey PRIMARY KEY (id);


--
-- Name: leave_types leave_types_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_types
    ADD CONSTRAINT leave_types_name_key UNIQUE (name);


--
-- Name: leave_types leave_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_types
    ADD CONSTRAINT leave_types_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: overtime_requests overtime_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.overtime_requests
    ADD CONSTRAINT overtime_requests_pkey PRIMARY KEY (id);


--
-- Name: payroll_benefits payroll_benefits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_benefits
    ADD CONSTRAINT payroll_benefits_pkey PRIMARY KEY (id);


--
-- Name: payroll_deductions payroll_deductions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_deductions
    ADD CONSTRAINT payroll_deductions_pkey PRIMARY KEY (id);


--
-- Name: payroll_history payroll_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_history
    ADD CONSTRAINT payroll_history_pkey PRIMARY KEY (id);


--
-- Name: payroll_periods payroll_periods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_periods
    ADD CONSTRAINT payroll_periods_pkey PRIMARY KEY (id);


--
-- Name: payroll_records payroll_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_records
    ADD CONSTRAINT payroll_records_pkey PRIMARY KEY (id);


--
-- Name: schema_versions schema_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_versions
    ADD CONSTRAINT schema_versions_pkey PRIMARY KEY (id);


--
-- Name: schema_versions schema_versions_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_versions
    ADD CONSTRAINT schema_versions_version_key UNIQUE (version);


--
-- Name: system_logs system_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.system_logs
    ADD CONSTRAINT system_logs_pkey PRIMARY KEY (id);


--
-- Name: time_correction_requests time_correction_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.time_correction_requests
    ADD CONSTRAINT time_correction_requests_pkey PRIMARY KEY (id);


--
-- Name: time_correction_requests time_correction_requests_user_id_attendance_record_id_corre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.time_correction_requests
    ADD CONSTRAINT time_correction_requests_user_id_attendance_record_id_corre_key UNIQUE (user_id, attendance_record_id, correction_type);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_employee_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_employee_id_key UNIQUE (employee_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_attendance_records_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_attendance_records_date ON public.attendance_records USING btree (date);


--
-- Name: idx_attendance_records_user_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_attendance_records_user_date ON public.attendance_records USING btree (user_id, date);


--
-- Name: idx_attendance_records_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_attendance_records_user_id ON public.attendance_records USING btree (user_id);


--
-- Name: idx_audit_logs_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_action ON public.audit_logs USING btree (action);


--
-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at);


--
-- Name: idx_audit_logs_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);


--
-- Name: idx_kiosks_is_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_kiosks_is_active ON public.kiosks USING btree (is_active);


--
-- Name: idx_kiosks_last_seen_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_kiosks_last_seen_at ON public.kiosks USING btree (last_seen_at);


--
-- Name: idx_leave_requests_cancelled_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_leave_requests_cancelled_status ON public.leave_requests USING btree (status) WHERE ((status)::text = 'cancelled'::text);


--
-- Name: idx_leave_requests_start_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_leave_requests_start_date ON public.leave_requests USING btree (start_date);


--
-- Name: idx_leave_requests_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_leave_requests_status ON public.leave_requests USING btree (status);


--
-- Name: idx_leave_requests_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_leave_requests_user_id ON public.leave_requests USING btree (user_id);


--
-- Name: idx_notifications_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_created_at ON public.notifications USING btree (created_at);


--
-- Name: idx_notifications_is_read; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_is_read ON public.notifications USING btree (is_read);


--
-- Name: idx_notifications_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_type ON public.notifications USING btree (type);


--
-- Name: idx_notifications_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user_id ON public.notifications USING btree (user_id);


--
-- Name: idx_notifications_user_unread; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user_unread ON public.notifications USING btree (user_id, is_read) WHERE (is_read = false);


--
-- Name: idx_payroll_records_period_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payroll_records_period_id ON public.payroll_records USING btree (payroll_period_id);


--
-- Name: idx_payroll_records_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payroll_records_status ON public.payroll_records USING btree (status);


--
-- Name: idx_payroll_records_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payroll_records_user_id ON public.payroll_records USING btree (user_id);


--
-- Name: idx_system_logs_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_system_logs_created_at ON public.system_logs USING btree (created_at);


--
-- Name: idx_system_logs_level; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_system_logs_level ON public.system_logs USING btree (level);


--
-- Name: idx_users_department_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_department_id ON public.users USING btree (department_id);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_users_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_employee_id ON public.users USING btree (employee_id);


--
-- Name: idx_users_is_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_is_active ON public.users USING btree (is_active);


--
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_role ON public.users USING btree (role);


--
-- Name: benefit_categories update_benefit_categories_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_benefit_categories_updated_at BEFORE UPDATE ON public.benefit_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: benefit_types update_benefit_types_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_benefit_types_updated_at BEFORE UPDATE ON public.benefit_types FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: deduction_categories update_deduction_categories_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_deduction_categories_updated_at BEFORE UPDATE ON public.deduction_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: deduction_types update_deduction_types_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_deduction_types_updated_at BEFORE UPDATE ON public.deduction_types FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: departments update_departments_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: leave_types update_leave_types_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_leave_types_updated_at BEFORE UPDATE ON public.leave_types FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: users update_users_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: attendance_records attendance_records_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: benefit_types benefit_types_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.benefit_types
    ADD CONSTRAINT benefit_types_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.benefit_categories(id) ON DELETE CASCADE;


--
-- Name: benefit_types benefit_types_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.benefit_types
    ADD CONSTRAINT benefit_types_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: deduction_payments deduction_payments_employee_deduction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deduction_payments
    ADD CONSTRAINT deduction_payments_employee_deduction_id_fkey FOREIGN KEY (employee_deduction_id) REFERENCES public.employee_deductions(id) ON DELETE CASCADE;


--
-- Name: deduction_types deduction_types_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deduction_types
    ADD CONSTRAINT deduction_types_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.deduction_categories(id) ON DELETE CASCADE;


--
-- Name: deduction_types deduction_types_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deduction_types
    ADD CONSTRAINT deduction_types_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: employee_benefits employee_benefits_assigned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_benefits
    ADD CONSTRAINT employee_benefits_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: employee_benefits employee_benefits_benefit_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_benefits
    ADD CONSTRAINT employee_benefits_benefit_type_id_fkey FOREIGN KEY (benefit_type_id) REFERENCES public.benefit_types(id) ON DELETE CASCADE;


--
-- Name: employee_benefits employee_benefits_removed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_benefits
    ADD CONSTRAINT employee_benefits_removed_by_fkey FOREIGN KEY (removed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: employee_benefits employee_benefits_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_benefits
    ADD CONSTRAINT employee_benefits_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: employee_deductions employee_deductions_assigned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_deductions
    ADD CONSTRAINT employee_deductions_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: employee_deductions employee_deductions_deduction_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_deductions
    ADD CONSTRAINT employee_deductions_deduction_type_id_fkey FOREIGN KEY (deduction_type_id) REFERENCES public.deduction_types(id) ON DELETE CASCADE;


--
-- Name: employee_deductions employee_deductions_removed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_deductions
    ADD CONSTRAINT employee_deductions_removed_by_fkey FOREIGN KEY (removed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: employee_deductions employee_deductions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_deductions
    ADD CONSTRAINT employee_deductions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: employee_leave_balances employee_leave_balances_leave_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_leave_balances
    ADD CONSTRAINT employee_leave_balances_leave_type_id_fkey FOREIGN KEY (leave_type_id) REFERENCES public.leave_types(id) ON DELETE CASCADE;


--
-- Name: employee_leave_balances employee_leave_balances_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_leave_balances
    ADD CONSTRAINT employee_leave_balances_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: employee_leave_balances fk_employee_leave_balances_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_leave_balances
    ADD CONSTRAINT fk_employee_leave_balances_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: employee_leave_balances fk_employee_leave_balances_reactivated_by; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_leave_balances
    ADD CONSTRAINT fk_employee_leave_balances_reactivated_by FOREIGN KEY (reactivated_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: leave_requests fk_leave_requests_cancelled_by; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT fk_leave_requests_cancelled_by FOREIGN KEY (cancelled_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: id_cards id_cards_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.id_cards
    ADD CONSTRAINT id_cards_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: id_cards id_cards_generated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.id_cards
    ADD CONSTRAINT id_cards_generated_by_fkey FOREIGN KEY (generated_by) REFERENCES public.users(id);


--
-- Name: leave_requests leave_requests_department_head_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_department_head_approved_by_fkey FOREIGN KEY (department_head_approved_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: leave_requests leave_requests_hr_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_hr_approved_by_fkey FOREIGN KEY (hr_approved_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: leave_requests leave_requests_leave_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_leave_type_id_fkey FOREIGN KEY (leave_type_id) REFERENCES public.leave_types(id) ON DELETE CASCADE;


--
-- Name: leave_requests leave_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: overtime_requests overtime_requests_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.overtime_requests
    ADD CONSTRAINT overtime_requests_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: overtime_requests overtime_requests_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.overtime_requests
    ADD CONSTRAINT overtime_requests_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: overtime_requests overtime_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.overtime_requests
    ADD CONSTRAINT overtime_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: payroll_benefits payroll_benefits_benefit_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_benefits
    ADD CONSTRAINT payroll_benefits_benefit_type_id_fkey FOREIGN KEY (benefit_type_id) REFERENCES public.benefit_types(id) ON DELETE CASCADE;


--
-- Name: payroll_benefits payroll_benefits_payroll_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_benefits
    ADD CONSTRAINT payroll_benefits_payroll_record_id_fkey FOREIGN KEY (payroll_record_id) REFERENCES public.payroll_records(id) ON DELETE CASCADE;


--
-- Name: payroll_deductions payroll_deductions_deduction_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_deductions
    ADD CONSTRAINT payroll_deductions_deduction_type_id_fkey FOREIGN KEY (deduction_type_id) REFERENCES public.deduction_types(id) ON DELETE CASCADE;


--
-- Name: payroll_deductions payroll_deductions_payroll_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_deductions
    ADD CONSTRAINT payroll_deductions_payroll_record_id_fkey FOREIGN KEY (payroll_record_id) REFERENCES public.payroll_records(id) ON DELETE CASCADE;


--
-- Name: payroll_history payroll_history_payroll_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_history
    ADD CONSTRAINT payroll_history_payroll_period_id_fkey FOREIGN KEY (payroll_period_id) REFERENCES public.payroll_periods(id) ON DELETE CASCADE;


--
-- Name: payroll_history payroll_history_performed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_history
    ADD CONSTRAINT payroll_history_performed_by_fkey FOREIGN KEY (performed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: payroll_periods payroll_periods_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_periods
    ADD CONSTRAINT payroll_periods_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: payroll_records payroll_records_department_head_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_records
    ADD CONSTRAINT payroll_records_department_head_id_fkey FOREIGN KEY (department_head_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: payroll_records payroll_records_payroll_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_records
    ADD CONSTRAINT payroll_records_payroll_period_id_fkey FOREIGN KEY (payroll_period_id) REFERENCES public.payroll_periods(id) ON DELETE CASCADE;


--
-- Name: payroll_records payroll_records_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_records
    ADD CONSTRAINT payroll_records_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: time_correction_requests time_correction_requests_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.time_correction_requests
    ADD CONSTRAINT time_correction_requests_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: time_correction_requests time_correction_requests_attendance_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.time_correction_requests
    ADD CONSTRAINT time_correction_requests_attendance_record_id_fkey FOREIGN KEY (attendance_record_id) REFERENCES public.attendance_records(id) ON DELETE CASCADE;


--
-- Name: time_correction_requests time_correction_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.time_correction_requests
    ADD CONSTRAINT time_correction_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: users users_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);


--
-- PostgreSQL database dump complete
--

\unrestrict M2afX67hs6H3Tw6Dss1om9OUh79SBUf1CzeqpezS1p57ZN2QldpJMoigpGPvOFe

