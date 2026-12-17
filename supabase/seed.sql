-- Fictional sample workspace for local Supabase.
-- 33 invented candidates. Do not paste a real tracker export here.
-- Generated for as-of 2026-12-16 (Australia/Perth). DOT dates and last-call
-- flags are absolute, so re-run scripts/render-sql.ts if you need them
-- recent again. The app's no-Supabase preview rebuilds dates from today.

insert into tenants (id, name, slug, pack_destination_email)
values ('11111111-1111-4111-8111-111111111111', 'Demo Company', 'demo', 'hello@cobbabot.com.au');

insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-111111111111', 'Harper Quinn', 'Active', 'Avery Cole', 'Client A', 'Client A', 'MC Road Train Driver', 'Site A', '2:1', '2026-12-08', 50.5, 86.86, 'Site allowance', 'M', 'harper.quinn@example.com', '0400000001', '21 Example Road, Perth WA 6000', 'Pat Sample, 0499000001', '1979-02-15', '2026-12-16', 'Avery Cole', 'Confirmed the start date and asked for the licence photo.', null, null, '2026-12-15T06:30:00+08:00', 'JA-1001', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'YES', 'YES', 'N/A', 'N/A', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-111111111111', 'Elliot Marsh', 'Active', 'Avery Cole', 'Client A', 'Client A', 'MC Road Train Driver', 'Site A', '2:1', '2026-12-15', 53, 91.16, 'Site allowance', 'L', 'elliot.marsh@example.com', '0400000002', '22 Example Road, Perth WA 6000', 'Pat Sample, 0499000002', '1980-03-15', '2026-12-16', 'Avery Cole', 'Replied to the morning text. Documents coming today.', null, null, '2026-12-15T06:30:00+08:00', 'JA-1002', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'YES', 'YES', 'N/A', 'N/A', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-111111111111', 'Sienna Blake', 'Active', 'Avery Cole', 'Client A', 'Client A', 'MC Road Train Driver', 'Site A', '4:2', '2026-12-18', 55.5, 95.46, 'Site allowance, travel', 'XL', 'sienna.blake@example.com', '0400000003', '23 Example Road, Perth WA 6000', 'Pat Sample, 0499000003', '1981-04-15', '2026-12-16', 'Avery Cole', 'Booked the medical for tomorrow morning.', null, null, '2026-12-15T06:30:00+08:00', 'JA-1003', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'YES', 'YES', 'N/A', 'N/A', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000004', '11111111-1111-4111-8111-111111111111', 'Noah Perrin', 'Active', 'Morgan Hale', 'Client A', 'Client A', 'MC Road Train Driver', 'Site A', '2:1', '2027-01-06', 58, 99.76, 'Site allowance', '2XL', 'noah.perrin@example.com', '0400000004', '24 Example Road, Perth WA 6000', 'Pat Sample, 0499000004', '1982-05-15', '2026-12-16', 'Morgan Hale', 'Left a voicemail about the second reference.', null, null, '2026-12-15T06:30:00+08:00', 'JA-1004', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'YES', 'YES', 'N/A', 'N/A', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000005', '11111111-1111-4111-8111-111111111111', 'Maya Okada', 'Active', 'Morgan Hale', 'Client A', 'Client A', 'MC Road Train Driver', 'Site A', '2:1', '2026-12-22', 60.5, 104.06, 'Site allowance', 'S', 'maya.okada@example.com', '0400000005', '25 Example Road, Perth WA 6000', 'Pat Sample, 0499000005', '1983-06-15', '2026-12-16', 'Morgan Hale', 'Candidate asked to move the induction to next week.', null, null, '2026-12-15T06:30:00+08:00', 'JA-1005', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'YES', 'YES', 'N/A', 'N/A', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000006', '11111111-1111-4111-8111-111111111111', 'Luca Ferris', 'Active', 'Avery Cole', 'Client A', 'Client A', 'MC Road Train Driver', 'Site A', '4:2', '2026-12-11', 63, 108.36, 'Site allowance, travel', 'M', 'luca.ferris@example.com', '0400000006', '26 Example Road, Perth WA 6000', 'Pat Sample, 0499000006', '1984-07-15', '2026-12-16', 'Avery Cole', 'Chased the police check receipt.', null, null, null, 'JA-1006', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'NO', 'YES', 'N/A', 'N/A', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000007', '11111111-1111-4111-8111-111111111111', 'Freya Dalton', 'Active', 'Avery Cole', 'Client A', 'Client A', 'MC Road Train Driver', 'Site A', '2:1', '2027-01-13', 65.5, 112.66, 'Site allowance', 'L', 'freya.dalton@example.com', '0400000007', '27 Example Road, Perth WA 6000', 'Pat Sample, 0499000007', '1985-08-15', '2026-12-16', 'Avery Cole', 'Site form sent back unsigned.', null, null, null, 'JA-1007', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'NO', 'NO', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'YES', 'YES', 'NO', 'YES', 'N/A', 'N/A', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000008', '11111111-1111-4111-8111-111111111111', 'Hugo Nguyen', 'Active', 'Morgan Hale', 'Client A', 'Client A', 'MC Road Train Driver', 'Site A', '8:6', null, 48, 82.56, 'Site allowance, travel', 'XL', 'hugo.nguyen@example.com', '0400000008', '28 Example Road, Perth WA 6000', 'Pat Sample, 0499000008', '1986-09-15', '2026-12-16', 'Morgan Hale', 'PPE size confirmed. Shirt is a large.', null, null, null, 'JA-1008', 'YES', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'NO', 'NO', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'N/A', 'NO', 'NO', 'NO', 'NO', 'N/A', 'N/A', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000009', '11111111-1111-4111-8111-111111111111', 'Isla Moretti', 'Active', 'Avery Cole', 'Client B', 'Client B', 'Dump Truck Operator', 'Site B', '2:1', '2026-12-04', 50.5, 86.86, 'Site allowance', '2XL', 'isla.moretti@example.com', '0400000009', '29 Example Road, Perth WA 6000', 'Pat Sample, 0499000009', '1987-10-15', '2026-12-16', 'Avery Cole', 'Waiting on the lab result before the pack can go.', null, null, null, 'JA-1009', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'NO', 'NO', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'NO', 'NO', 'NO', null, 'YES', 'NO', 'NO', 'N/A', 'NO', 'NO', 'YES', 'NO', 'NO', 'NO', 'YES', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000010', '11111111-1111-4111-8111-111111111111', 'Felix Adeyemi', 'Active', 'Avery Cole', 'Client B', 'Client B', 'Fixed Plant Operator', 'Site C', '4:2', '2026-12-09', 53, 91.16, 'Site allowance, travel', 'S', 'felix.adeyemi@example.com', '0400000010', '30 Example Road, Perth WA 6000', 'Pat Sample, 0499000010', '1988-11-15', '2026-12-16', 'Avery Cole', 'Asked for a clearer photo of the white card.', null, null, null, 'JA-1010', 'YES', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'NO', 'NO', 'NO', null, 'NO', 'NO', 'NO', 'N/A', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000011', '11111111-1111-4111-8111-111111111111', 'Clara Voss', 'Active', 'Morgan Hale', 'Client B', 'Client B', 'MC Road Train Driver', 'Site C', '2:1', '2027-01-15', 55.5, 95.46, 'Site allowance', 'M', 'clara.voss@example.com', '0400000011', '31 Example Road, Perth WA 6000', 'Pat Sample, 0499000011', '1989-12-15', '2026-12-16', 'Morgan Hale', 'Reference one answered. Reference two has not.', null, '2027-06-14', null, 'JA-1011', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'NO', 'NO', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'NO', 'NO', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'NO', 'YES', 'NO', 'YES', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000012', '11111111-1111-4111-8111-111111111111', 'Jonah Pike', 'ON HOLD', 'Avery Cole', 'Client B', 'Client B', 'Loader Operator', 'Site D', '4:2', '2026-12-02', 58, 99.76, 'Site allowance, travel', 'L', 'jonah.pike@example.com', '0400000012', '32 Example Road, Perth WA 6000', 'Pat Sample, 0499000012', '1990-01-15', '2026-12-16', 'Avery Cole', 'Put the mobe on hold at the client''s request.', null, null, null, 'JA-1012', 'YES', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'YES', 'YES', null, null, null, null, null, 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'NO', 'NO', 'NO', null, 'NO', 'NO', 'NO', 'N/A', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000013', '11111111-1111-4111-8111-111111111111', 'Eden Cho', 'Active', 'Morgan Hale', 'Client B', 'Client B', 'All-round Operator', 'Site E', '2:1', '2026-11-28', 60.5, 104.06, 'Site allowance', 'XL', 'eden.cho@example.com', '0400000013', '33 Example Road, Perth WA 6000', 'Pat Sample, 0499000013', '1991-02-15', '2026-12-16', 'Morgan Hale', 'Flight details resent after the app login failed.', '2026-11-01', null, null, 'JA-1013', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000014', '11111111-1111-4111-8111-111111111111', 'Miles Hart', 'Active', 'Avery Cole', 'Client B', 'Client B', 'Production Loader Operator', 'Site F', '8:6', '2027-01-07', 63, 108.36, 'Site allowance, travel', '2XL', 'miles.hart@example.com', '0400000014', '34 Example Road, Perth WA 6000', 'Pat Sample, 0499000014', '1992-03-15', '2026-12-16', 'Avery Cole', 'Candidate is on a course until Friday.', null, null, null, 'JA-1014', 'YES', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'YES', 'NO', 'NO', 'YES', 'YES', null, 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'NO', 'NO', 'NO', null, 'NO', 'NO', 'NO', 'N/A', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000015', '11111111-1111-4111-8111-111111111111', 'Nora Belanger', 'Active', 'Avery Cole', 'Client B', 'Client B', 'MC Road Train Driver', 'Site G', '2:1', '2026-12-19', 65.5, 112.66, 'Site allowance', 'S', 'nora.belanger@example.com', '0400000015', '35 Example Road, Perth WA 6000', 'Pat Sample, 0499000015', '1993-04-15', '2026-12-16', 'Avery Cole', 'DOT receipt is older than a month. Needs a new check.', null, '2027-06-14', null, 'JA-1015', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'NO', 'NO', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'NO', 'NO', 'NO', 'YES', 'YES', 'NO', 'YES', 'YES', 'NO', 'YES', 'YES', 'NO', 'NO', 'NO', 'YES', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000016', '11111111-1111-4111-8111-111111111111', 'Theo Lang', 'ON HOLD', 'Morgan Hale', 'Client B', 'Client B', 'MC Road Train Driver', 'Site H', '4:2', null, 48, 82.56, 'Site allowance, travel', 'M', 'theo.lang@example.com', '0400000016', '36 Example Road, Perth WA 6000', 'Pat Sample, 0499000016', '1978-05-15', '2026-12-16', 'Morgan Hale', 'Happy with the roster. Start stands.', null, '2027-06-14', null, 'JA-1016', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'NO', 'NO', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000017', '11111111-1111-4111-8111-111111111111', 'Oscar Ibarra', 'Active', 'Avery Cole', 'Client C', 'Client C', 'MC Road Train Driver', 'Site I', '2:1', '2026-12-10', 50.5, 86.86, 'Site allowance', 'L', 'oscar.ibarra@example.com', '0400000017', '37 Example Road, Perth WA 6000', 'Pat Sample, 0499000017', '1979-06-15', '2026-12-16', 'Avery Cole', 'No answer this morning. Text queued for 7am.', null, '2027-06-14', null, 'JA-1017', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, 'NO', 'NO', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000018', '11111111-1111-4111-8111-111111111111', 'Lila Mensah', 'Active', 'Avery Cole', 'Client C', 'Client C', 'MC Road Train Driver', 'Site I', '4:2', '2026-12-12', 53, 91.16, 'Site allowance, travel', 'XL', 'lila.mensah@example.com', '0400000018', '38 Example Road, Perth WA 6000', 'Pat Sample, 0499000018', '1980-07-15', '2026-12-15', 'Avery Cole', 'Medical clinic confirmed the booking.', null, '2027-06-14', null, 'JA-1018', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, 'NO', 'NO', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000019', '11111111-1111-4111-8111-111111111111', 'Caleb Frost', 'ON HOLD', 'Morgan Hale', 'Client C', 'Client C', 'MC Road Train Driver', 'Site J', '8:6', '2026-12-01', 55.5, 95.46, 'Site allowance, travel', '2XL', 'caleb.frost@example.com', '0400000019', '39 Example Road, Perth WA 6000', 'Pat Sample, 0499000019', '1981-08-15', '2026-12-15', 'Morgan Hale', 'Client asked for one more ticket before site access.', null, null, null, 'JA-1019', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'NO', 'NO', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000020', '11111111-1111-4111-8111-111111111111', 'Anika Rahman', 'ON HOLD', 'Avery Cole', 'Client C', 'Client C', 'MC Road Train Driver', 'Site K', '2:1', '2027-01-11', 58, 99.76, 'Site allowance', 'S', 'anika.rahman@example.com', '0400000020', '40 Example Road, Perth WA 6000', 'Pat Sample, 0499000020', '1982-09-15', '2026-12-15', 'Avery Cole', 'Explained the pack list. Will upload tonight.', null, null, null, 'JA-1020', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'NO', 'NO', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, 'NO', 'NO', 'NO', 'NO', 'YES', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'YES', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000021', '11111111-1111-4111-8111-111111111111', 'Patrick Doyle', 'Active', 'Morgan Hale', 'Client C', 'Client C', 'MC Road Train Driver', 'Site L', '2:1', '2026-12-14', 60.5, 104.06, 'Site allowance', 'M', 'patrick.doyle@example.com', '0400000021', '41 Example Road, Perth WA 6000', 'Pat Sample, 0499000021', '1983-10-15', '2026-12-15', 'Morgan Hale', 'Second referee asked us to call after 3pm.', '2026-12-10', '2027-06-14', null, 'JA-1021', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000022', '11111111-1111-4111-8111-111111111111', 'Willa Santos', 'Active', 'Avery Cole', 'Client C', 'Client C', 'MC Road Train Driver', 'Site L', '4:2', '2026-12-21', 63, 108.36, 'Site allowance, travel', 'L', 'willa.santos@example.com', '0400000022', '42 Example Road, Perth WA 6000', 'Pat Sample, 0499000022', '1984-11-15', '2026-12-15', 'Avery Cole', 'Induction link opened. Not finished yet.', null, null, null, 'JA-1022', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'NO', 'NO', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'YES', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000023', '11111111-1111-4111-8111-111111111111', 'Rowan Hale', 'Active', 'Morgan Hale', 'Client E', 'Client E', 'Dump Truck Operator', 'Site M', '2:1', '2026-12-07', 65.5, 112.66, 'Site allowance', 'XL', 'rowan.hale@example.com', '0400000023', '43 Example Road, Perth WA 6000', 'Pat Sample, 0499000023', '1985-12-15', '2026-12-14', 'Morgan Hale', 'Payroll details checked and filed.', '2026-12-10', null, null, 'JA-1023', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000024', '11111111-1111-4111-8111-111111111111', 'Esme Carter', 'Active', 'Avery Cole', 'Client E', 'Client E', 'Fixed Plant Operator', 'Site M', '4:2', '2026-12-17', 48, 82.56, 'Site allowance, travel', '2XL', 'esme.carter@example.com', '0400000024', '44 Example Road, Perth WA 6000', 'Pat Sample, 0499000024', '1986-01-15', '2026-12-14', 'Avery Cole', 'Requested a new national police check.', '2026-12-10', null, null, 'JA-1024', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000025', '11111111-1111-4111-8111-111111111111', 'Declan Brooks', 'Active', 'Morgan Hale', 'Client E', 'Client E', 'Dump Truck Operator', 'Site N', '2:1', '2027-01-04', 50.5, 86.86, 'Site allowance', 'S', 'declan.brooks@example.com', '0400000025', '45 Example Road, Perth WA 6000', 'Pat Sample, 0499000025', '1987-02-15', '2026-12-14', 'Morgan Hale', 'All clear to travel. Waiting on one form.', '2026-12-10', null, '2026-12-15T06:30:00+08:00', 'JA-1025', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000026', '11111111-1111-4111-8111-111111111111', 'Priya Nair', 'Active', 'Avery Cole', 'Client E', 'Client E', 'All-round Operator', 'Site N', '2:1', '2026-12-05', 53, 91.16, 'Site allowance', 'M', 'priya.nair@example.com', '0400000026', '46 Example Road, Perth WA 6000', 'Pat Sample, 0499000026', '1988-03-15', '2026-12-09', 'Avery Cole', 'Called about the fitness-to-drive appointment.', '2026-12-10', null, null, 'JA-1026', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000027', '11111111-1111-4111-8111-111111111111', 'Callum Wright', 'ON HOLD', 'Morgan Hale', 'Client E', 'Client E', 'MC Road Train Driver', 'Site O', '8:6', '2026-12-03', 55.5, 95.46, 'Site allowance, travel', 'L', 'callum.wright@example.com', '0400000027', '47 Example Road, Perth WA 6000', 'Pat Sample, 0499000027', '1989-04-15', '2026-12-09', 'Morgan Hale', 'On hold while the client confirms the roster.', null, null, null, 'JA-1027', 'YES', 'YES', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'YES', 'NO', 'NO', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000028', '11111111-1111-4111-8111-111111111111', 'Nina Kowalski', 'Active', 'Avery Cole', 'Client E', 'Client E', 'Production Loader Operator', 'Site P', '2:1', '2027-01-18', 58, 99.76, 'Site allowance', 'XL', 'nina.kowalski@example.com', '0400000028', '48 Example Road, Perth WA 6000', 'Pat Sample, 0499000028', '1990-05-15', '2026-12-09', 'Avery Cole', 'Sent the village rules form again.', '2026-12-10', null, null, 'JA-1028', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000029', '11111111-1111-4111-8111-111111111111', 'Jasper Holt', 'Active', 'Morgan Hale', 'Client E', 'Client E', 'Dozer Operator', 'Site P', '4:2', '2026-12-20', 60.5, 104.06, 'Site allowance, travel', '2XL', 'jasper.holt@example.com', '0400000029', '49 Example Road, Perth WA 6000', 'Pat Sample, 0499000029', '1991-06-15', '2026-12-10', 'Morgan Hale', 'Licence classes match the role.', '2026-12-10', null, null, 'JA-1029', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'YES', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000030', '11111111-1111-4111-8111-111111111111', 'Amina Diallo', 'Active', 'Avery Cole', 'Client D', 'Client D', 'Loader Operator', 'Site Q', '2:1', '2026-12-13', 63, 108.36, 'Site allowance', 'S', 'amina.diallo@example.com', '0400000030', '50 Example Road, Perth WA 6000', 'Pat Sample, 0499000030', '1992-07-15', '2026-12-10', 'Avery Cole', 'Asked for emergency contact details.', null, null, null, 'JA-1030', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'NO', 'NO', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'NO', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000031', '11111111-1111-4111-8111-111111111111', 'Lewis Grant', 'Active', 'Morgan Hale', 'Client D', 'Client D', 'Fixed Plant Operator', 'Site Q', '4:2', '2027-01-09', 65.5, 112.66, 'Site allowance, travel', 'M', 'lewis.grant@example.com', '0400000031', '51 Example Road, Perth WA 6000', 'Pat Sample, 0499000031', '1993-08-15', '2026-11-30', 'Morgan Hale', 'Start date moved to the new year.', '2026-12-10', null, '2026-12-15T06:30:00+08:00', 'JA-1031', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000032', '11111111-1111-4111-8111-111111111111', 'Tessa Byrne', 'Active', 'Avery Cole', 'Client D', 'Client D', 'Dump Truck Operator', 'Site Q', '2:1', '2026-12-06', 48, 82.56, 'Site allowance', 'L', 'tessa.byrne@example.com', '0400000032', '52 Example Road, Perth WA 6000', 'Pat Sample, 0499000032', '1978-09-15', '2026-11-20', 'Avery Cole', 'Short call. Will finish the site forms tonight.', null, null, null, 'JA-1032', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'NO', null, null, null, null, null, null, null, null, null, null, null, 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'NO', 'NO', 'NO', null, 'YES', 'YES', 'YES', 'N/A', 'NO', 'YES', 'YES', 'NO', 'YES', 'NO', 'YES', 'NO');
insert into candidates (id, tenant_id, full_name, mobe_status, consultant, client, client_dashboard, position, site, roster, start_date, pay_rate, charge_rate, allowances, ppe_size, email, mobile, address, emergency_contact, date_of_birth, last_call_on, last_call_by, last_call_note, dot_checked_on, fitness_to_drive_expiry, pack_sent_at, jobadder_id, registration_form, letter_of_offer, employment_contract, astute_payroll, atd, whs_handbook, reference_1, reference_2, site_specific_forms, site_inductions, client_site_access_approval, mlg_ced, mlg_online_inductions, evolution_health_declaration, gold_fields_health_declaration, gold_fields_site_access, norton_induction, norton_medical_declaration, westgold_fm015, westgold_fm143, wapol_e18, hamptons_contractor_details, hamptons_genesis, nsr_cdo, nsr_declaration_pending_npc, nsr_ohs001b, nsr_site_access_medical, nsr_medical_questionnaire, sigm_site_access, sigm_visitors, fm077, fm022, gra_ohs_fm097, sig_esd_fm111, empl_adm_frm_001, empl_adm_frm_003, obm_hse_frm_011, obm_hlt_frm_001, obm_hse_frm_020, obm_hse_frm_035, obm_statutory_declaration, site_008a, hs_009, hs_055, nto_site_access, nap_privacy_consent, ncchc_consent, aboriginal_land_rules, mrl_medical_declaration, commonwealth_stat_dec, inx_company_change, sb_hr_form_004, sb_hr_form_001, statutory_declaration_wa, bcn_adm_frm_1203, bcn_whs_frm_0015, frm_s_vau_co_45, winyama_onboarding, jws_medical_declaration, jws_myleave, jws_new_staff, jws_uniform, mlg_labour_hire_table, medical_booking, medical_results, lab_das, fitness_to_drive, tickets_and_licences, white_card, drivers_licence, wa_fatigue, dot_check, passport_birth_certificate, pid_headshot, npc_stat_dec, vevo_check, ppe_issued, travel_flights_accommodation, mobilisation_pack_sent) values ('22222222-2222-4222-8222-000000000033', '11111111-1111-4111-8111-111111111111', 'Soren Pell', 'Active', 'Riley Chen', 'Client F', 'Client F', 'Dump Truck Operator', 'Site R', '2:1', '2026-12-23', 50.5, 86.86, 'Site allowance', 'XL', 'soren.pell@example.com', '0400000033', '53 Example Road, Perth WA 6000', 'Pat Sample, 0499000033', '1979-10-15', '2026-12-08', 'Riley Chen', 'Confirmed shirt and boot size for the store.', null, null, null, 'JA-1033', 'YES', 'YES', 'YES', 'YES', 'YES', 'YES', 'NO', 'NO', 'YES', 'YES', 'YES', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'YES', null, null, null, null, null, 'NO', 'NO', 'YES', null, 'YES', 'YES', 'YES', 'N/A', 'NO', 'YES', 'YES', 'NO', 'YES', 'YES', 'YES', 'YES');

insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000001', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001', 'Greer Fong',
    '2026-12-14T02:15:00+08:00', 'Supervisor', 'Desert Plant Hire',
    '0488100010', 'greer.fong@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=1'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000002', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001', 'Ned Ito',
    '2026-12-13T03:15:00+08:00', 'Site superintendent', 'West Coast Drilling',
    '0488100011', 'ned.ito@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=2'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000003', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000002', 'Jules Kapoor',
    '2026-12-12T02:15:00+08:00', 'Supervisor', 'West Coast Drilling',
    '0488100020', 'jules.kapoor@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=3'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000004', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000002', 'Reese Novak',
    '2026-12-11T03:15:00+08:00', 'Site superintendent', 'Spinifex Maintenance',
    '0488100021', 'reese.novak@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=4'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000005', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000003', 'Marlow Park',
    '2026-12-10T02:15:00+08:00', 'Supervisor', 'Spinifex Maintenance',
    '0488100030', 'marlow.park@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=5'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000006', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000003', 'Val Sato',
    '2026-12-09T03:15:00+08:00', 'Site superintendent', 'Harbour Logistics',
    '0488100031', 'val.sato@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=6'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000007', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000004', 'Perry Unger',
    '2026-12-08T02:15:00+08:00', 'Supervisor', 'Harbour Logistics',
    '0488100040', 'perry.unger@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=7'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000008', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000004', 'Arden Xu',
    '2026-12-07T03:15:00+08:00', 'Site superintendent', 'Range Civil',
    '0488100041', 'arden.xu@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=8'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000009', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000005', 'Tate Zimmerman',
    '2026-12-15T02:15:00+08:00', 'Supervisor', 'Range Civil',
    '0488100050', 'tate.zimmerman@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=9'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000010', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000005', 'Drew Costa',
    '2026-12-14T03:15:00+08:00', 'Site superintendent', 'Open Cut Services',
    '0488100051', 'drew.costa@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=10'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000011', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000006', 'Yves Ellis',
    '2026-12-13T02:15:00+08:00', 'Supervisor', 'Open Cut Services',
    '0488100060', 'yves.ellis@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=11'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000012', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000006', 'Indigo Huang',
    '2026-12-12T03:15:00+08:00', 'Site superintendent', 'Workshop Nine',
    '0488100061', 'indigo.huang@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=12'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000013', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000007', 'Casey Jensen',
    '2026-12-11T02:15:00+08:00', 'Supervisor', 'Workshop Nine',
    '0488100070', 'casey.jensen@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=13'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000014', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000007', 'Lane Meyer',
    '2026-12-10T03:15:00+08:00', 'Site superintendent', 'Northern Workshops',
    '0488100071', 'lane.meyer@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=14'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000015', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000021', 'Greer Borges',
    '2026-12-09T02:15:00+08:00', 'Supervisor', 'Desert Plant Hire',
    '0488100210', 'greer.borges@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=15'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000016', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000021', 'Ned Ellis',
    '2026-12-08T03:15:00+08:00', 'Site superintendent', 'West Coast Drilling',
    '0488100211', 'ned.ellis@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=16'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000017', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000023', 'Marlow Lombardi',
    '2026-12-07T02:15:00+08:00', 'Supervisor', 'Spinifex Maintenance',
    '0488100230', 'marlow.lombardi@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=17'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000018', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000023', 'Val Okonkwo',
    '2026-12-15T03:15:00+08:00', 'Site superintendent', 'Harbour Logistics',
    '0488100231', 'val.okonkwo@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=18'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000019', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000024', 'Perry Quint',
    '2026-12-14T02:15:00+08:00', 'Supervisor', 'Harbour Logistics',
    '0488100240', 'perry.quint@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=19'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000020', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000024', 'Arden Tran',
    '2026-12-13T03:15:00+08:00', 'Site superintendent', 'Range Civil',
    '0488100241', 'arden.tran@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=20'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000021', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000025', 'Tate Vega',
    '2026-12-12T02:15:00+08:00', 'Supervisor', 'Range Civil',
    '0488100250', 'tate.vega@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=21'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000022', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000025', 'Drew Young',
    '2026-12-11T03:15:00+08:00', 'Site superintendent', 'Open Cut Services',
    '0488100251', 'drew.young@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=22'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000023', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000026', 'Yves Abbott',
    '2026-12-10T02:15:00+08:00', 'Supervisor', 'Open Cut Services',
    '0488100260', 'yves.abbott@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=23'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000024', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000026', 'Indigo Duarte',
    '2026-12-09T03:15:00+08:00', 'Site superintendent', 'Workshop Nine',
    '0488100261', 'indigo.duarte@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=24'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000025', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000028', 'Hayden Kapoor',
    '2026-12-08T02:15:00+08:00', 'Supervisor', 'Northern Workshops',
    '0488100280', 'hayden.kapoor@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=25'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000026', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000028', 'Oakley Novak',
    '2026-12-07T03:15:00+08:00', 'Site superintendent', 'Bulk Fleet Co',
    '0488100281', 'oakley.novak@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=26'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000027', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000029', 'Kerry Park',
    '2026-12-15T02:15:00+08:00', 'Supervisor', 'Bulk Fleet Co',
    '0488100290', 'kerry.park@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=27'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000028', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000029', 'Shay Sato',
    '2026-12-14T03:15:00+08:00', 'Site superintendent', 'Pilbara Haulage',
    '0488100291', 'shay.sato@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=28'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000029', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000031', 'Reese Zimmerman',
    '2026-12-13T02:15:00+08:00', 'Supervisor', 'Desert Plant Hire',
    '0488100310', 'reese.zimmerman@example.com', 'Direct supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=29'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000030', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000031', 'Blair Costa',
    '2026-12-12T03:15:00+08:00', 'Site superintendent', 'West Coast Drilling',
    '0488100311', 'blair.costa@example.com', 'Site supervisor',
    'Mar 2023 to Aug 2025', 'Yes', '5',
    '5', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=30'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000031', '11111111-1111-4111-8111-111111111111', null, 'Blair Kapoor',
    '2026-11-26T04:00:00+08:00', 'Supervisor', 'Pilbara Haulage',
    '0488100800', 'blair.kapoor@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=31'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000032', '11111111-1111-4111-8111-111111111111', null, 'Ned Sato',
    '2026-11-25T04:00:00+08:00', 'Site superintendent', 'West Coast Drilling',
    '0488100811', 'ned.sato@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=32'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000033', '11111111-1111-4111-8111-111111111111', null, 'Jules Unger',
    '2026-11-24T04:00:00+08:00', 'Supervisor', 'West Coast Drilling',
    '0488100820', 'jules.unger@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=33'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000034', '11111111-1111-4111-8111-111111111111', null, 'Val Costa',
    '2026-11-23T04:00:00+08:00', 'Site superintendent', 'Harbour Logistics',
    '0488100831', 'val.costa@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=34'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000035', '11111111-1111-4111-8111-111111111111', null, 'Perry Ellis',
    '2026-11-22T04:00:00+08:00', 'Supervisor', 'Harbour Logistics',
    '0488100840', 'perry.ellis@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=35'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000036', '11111111-1111-4111-8111-111111111111', null, 'Drew Meyer',
    '2026-11-21T04:00:00+08:00', 'Site superintendent', 'Open Cut Services',
    '0488100851', 'drew.meyer@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=36'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000037', '11111111-1111-4111-8111-111111111111', null, 'Yves Okonkwo',
    '2026-11-20T04:00:00+08:00', 'Supervisor', 'Open Cut Services',
    '0488100860', 'yves.okonkwo@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=37'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000038', '11111111-1111-4111-8111-111111111111', null, 'Lane Walsh',
    '2026-11-19T04:00:00+08:00', 'Site superintendent', 'Northern Workshops',
    '0488100871', 'lane.walsh@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=38'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000039', '11111111-1111-4111-8111-111111111111', null, 'Hayden Young',
    '2026-11-18T04:00:00+08:00', 'Supervisor', 'Northern Workshops',
    '0488100880', 'hayden.young@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=39'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000040', '11111111-1111-4111-8111-111111111111', null, 'Shay Gupta',
    '2026-11-17T04:00:00+08:00', 'Site superintendent', 'Pilbara Haulage',
    '0488100891', 'shay.gupta@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=40'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000041', '11111111-1111-4111-8111-111111111111', null, 'Ned Ito',
    '2026-11-16T04:00:00+08:00', 'Supervisor', 'Pilbara Haulage',
    '0488100900', 'ned.ito@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=41'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000042', '11111111-1111-4111-8111-111111111111', null, 'Blair Quint',
    '2026-11-15T04:00:00+08:00', 'Site superintendent', 'West Coast Drilling',
    '0488100911', 'blair.quint@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    true, 'Active - Mobilisation', null,
    'https://example.com/forms/sample-reference-check?ref=42'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000043', '11111111-1111-4111-8111-111111111111', null, 'Val Sato',
    null, 'Supervisor', 'West Coast Drilling',
    '0488100920', 'val.sato@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    false, '', null,
    null
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000044', '11111111-1111-4111-8111-111111111111', null, 'Jules Abbott',
    null, 'Site superintendent', 'Harbour Logistics',
    '0488100931', 'jules.abbott@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    false, '', null,
    null
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000045', '11111111-1111-4111-8111-111111111111', null, 'Drew Costa',
    null, 'Supervisor', 'Harbour Logistics',
    '0488100940', 'drew.costa@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    false, '', null,
    null
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000046', '11111111-1111-4111-8111-111111111111', null, 'Perry Kapoor',
    null, 'Site superintendent', 'Open Cut Services',
    '0488100951', 'perry.kapoor@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'Yes', '4',
    '4', '4', 'Yes',
    false, '', null,
    null
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000047', '11111111-1111-4111-8111-111111111111', null, 'Lane Meyer',
    '2026-11-10T04:00:00+08:00', 'Supervisor', 'Open Cut Services',
    '0488100960', 'lane.meyer@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'No', '4',
    '4', '4', 'No',
    true, 'Archived - Not on Mobilisation', 'Not on an open mobilisation',
    'https://example.com/forms/sample-reference-check?ref=47'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000048', '11111111-1111-4111-8111-111111111111', null, 'Yves Unger',
    '2026-11-09T04:00:00+08:00', 'Site superintendent', 'Northern Workshops',
    '0488100971', 'yves.unger@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'No', '4',
    '4', '4', 'No',
    true, 'Archived - Not on Mobilisation', 'Not on an open mobilisation',
    'https://example.com/forms/sample-reference-check?ref=48'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000049', '11111111-1111-4111-8111-111111111111', null, 'Shay Walsh',
    '2026-11-08T04:00:00+08:00', 'Supervisor', 'Northern Workshops',
    '0488100980', 'shay.walsh@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'No', '4',
    '4', '4', 'No',
    true, 'Archived - Not on Mobilisation', 'Not on an open mobilisation',
    'https://example.com/forms/sample-reference-check?ref=49'
  );
insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    '33333333-3333-4333-8333-000000000050', '11111111-1111-4111-8111-111111111111', null, 'Hayden Ellis',
    '2026-11-07T04:00:00+08:00', 'Site superintendent', 'Pilbara Haulage',
    '0488100991', 'hayden.ellis@example.com', 'Former supervisor',
    'Jan 2022 to Jun 2024', 'No', '4',
    '4', '4', 'No',
    true, 'Archived - Not on Mobilisation', 'Not on an open mobilisation',
    'https://example.com/forms/sample-reference-check?ref=50'
  );

insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000001', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000001', 'Harper Quinn',
    '2026-12-14T08:40:00+08:00', '0400000001', 'harper.quinn@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Current', 'M', 'Greer Fong', 'Desert Plant Hire, Supervisor',
    '0488100010', 'greer.fong@example.com', 'Ned Ito', 'West Coast Drilling, Site superintendent',
    '0488100011', 'ned.ito@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?candidate=1'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000002', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000002', 'Elliot Marsh',
    '2026-12-13T08:40:00+08:00', '0400000002', 'elliot.marsh@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Current', 'L', 'Jules Kapoor', 'West Coast Drilling, Supervisor',
    '0488100020', 'jules.kapoor@example.com', 'Reese Novak', 'Spinifex Maintenance, Site superintendent',
    '0488100021', 'reese.novak@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?candidate=2'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000003', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000003', 'Sienna Blake',
    '2026-12-12T08:40:00+08:00', '0400000003', 'sienna.blake@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Current', 'XL', 'Marlow Park', 'Spinifex Maintenance, Supervisor',
    '0488100030', 'marlow.park@example.com', 'Val Sato', 'Harbour Logistics, Site superintendent',
    '0488100031', 'val.sato@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?candidate=3'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000004', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000004', 'Noah Perrin',
    '2026-12-11T08:40:00+08:00', '0400000004', 'noah.perrin@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Current', '2XL', 'Perry Unger', 'Harbour Logistics, Supervisor',
    '0488100040', 'perry.unger@example.com', 'Arden Xu', 'Range Civil, Site superintendent',
    '0488100041', 'arden.xu@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?candidate=4'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000005', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000005', 'Maya Okada',
    '2026-12-10T08:40:00+08:00', '0400000005', 'maya.okada@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Current', 'S', 'Tate Zimmerman', 'Range Civil, Supervisor',
    '0488100050', 'tate.zimmerman@example.com', 'Drew Costa', 'Open Cut Services, Site superintendent',
    '0488100051', 'drew.costa@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?candidate=5'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000006', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000006', 'Luca Ferris',
    '2026-12-15T08:40:00+08:00', '0400000006', 'luca.ferris@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Current', 'M', 'Yves Ellis', 'Open Cut Services, Supervisor',
    '0488100060', 'yves.ellis@example.com', 'Indigo Huang', 'Workshop Nine, Site superintendent',
    '0488100061', 'indigo.huang@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?candidate=6'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000007', '11111111-1111-4111-8111-111111111111', null, 'Blair Okonkwo',
    '2026-11-16T09:00:00+08:00', '0488100600', 'blair.okonkwo@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Pending', 'L', 'Blair Okonkwo', 'Pilbara Haulage',
    '0488100600', 'blair.okonkwo@example.com', 'Kerry Rossi', 'Desert Plant Hire',
    '0488100601', 'kerry.rossi@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?unmatched=1'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000008', '11111111-1111-4111-8111-111111111111', null, 'Greer Tran',
    '2026-11-15T09:00:00+08:00', '0488100610', 'greer.tran@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Pending', 'L', 'Greer Tran', 'Desert Plant Hire',
    '0488100610', 'greer.tran@example.com', 'Ned Walsh', 'West Coast Drilling',
    '0488100611', 'ned.walsh@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?unmatched=2'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000009', '11111111-1111-4111-8111-111111111111', null, 'Jules Young',
    '2026-11-14T09:00:00+08:00', '0488100620', 'jules.young@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Pending', 'L', 'Jules Young', 'West Coast Drilling',
    '0488100620', 'jules.young@example.com', 'Reese Borges', 'Spinifex Maintenance',
    '0488100621', 'reese.borges@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?unmatched=3'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000010', '11111111-1111-4111-8111-111111111111', null, 'Marlow Duarte',
    '2026-11-13T09:00:00+08:00', '0488100630', 'marlow.duarte@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Pending', 'L', 'Marlow Duarte', 'Spinifex Maintenance',
    '0488100630', 'marlow.duarte@example.com', 'Val Gupta', 'Harbour Logistics',
    '0488100631', 'val.gupta@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?unmatched=4'
  );
insert into mc_driver_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_mc_licence, wa_fatigue, commercial_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '44444444-4444-4444-8444-000000000011', '11111111-1111-4111-8111-111111111111', null, 'Perry Ito',
    '2026-11-12T09:00:00+08:00', '0488100640', 'perry.ito@example.com', 'Yes',
    'Australian MC', 'Yes', 'Current', 'Australian citizen',
    'Pending', 'L', 'Perry Ito', 'Harbour Logistics',
    '0488100640', 'perry.ito@example.com', 'Arden Lombardi', 'Range Civil',
    '0488100641', 'arden.lombardi@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-mc-driver?unmatched=5'
  );

insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000001', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000025', 'Declan Brooks',
    '2026-12-14T08:40:00+08:00', '0400000025', 'declan.brooks@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', 'S', 'Tate Vega', 'Range Civil, Supervisor',
    '0488100250', 'tate.vega@example.com', 'Drew Young', 'Open Cut Services, Site superintendent',
    '0488100251', 'drew.young@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=25'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000002', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000031', 'Lewis Grant',
    '2026-12-14T08:40:00+08:00', '0400000031', 'lewis.grant@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', 'M', 'Reese Zimmerman', 'Desert Plant Hire, Supervisor',
    '0488100310', 'reese.zimmerman@example.com', 'Blair Costa', 'West Coast Drilling, Site superintendent',
    '0488100311', 'blair.costa@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=31'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000003', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000026', 'Priya Nair',
    '2026-12-13T08:40:00+08:00', '0400000026', 'priya.nair@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', 'M', 'Yves Abbott', 'Open Cut Services, Supervisor',
    '0488100260', 'yves.abbott@example.com', 'Indigo Duarte', 'Workshop Nine, Site superintendent',
    '0488100261', 'indigo.duarte@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=26'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000004', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000023', 'Rowan Hale',
    '2026-12-10T08:40:00+08:00', '0400000023', 'rowan.hale@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', 'XL', 'Marlow Lombardi', 'Spinifex Maintenance, Supervisor',
    '0488100230', 'marlow.lombardi@example.com', 'Val Okonkwo', 'Harbour Logistics, Site superintendent',
    '0488100231', 'val.okonkwo@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=23'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000005', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000028', 'Nina Kowalski',
    '2026-12-11T08:40:00+08:00', '0400000028', 'nina.kowalski@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', 'XL', 'Hayden Kapoor', 'Northern Workshops, Supervisor',
    '0488100280', 'hayden.kapoor@example.com', 'Oakley Novak', 'Bulk Fleet Co, Site superintendent',
    '0488100281', 'oakley.novak@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=28'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000006', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000029', 'Jasper Holt',
    '2026-12-10T08:40:00+08:00', '0400000029', 'jasper.holt@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', '2XL', 'Kerry Park', 'Bulk Fleet Co, Supervisor',
    '0488100290', 'kerry.park@example.com', 'Shay Sato', 'Pilbara Haulage, Site superintendent',
    '0488100291', 'shay.sato@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=29'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000007', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000024', 'Esme Carter',
    '2026-12-15T08:40:00+08:00', '0400000024', 'esme.carter@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', '2XL', 'Perry Quint', 'Harbour Logistics, Supervisor',
    '0488100240', 'perry.quint@example.com', 'Arden Tran', 'Range Civil, Site superintendent',
    '0488100241', 'arden.tran@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=24'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000008', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000013', 'Eden Cho',
    '2026-12-14T08:40:00+08:00', '0400000013', 'eden.cho@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', 'XL', 'Arden Novak', 'Spinifex Maintenance, Supervisor',
    '0488100130', 'arden.novak@example.com', 'Jules Quint', 'Harbour Logistics, Site superintendent',
    '0488100131', 'jules.quint@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=13'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000009', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000030', 'Amina Diallo',
    '2026-12-15T08:40:00+08:00', '0400000030', 'amina.diallo@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', 'S', 'Ned Unger', 'Pilbara Haulage, Supervisor',
    '0488100300', 'ned.unger@example.com', 'Winter Xu', 'Desert Plant Hire, Site superintendent',
    '0488100301', 'winter.xu@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=30'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000010', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000033', 'Soren Pell',
    '2026-12-12T08:40:00+08:00', '0400000033', 'soren.pell@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', 'XL', 'Arden Jensen', 'Spinifex Maintenance, Supervisor',
    '0488100330', 'arden.jensen@example.com', 'Jules Meyer', 'Harbour Logistics, Site superintendent',
    '0488100331', 'jules.meyer@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=33'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000011', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000032', 'Tessa Byrne',
    '2026-12-13T08:40:00+08:00', '0400000032', 'tessa.byrne@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', 'L', 'Val Ellis', 'West Coast Drilling, Supervisor',
    '0488100320', 'val.ellis@example.com', 'Greer Huang', 'Spinifex Maintenance, Site superintendent',
    '0488100321', 'greer.huang@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=32'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000012', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-000000000009', 'Isla Moretti',
    '2026-12-12T08:40:00+08:00', '0400000009', 'isla.moretti@example.com', 'Yes',
    'Australian HR', 'Current', 'Australian citizen',
    'Current', '2XL', 'Kerry Tran', 'Bulk Fleet Co, Supervisor',
    '0488100090', 'kerry.tran@example.com', 'Shay Walsh', 'Pilbara Haulage, Site superintendent',
    '0488100091', 'shay.walsh@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?candidate=9'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000013', '11111111-1111-4111-8111-111111111111', null, 'Blair Okonkwo',
    '2026-11-16T09:00:00+08:00', '0488100600', 'blair.okonkwo@example.com', 'Yes',
    'Australian C', 'Current', 'Australian citizen',
    'Pending', 'L', 'Blair Okonkwo', 'Pilbara Haulage',
    '0488100600', 'blair.okonkwo@example.com', 'Kerry Rossi', 'Desert Plant Hire',
    '0488100601', 'kerry.rossi@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?unmatched=1'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000014', '11111111-1111-4111-8111-111111111111', null, 'Greer Tran',
    '2026-11-15T09:00:00+08:00', '0488100610', 'greer.tran@example.com', 'Yes',
    'Australian C', 'Current', 'Australian citizen',
    'Pending', 'L', 'Greer Tran', 'Desert Plant Hire',
    '0488100610', 'greer.tran@example.com', 'Ned Walsh', 'West Coast Drilling',
    '0488100611', 'ned.walsh@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?unmatched=2'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000015', '11111111-1111-4111-8111-111111111111', null, 'Jules Young',
    '2026-11-14T09:00:00+08:00', '0488100620', 'jules.young@example.com', 'Yes',
    'Australian C', 'Current', 'Australian citizen',
    'Pending', 'L', 'Jules Young', 'West Coast Drilling',
    '0488100620', 'jules.young@example.com', 'Reese Borges', 'Spinifex Maintenance',
    '0488100621', 'reese.borges@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?unmatched=3'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000016', '11111111-1111-4111-8111-111111111111', null, 'Marlow Duarte',
    '2026-11-13T09:00:00+08:00', '0488100630', 'marlow.duarte@example.com', 'Yes',
    'Australian C', 'Current', 'Australian citizen',
    'Pending', 'L', 'Marlow Duarte', 'Spinifex Maintenance',
    '0488100630', 'marlow.duarte@example.com', 'Val Gupta', 'Harbour Logistics',
    '0488100631', 'val.gupta@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?unmatched=4'
  );
insert into all_role_checklists (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, australian_drivers_licence, previous_medical,
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    '55555555-5555-4555-8555-000000000017', '11111111-1111-4111-8111-111111111111', null, 'Perry Ito',
    '2026-11-12T09:00:00+08:00', '0488100640', 'perry.ito@example.com', 'Yes',
    'Australian C', 'Current', 'Australian citizen',
    'Pending', 'L', 'Perry Ito', 'Harbour Logistics',
    '0488100640', 'perry.ito@example.com', 'Arden Lombardi', 'Range Civil',
    '0488100641', 'arden.lombardi@example.com', true,
    'Active - Mobilisation', 'https://example.com/forms/sample-all-role?unmatched=5'
  );
