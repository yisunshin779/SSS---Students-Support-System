SELECT
    s.student_id,
    s.full_name,
    s.major,
    s.class_name,
    s.cpa,
    a.admission_method,
    a.admission_score,
    COUNT(DISTINCT l.external_event_id) AS total_lms_events,
    i.company_name AS internship_company,
    i.evaluation_score AS internship_score
FROM students s
LEFT JOIN admission_records a ON s.student_id = a.student_id
LEFT JOIN lms_activities l ON s.student_id = l.student_id
LEFT JOIN internship_records i ON s.student_id = i.student_id
GROUP BY
    s.student_id, s.full_name, s.major, s.class_name, s.cpa,
    a.admission_method, a.admission_score,
    i.company_name, i.evaluation_score
ORDER BY s.student_id;